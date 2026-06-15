import { useState } from "react";

export default function PhotoUpload({ onPick, busy, previewUrl }) {
  const [drag, setDrag] = useState(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setDrag(false);
    if (busy) return;
    const f = e.dataTransfer.files?.[0];
    if (f && f.type.startsWith("image/")) onPick(f);
  };

  return (
    <label
      className={`upload ${drag ? "is-drag" : ""} ${busy ? "is-busy" : ""} ${
        previewUrl ? "is-compact" : ""
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        if (!busy) setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={handleDrop}
    >
      <span className="upload-icon" aria-hidden="true">
        {busy ? (
          <span className="upload-spinner" />
        ) : (
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 16.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1.5" />
            <path d="M12 3v12" />
            <path d="m7.5 7.5 4.5-4.5 4.5 4.5" />
          </svg>
        )}
      </span>
      <span className="upload-text">
        <strong>
          {busy ? "Reading your plate…" : previewUrl ? "Swap in a new photo" : "Upload a food photo"}
        </strong>
        <small>{busy ? "one moment" : "drag & drop, or click to browse"}</small>
      </span>
      <input
        type="file"
        accept="image/*"
        disabled={busy}
        style={{ display: "none" }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onPick(f);
          e.target.value = "";
        }}
      />
    </label>
  );
}
