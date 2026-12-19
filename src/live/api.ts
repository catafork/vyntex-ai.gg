
export type Row = Record<string, any>;

const BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000/api"
).replace(/\/$/, "");

let access = "";
let refresh = "";
let refreshing: Promise<boolean> | null = null;
let generation = 0;

// ==========================================
// SESSION MANAGEMENT
// ==========================================

export function clearSession() {
  access = "";
  refresh = "";
  generation++;
  refreshing = null;
}

export function hasSession() {
  return Boolean(access);
}

// ==========================================
// ERROR HANDLING
// ==========================================

function explain(value: any): string {
  if (typeof value === "string") return value;

  if (Array.isArray(value)) {
    return value.map(explain).join(" • ");
  }

  if (value && typeof value === "object") {
    return Object.entries(value)
      .map(([k, v]) =>
        k === "detail" || k === "non_field_errors"
          ? explain(v)
          : k.replaceAll("_", " ") + ": " + explain(v)
      )
      .join(" • ");
  }

  return "Request failed";
}

// ==========================================
// CORE API REQUEST
// ==========================================

async function request(
  path: string,
  method: string,
  body?: any,
  token?: string
) {
  try {
    return await fetch(BASE + path, {
      method,
      headers: {
        Accept: "application/json",
        ...(body === undefined
          ? {}
          : { "Content-Type": "application/json" }),
        ...(token
          ? { Authorization: "Bearer " + token }
          : {}),
      },
      body:
        body === undefined
          ? undefined
          : JSON.stringify(body),
    });
  } catch {
    throw new Error(
      "Cannot reach the shop server. Check Django is running and your connection. If a change was being saved, refresh before trying again."
    );
  }
}

async function decode(res: Response) {
  const body =
    res.status === 204
      ? null
      : await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(
      body
        ? explain(body)
        : "Server error (" + res.status + ")"
    );
  }

  return body;
}

// ==========================================
// AUTHENTICATION
// ==========================================

export async function signIn(
  username: string,
  password: string
) {
  clearSession();

  const data = await decode(
    await request("/auth/login/", "POST", {
      username,
      password,
    })
  );

  access = data.access;
  refresh = data.refresh;

  try {
    return await api("/auth/me/");
  } catch (e) {
    clearSession();
    throw e;
  }
}

export async function register(data: Row) {
  return decode(
    await request(
      "/retailers/register/",
      "POST",
      data
    )
  );
}

// ==========================================
// AUTHENTICATED API CLIENT
// ==========================================

export async function api(
  path: string,
  method = "GET",
  body?: any
): Promise<any> {
  const old = access;
  const g = generation;

  let res = await request(
    path,
    method,
    body,
    old
  );

  if (
    res.status === 401 &&
    refresh &&
    g === generation
  ) {
    if (old === access) {
      if (!refreshing) {
        refreshing = (async () => {
          try {
            const d = await decode(
              await request(
                "/auth/refresh/",
                "POST",
                { refresh }
              )
            );

            if (g !== generation) return false;

            access = d.access;

            return true;
          } catch {
            return false;
          } finally {
            if (g === generation) {
              refreshing = null;
            }
          }
        })();
      }

      if (!(await refreshing)) {
        if (g === generation) {
          clearSession();
        }

        throw new Error(
          "Your session ended. Please sign in again."
        );
      }
    }

    if (g === generation) {
      res = await request(
        path,
        method,
        body,
        access
      );
    }
  }

  return decode(res);
}

// ==========================================
// PAGINATION
// ==========================================

export async function list(
  path: string
): Promise<Row[]> {
  const all: Row[] = [];
  let page = 1;

  while (true) {
    const result = await api(
      path +
        (path.includes("?") ? "&" : "?") +
        "page=" +
        page
    );

    if (Array.isArray(result)) {
      return result;
    }

    all.push(...result.results);

    if (!result.next) {
      return all;
    }

    page++;
  }
}

// ==========================================
// VYNTEX AI — CONVERSATIONAL INTELLIGENCE
// ==========================================

export type AIMessage = {
  role: "user" | "assistant";
  text: string;
};

export type AIInsightsResponse = {
  success: boolean;
  provider: string;
  assistant: string;
  question: string;
  business_data: Record<string, unknown>;
  insights: string;
};

// ==========================================
// GEMINI AI WITH CONVERSATION MEMORY
// ==========================================

export async function askGemini(
  question: string,
  retailerId?: number | string,
  history: AIMessage[] = []
): Promise<AIInsightsResponse> {
  const cleanQuestion = question.trim();

  if (!hasSession()) {
    throw new Error(
      "Please sign in to use VYNTEX AI."
    );
  }

  if (!cleanQuestion) {
    throw new Error(
      "Please enter a question."
    );
  }

  if (cleanQuestion.length > 2000) {
    throw new Error(
      "Please keep your question under 2000 characters."
    );
  }

  const query = retailerId
    ? "?retailer=" +
      encodeURIComponent(String(retailerId))
    : "";

  const conversationHistory = history
    .filter(
      (message) =>
        (message.role === "user" ||
          message.role === "assistant") &&
        typeof message.text === "string" &&
        message.text.trim().length > 0
    )
    .slice(-12)
    .map((message) => ({
      role: message.role,
      text: message.text.slice(0, 12000),
    }));

  const response: AIInsightsResponse = await api(
    "/sales/ai-insights/" + query,
    "POST",
    {
      question: cleanQuestion,
      history: conversationHistory,
    }
  );

  if (
    !response ||
    !response.success ||
    typeof response.insights !== "string" ||
    !response.insights.trim()
  ) {
    throw new Error(
      "VYNTEX AI could not generate a response. Please try again."
    );
  }

  return response;
}

export async function askDemoGemini(
  question: string,
  demoData: Record<string, unknown>,
  history: AIMessage[] = []
): Promise<AIInsightsResponse> {
  const cleanQuestion = question.trim();

  if (!cleanQuestion) {
    throw new Error("Please enter a question.");
  }

  if (cleanQuestion.length > 2000) {
    throw new Error("Please keep your question under 2000 characters.");
  }

  const conversationHistory = history
    .filter(
      (message) =>
        (message.role === "user" ||
          message.role === "assistant") &&
        typeof message.text === "string" &&
        message.text.trim().length > 0
    )
    .slice(-12)
    .map((message) => ({
      role: message.role,
      text: message.text.slice(0, 12000),
    }));

  const response: AIInsightsResponse = await decode(
    await request("/sales/demo-ai-insights/", "POST", {
      question: cleanQuestion,
      demo_data: demoData,
      history: conversationHistory,
    })
  );

  if (
    !response ||
    !response.success ||
    typeof response.insights !== "string" ||
    !response.insights.trim()
  ) {
    throw new Error(
      "VYNTEX AI could not generate a response. Please try again."
    );
  }

  return response;
}
