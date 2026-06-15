import { useState } from "react";

export default function Composer({ onSend, disabled }) {
  const [text, setText] = useState("");
  const submit = (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t || disabled) return;
    onSend(t);
    setText("");
  };
  return (
    <form className="composer" onSubmit={submit}>
      <input
        className="composer-input"
        value={text}
        placeholder={disabled ? "Plating up a reply…" : "Ask about this food…"}
        aria-label="Ask about this food"
        onChange={(e) => setText(e.target.value)}
        disabled={disabled}
      />
      <button
        className="composer-send"
        type="submit"
        aria-label="Send message"
        disabled={disabled || !text.trim()}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12h14" />
          <path d="m13 6 6 6-6 6" />
        </svg>
      </button>
    </form>
  );
}
