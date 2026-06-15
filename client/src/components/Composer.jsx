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
        placeholder="Ask about this food…"
        onChange={(e) => setText(e.target.value)}
        disabled={disabled}
      />
      <button className="composer-send" type="submit" disabled={disabled || !text.trim()}>
        Send
      </button>
    </form>
  );
}
