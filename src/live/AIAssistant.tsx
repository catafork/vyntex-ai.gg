
import { useState, useRef, useEffect } from "react";
import { Sparkles, Send, Loader2, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { askGemini } from "./api";

type Message = {
  role: "user" | "assistant";
  text: string;
};

const welcome: Message = {
  role: "assistant",
  text: "Hello! I am VYNTEX AI, your intelligent personal and business assistant. Ask me anything. How can I help you today?",
};

export default function AIAssistant({ retailerId }: { retailerId: number }) {
  const [messages, setMessages] = useState<Message[]>([welcome]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send(value: string) {
    const text = value.trim();

    if (!text || loading) return;

    setQuestion("");
    setError("");
    setLoading(true);

    setMessages((previous) => [
      ...previous,
      { role: "user", text },
    ]);

    try {
      const response = await askGemini(text, retailerId, messages.slice(1).slice(-12).map(m => ({ ...m, text: m.text.slice(0, 12000) })));

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text: response.insights,
        },
      ]);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Unable to generate insights."
      );
    } finally {
      setLoading(false);
    }
  }

  const suggestions = [
    "Analyze my business performance",
    "How can I improve profitability?",
    "What are my biggest revenue opportunities?",
    "Summarize my sales performance",
  ];

  return (
    <section className="vyntex-ai">
      <header className="vyntex-ai-header">
        <div className="vyntex-ai-brand">
          <Sparkles size={26} />
          <div>
            <h2>VYNTEX Intelligence</h2>
            <span>Powered by Google Gemini</span>
          </div>
        </div>

        <button
          disabled={loading}
          onClick={() => {
            setMessages([welcome]);
            setError("");
          }}
          aria-label="Clear conversation"
        >
          <Trash2 size={18} />
        </button>
      </header>

      <div className="vyntex-ai-messages">
        {messages.map((message, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`vyntex-message ${message.role}`}
          >
            <small>
              {message.role === "assistant"
                ? "VYNTEX AI"
                : "You"}
            </small>
            <div>{message.text}</div>
          </motion.div>
        ))}

        {loading && (
          <div className="vyntex-ai-loading">
            <Loader2 size={18} className="vyntex-spin" />
            VYNTEX AI is thinking...
          </div>
        )}

        {error && (
          <div className="vyntex-ai-error" role="alert">
            {error}
          </div>
        )}

        <div ref={bottom} />
      </div>

      <div className="vyntex-ai-suggestions">
        {suggestions.map((suggestion) => (
          <button
            key={suggestion}
            disabled={loading}
            onClick={() => send(suggestion)}
          >
            {suggestion}
          </button>
        ))}
      </div>

      <form
        className="vyntex-ai-form"
        onSubmit={(e) => {
          e.preventDefault();
          send(question);
        }}
      >
        <input
          value={question}
          maxLength={2000}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask VYNTEX anything..."
          aria-label="Business question"
        />

        <button
          type="submit"
          disabled={loading || !question.trim()}
          aria-label="Send question"
        >
          {loading ? (
            <Loader2 className="vyntex-spin" size={20} />
          ) : (
            <Send size={20} />
          )}
        </button>
      </form>
    </section>
  );
}
