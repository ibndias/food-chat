import "./NutritionLabel.css";

function Row({ label, value, indent = false, bold = false }) {
  const amount = value && value.amount ? value.amount : "—";
  const dv = value && value.dv != null ? `${value.dv}%` : "";
  return (
    <div className={`nl-row ${indent ? "nl-indent" : ""} ${bold ? "nl-bold" : ""}`}>
      <span className="nl-row-label">
        {bold ? <strong>{label}</strong> : label} {amount}
      </span>
      <span className="nl-row-dv">{dv}</span>
    </div>
  );
}

export default function NutritionLabel({ facts }) {
  if (!facts) return null;
  return (
    <section className="nl" aria-label="Nutrition Facts">
      <h2 className="nl-title">Nutrition Facts</h2>
      <div className="nl-serving">{facts.servingSize || "Serving size not estimated"}</div>
      <div className="nl-rule-thick" />
      <div className="nl-calories-row">
        <span>Calories</span>
        <span className="nl-calories-num">{facts.calories ?? "—"}</span>
      </div>
      <div className="nl-rule-med" />
      <div className="nl-dv-head">% Daily Value*</div>
      <Row label="Total Fat" value={facts.totalFat} bold />
      <Row label="Saturated Fat" value={facts.saturatedFat} indent />
      <Row label="Trans Fat" value={facts.transFat} indent />
      <Row label="Cholesterol" value={facts.cholesterol} bold />
      <Row label="Sodium" value={facts.sodium} bold />
      <Row label="Total Carbohydrate" value={facts.totalCarbohydrate} bold />
      <Row label="Dietary Fiber" value={facts.dietaryFiber} indent />
      <Row label="Total Sugars" value={facts.totalSugars} indent />
      <Row label="Added Sugars" value={facts.addedSugars} indent />
      <Row label="Protein" value={facts.protein} bold />
      <div className="nl-rule-thick" />
      <Row label="Vitamin D" value={facts.vitaminD} />
      <Row label="Calcium" value={facts.calcium} />
      <Row label="Iron" value={facts.iron} />
      <Row label="Potassium" value={facts.potassium} />
      <p className="nl-disclaimer">
        AI estimate — not a substitute for lab analysis. *%DV is approximate.
      </p>
    </section>
  );
}
