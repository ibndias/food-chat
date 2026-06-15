export default function PhotoUpload({ onPick, busy, previewUrl }) {
  return (
    <div className="upload">
      <label className="upload-btn">
        {busy ? "Analyzing…" : previewUrl ? "Change photo" : "Upload food photo"}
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
      {previewUrl && <img className="upload-preview" src={previewUrl} alt="food" />}
    </div>
  );
}
