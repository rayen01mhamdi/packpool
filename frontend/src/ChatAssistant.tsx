import { useEffect, useRef, useState } from "react";
import BrandLogo from "./BrandLogo";
import { graphQL } from "./api";
import { getLocalAssistantReply } from "./assistant-help";
import { LocalizedContent, useLocale } from "./locales/ar-TN";

type AssistantPage =
  | "LANDING"
  | "AUTH"
  | "OVERVIEW"
  | "BRANDS"
  | "FACTORIES"
  | "SPECIFICATIONS"
  | "PRODUCTION_POOLS"
  | "ADMIN";

export type AssistantTarget =
  | "LANDING"
  | "HOW_IT_WORKS"
  | "BUSINESSES"
  | "FACTORIES"
  | "LOGIN"
  | "SIGNUP_BUSINESS"
  | "SIGNUP_FACTORY"
  | "OVERVIEW"
  | "BRANDS"
  | "SPECIFICATIONS"
  | "PRODUCTION_POOLS"
  | "ADMIN";

type AssistantAction = { label: string; target: AssistantTarget };
type AssistantReply = {
  answer: string;
  mode: "AI" | "LOCAL_HELP";
  notice: string | null;
  actions: AssistantAction[];
};
type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  actions?: AssistantAction[];
};

const CHAT_MUTATION = `
  mutation($input: AssistantChatInput!) {
    askPackPoolAssistant(input: $input) {
      answer
      mode
      notice
      actions { label target }
    }
  }
`;

const SUGGESTIONS = [
  { label: "How do I join a pool?", message: "كيفاش ننضم لمجموعة إنتاج؟" },
  { label: "How do prices work?", message: "كيفاش تخدم الأسعار الجماعية؟" },
  { label: "How can I create an account?", message: "كيفاش نسجّل مؤسستي؟" },
  { label: "What can a factory manager do?", message: "شنوّة ينجم يعمل مسؤول المصنع؟" },
];

const TARGETS = new Set<AssistantTarget>([
  "LANDING",
  "HOW_IT_WORKS",
  "BUSINESSES",
  "FACTORIES",
  "LOGIN",
  "SIGNUP_BUSINESS",
  "SIGNUP_FACTORY",
  "OVERVIEW",
  "BRANDS",
  "SPECIFICATIONS",
  "PRODUCTION_POOLS",
  "ADMIN",
]);

function getClientSessionId() {
  const key = "packpool.assistant.session";
  const current = sessionStorage.getItem(key);
  if (current && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(current)) {
    return current;
  }
  const generated = crypto.randomUUID();
  sessionStorage.setItem(key, generated);
  return generated;
}

export default function ChatAssistant({
  currentPage,
  token,
  onNavigate,
}: {
  currentPage: AssistantPage;
  token?: string;
  onNavigate: (target: AssistantTarget) => void;
}) {
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mode, setMode] = useState<AssistantReply["mode"]>("LOCAL_HELP");
  const [clientSessionId] = useState(getClientSessionId);
  const transcriptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, pending, open]);

  async function sendMessage(suggestedQuestion?: string) {
    const message = (suggestedQuestion ?? input).trim();
    if (!message || pending) return;

    setInput("");
    setError("");
    setNotice("");
    setMessages((existing) => [...existing, { id: crypto.randomUUID(), role: "user", text: message }]);
    setPending(true);
    try {
      const { askPackPoolAssistant } = await graphQL<{ askPackPoolAssistant: AssistantReply }>(
        CHAT_MUTATION,
        token,
        { input: { message, currentPage, clientSessionId } },
      );
      setMode(askPackPoolAssistant.mode);
      setNotice(askPackPoolAssistant.notice ?? "");
      const safeActions = askPackPoolAssistant.actions.filter((action) => TARGETS.has(action.target));
      setMessages((existing) => [...existing, {
        id: crypto.randomUUID(),
        role: "assistant",
        text: askPackPoolAssistant.answer,
        actions: safeActions,
      }]);
    } catch (caught) {
      const errorMessage = caught instanceof Error ? caught.message : "";
      if (errorMessage.includes("Unknown type 'AssistantChatInput'") || errorMessage.includes("Field 'askPackPoolAssistant'")) {
        const reply = getLocalAssistantReply(message, currentPage, locale, Boolean(token));
        setMode("LOCAL_HELP");
        setNotice(reply.notice);
        const safeActions = reply.actions.filter((action) => TARGETS.has(action.target));
        setMessages((existing) => [...existing, {
          id: crypto.randomUUID(),
          role: "assistant",
          text: reply.answer,
          actions: safeActions,
        }]);
      } else {
        setError(errorMessage.startsWith("طلبات المساعدة كثيرة")
          ? errorMessage
          : "The support service could not be reached. Please try again.");
      }
    } finally {
      setPending(false);
    }
  }

  function clearConversation() {
    setMessages([]);
    setError("");
    setNotice("");
    setMode("LOCAL_HELP");
  }

  return (
    <LocalizedContent>
    <div className="assistant-widget">
      {open && (
        <section className="assistant-panel" role="dialog" aria-modal="false" aria-labelledby="assistant-title">
          <header className="assistant-header">
            <BrandLogo variant="compact" theme="dark" />
            <div className="assistant-heading-copy">
              <h2 id="assistant-title">PackPool assistant</h2>
              <span className="assistant-mode"><i />{mode === "AI" ? "AI assistant" : "Local help mode"}</span>
            </div>
            <button type="button" className="assistant-icon-button" aria-label="Clear conversation" title="Clear conversation" onClick={clearConversation}>⌫</button>
            <button type="button" className="assistant-icon-button" aria-label="Close assistant" title="Close assistant" onClick={() => setOpen(false)}>×</button>
          </header>

          <div className="assistant-transcript" ref={transcriptRef} role="log" aria-live="polite" aria-label="Session conversation">
            <article className="assistant-message assistant-message-bot">
              <p>Hello! I’m your PackPool assistant 👋</p>
              <p>Ask me about the features available in PackPool, and I’ll explain how to use them and where to find them.</p>
              <small>Never share your password or payment information.</small>
            </article>
            {messages.map((message) => (
              <article className={`assistant-message assistant-message-${message.role}`} key={message.id}>
                <p dir="auto">{message.text}</p>
                {message.actions?.map((action) => (
                  <button
                    className="assistant-action"
                    key={`${message.id}-${action.target}`}
                    type="button"
                    onClick={() => onNavigate(action.target)}
                  >
                    {action.label}<span aria-hidden="true">↖</span>
                  </button>
                ))}
              </article>
            ))}
            {pending && <div className="assistant-pending" role="status"><i /><i /><i /><span>Assistant is thinking…</span></div>}
            {error && <p className="assistant-error" role="alert">{error}</p>}
            {notice && <p className="assistant-notice" role="status">{notice}</p>}
          </div>

          {messages.length === 0 && (
            <div className="assistant-suggestions" aria-label="Suggested questions">
              <span>Suggested questions</span>
              {SUGGESTIONS.map((question) => (
                <button key={question.label} type="button" disabled={pending} onClick={() => void sendMessage(question.message)}>
                  {question.label}<span aria-hidden="true">↖</span>
                </button>
              ))}
            </div>
          )}

          <form className="assistant-composer" onSubmit={(event) => { event.preventDefault(); void sendMessage(); }} aria-busy={pending}>
            <label className="sr-only" htmlFor="assistant-input">Type your question…</label>
            <input
              id="assistant-input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Type your question…"
              maxLength={1200}
              disabled={pending}
            />
            <button type="submit" disabled={pending || !input.trim()} aria-label="Send message" title="Send message">
              {pending ? <span className="assistant-send-spinner" /> : <span aria-hidden="true">↖</span>}
            </button>
          </form>
          <p className="assistant-disclaimer">PackPool help does not replace confirming details with the factory.</p>
        </section>
      )}
      <button
        type="button"
        className={`assistant-launcher ${open ? "is-open" : ""}`}
        aria-expanded={open}
        aria-label={open ? "Close assistant" : "Open PackPool assistant"}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <span aria-hidden="true">×</span> : <><span className="assistant-launcher-mark">P</span><span>Ask PackPool</span></>}
      </button>
    </div>
    </LocalizedContent>
  );
}
