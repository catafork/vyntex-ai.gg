/**
 * Django REST integration boundary. The frontend demo intentionally does not
 * call a nonexistent backend or transmit data. Replace demo mutations with
 * these authorized API calls after the Django endpoints are implemented.
 * Never expose an Anthropic API key in Vite environment variables.
 */
const BASE = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api"
).replace(/\/$/, "");
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = document.cookie
    .split("; ")
    .find((row) => row.startsWith("csrftoken="))
    ?.split("=")[1];
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (
    init.body &&
    !(init.body instanceof FormData) &&
    !headers.has("Content-Type")
  )
    headers.set("Content-Type", "application/json");
  if (token && !headers.has("X-CSRFToken"))
    headers.set("X-CSRFToken", decodeURIComponent(token));
  const response = await fetch(BASE + "/" + path.replace(/^\//, ""), {
    ...init,
    headers,
    credentials: "include",
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new ApiError(
      response.status,
      body.detail || body.message || "Request failed",
    );
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
export const backendPaths = {
  products: "products/",
  sales: "sales/",
  customers: "customers/",
  credits: "credit-transactions/",
  invoices: "invoices/",
  dashboard: "dashboard/",
  smartBuy: "smartbuy/plan/",
  forecast: "forecast/",
  assistant: "ai/assistant/",
} as const;
