import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import NutritionLabel from "../src/components/NutritionLabel.jsx";

const facts = {
  servingSize: "1 plate (350g)",
  calories: 320,
  totalFat: { amount: "12g", dv: 15 },
  saturatedFat: null,
  transFat: null,
  cholesterol: null,
  sodium: { amount: "400mg", dv: 17 },
  totalCarbohydrate: { amount: "45g", dv: 16 },
  dietaryFiber: null,
  totalSugars: null,
  addedSugars: null,
  protein: { amount: "30g", dv: null },
  vitaminD: null,
  calcium: null,
  iron: null,
  potassium: null,
};

describe("NutritionLabel", () => {
  it("renders calories, a known row, and the disclaimer", () => {
    render(<NutritionLabel facts={facts} />);
    expect(screen.getByText("320")).toBeTruthy();
    expect(screen.getByText(/Total Fat/)).toBeTruthy();
    expect(screen.getByText(/1 plate \(350g\)/)).toBeTruthy();
    expect(screen.getByText(/AI estimate/i)).toBeTruthy();
  });

  it("shows an em dash for a null row", () => {
    render(<NutritionLabel facts={facts} />);
    const satRow = screen.getByText(/Saturated Fat/).closest("div");
    expect(satRow.textContent).toContain("—");
  });
});
