import { useEffect, useRef } from "react";

export default function ChatPanel({ messages, streaming, suggestions, onSuggestion }) {
  const endRef = useRef(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  return (
    <div className="chat">
      <div className="chat-messages">
        {messages.map((m, i) => (
          <div key={i} className={`bubble bubble-${m.role}`}>{m.content}</div>
        ))}
        {streaming != null && (
          <div className="bubble bubble-assistant bubble-streaming">
            {streaming || "…"}
          </div>
        )}
        <div ref={endRef} />
      </div>
      {suggestions.length > 0 && streaming == null && (
        <div className="chips">
          {suggestions.map((s, i) => (
            <button key={i} className="chip" onClick={() => onSuggestion(s)}>{s}</button>
          ))}
        </div>
      )}
    </div>
  );
}
