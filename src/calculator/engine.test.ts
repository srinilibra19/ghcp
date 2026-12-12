import { describe, expect, it } from "vitest";
import { CalculatorError, evaluateExpression } from "./engine";

describe("evaluateExpression", () => {
  it("uses standard precedence and supports nested parentheses", () => {
    expect(evaluateExpression("2+3*4")).toBe(14);
    expect(evaluateExpression("(2+3)*(4-1)")).toBe(15);
  });

  it("handles unary signs, right-associative powers, and percentages", () => {
    expect(evaluateExpression("-2^2")).toBe(-4);
    expect(evaluateExpression("2^-2")).toBe(0.25);
    expect(evaluateExpression("2^3^2")).toBe(512);
    expect(evaluateExpression("25%*200")).toBe(50);
  });

  it("evaluates scientific functions and constants", () => {
    expect(evaluateExpression("sin(30)")).toBeCloseTo(0.5);
    expect(evaluateExpression("cos(0)")).toBe(1);
    expect(evaluateExpression("sqrt(9)+2^3")).toBe(11);
    expect(evaluateExpression("ln(e)")).toBeCloseTo(1);
    expect(evaluateExpression("log10(100)+pi")).toBeCloseTo(2 + Math.PI);
  });

  it("supports radians and rejects invalid operations with typed errors", () => {
    expect(evaluateExpression("sin(pi/2)", "RAD")).toBeCloseTo(1);
    expect(() => evaluateExpression("1/0")).toThrowError(
      expect.objectContaining({ code: "division-by-zero" }),
    );
    expect(() => evaluateExpression("sqrt(-1)")).toThrow(CalculatorError);
    expect(() => evaluateExpression("log10(0)")).toThrow(CalculatorError);
    expect(() => evaluateExpression("2+")).toThrow(CalculatorError);
    expect(() => evaluateExpression("window.alert(1)")).toThrow(CalculatorError);
  });
});
