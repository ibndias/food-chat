import { useEffect, useRef } from "react";

function Avatar({ role }) {
  return (
    <span className={`avatar avatar-${role}`} aria-hidden="true">
      {role === "assistant" ? "🍅" : "🍴"}
    </span>
  );
}

export default function ChatPanel({ messages, streaming, suggestions, onSuggestion }) {
  const endRef = useRef(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  return (
    <div className="chat">
      <div className="chat-messages">
        {messages.map((m, i) => (
          <div key={i} className={`turn turn-${m.role}`}>
            <Avatar role={m.role} />
            <div className={`bubble bubble-${m.role}`}>{m.content}</div>
          </div>
        ))}

        {streaming != null && (
          <div className="turn turn-assistant">
            <Avatar role="assistant" />
            <div className="bubble bubble-assistant bubble-streaming">
              {streaming ? (
                streaming
              ) : (
                <span className="typing" aria-label="typing">
                  <i /><i /><i />
                </span>
              )}
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {suggestions.length > 0 && streaming == null && (
        <div className="chips">
          {suggestions.map((s, i) => (
            <button
              key={i}
              className="chip"
              style={{ animationDelay: `${i * 70}ms` }}
              onClick={() => onSuggestion(s)}
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
