import { useEffect, useRef } from "react";

function Avatar({ role }) {
  return (
    <span className={`avatar avatar-${role}`} aria-hidden="true">
      {role === "assistant" ? "🍅" : "🍴"}
    </span>
  );
}

export default function ChatPanel({ messages, streaming, suggestions, onSuggestion }) {
  const listRef = useRef(null);
  const stick = useRef(true); // keep pinned to bottom unless the user scrolls up

  // Track whether the user is near the bottom; if they scroll up to read, stop auto-scrolling.
  const onScroll = () => {
    const el = listRef.current;
    if (!el) return;
    stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  // Pin the message list (not the page) to the bottom as content grows.
  useEffect(() => {
    const el = listRef.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages, streaming, suggestions]);

  return (
    <div className="chat">
      <div className="chat-messages" ref={listRef} onScroll={onScroll}>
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
