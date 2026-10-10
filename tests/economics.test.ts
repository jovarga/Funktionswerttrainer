import { describe, expect, it } from "vitest";
import { generateEconomicsFunctions } from "../src/economics";
import {
  differentiatePolynomial,
  evaluatePolynomial,
  solvePolynomialForTarget
} from "../src/polynomial";

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
}

function minimumDerivativeOnPositiveAxis(coefficients: number[]): number {
  const derivative = differentiatePolynomial(coefficients);
  if (derivative.length < 3) return evaluatePolynomial(derivative, 0);
  const vertex = Math.max(0, -derivative[1] / (2 * derivative[0]));
  return evaluatePolynomial(derivative, vertex);
}

describe("economic function generation", () => {
  it("generates every degree combination with positive monotonicity and two break-even points", () => {
    const random = seededRandom(19_876);
    const degrees = new Set<string>();

    for (let sample = 0; sample < 500; sample += 1) {
      const functions = generateEconomicsFunctions(random);
      const { costCoefficients, priceCoefficients, saturationQuantity, profitCoefficients } = functions;
      expect(priceCoefficients.length - 1).toBeGreaterThanOrEqual(1);
      expect(priceCoefficients.length - 1).toBeLessThanOrEqual(2);
      degrees.add(`${costCoefficients.length - 1}:${priceCoefficients.length - 1}`);
      expect(costCoefficients.every(Number.isInteger)).toBe(true);
      expect(priceCoefficients.every(Number.isInteger)).toBe(true);
      expect(minimumDerivativeOnPositiveAxis(costCoefficients)).toBeGreaterThan(0);
      expect(minimumDerivativeOnPositiveAxis(priceCoefficients.map((value) => -value)))
        .toBeGreaterThan(0);
      expect(evaluatePolynomial(costCoefficients, 0)).toBe(functions.fixedCosts);
      expect(functions.fixedCosts).toBeGreaterThan(0);
      expect(evaluatePolynomial(priceCoefficients, 0)).toBe(functions.maximumPrice);
      expect(functions.maximumPrice).toBeGreaterThan(0);
      expect(evaluatePolynomial(priceCoefficients, saturationQuantity)).toBe(0);
      expect(functions.domainUpperBound).toBeGreaterThan(saturationQuantity);
      expect(functions.domainFactor).toBeGreaterThan(1);
      expect(functions.domainFactor).toBeLessThan(1.5);
      expect(Number.isInteger(functions.domainUpperBound)).toBe(true);
      expect(functions.domainUpperBound).toBe(Math.ceil(saturationQuantity * Math.round(functions.domainFactor * 100) / 100));

      const roots = solvePolynomialForTarget(profitCoefficients, 0);
      expect(roots.kind).toBe("finite");
      if (roots.kind !== "finite") throw new Error("Expected finite break-even points");
      const interior = roots.values.filter((value) => value > 0 && value < saturationQuantity);
      expect(interior).toEqual(functions.breakEvenQuantities);
      expect(interior).toHaveLength(2);
      expect(evaluatePolynomial(profitCoefficients, 0)).toBeLessThan(0);
      expect(evaluatePolynomial(profitCoefficients, saturationQuantity)).toBeLessThan(0);
      expect(evaluatePolynomial(profitCoefficients, (interior[0] + interior[1]) / 2))
        .toBeGreaterThan(0);
      interior.forEach((value) => {
        expect(Math.abs(evaluatePolynomial(costCoefficients, value)
          - value * evaluatePolynomial(priceCoefficients, value))).toBeLessThan(1e-6);
      });
    }

    expect(degrees).toEqual(new Set(["1:1", "1:2", "2:1", "2:2", "3:1", "3:2"]));
  });

  it("replaces the previous function pair when skipping", () => {
    const random = seededRandom(2_222);
    const previous = generateEconomicsFunctions(random);
    const next = generateEconomicsFunctions(random, previous);
    expect([next.costCoefficients, next.priceCoefficients])
      .not.toEqual([previous.costCoefficients, previous.priceCoefficients]);
  });

  it("keeps costs strictly above profit throughout the economic interval", () => {
    const random = seededRandom(4_321);

    for (let sample = 0; sample < 300; sample += 1) {
      const { costCoefficients, profitCoefficients, saturationQuantity } = generateEconomicsFunctions(random);
      const length = Math.max(costCoefficients.length, profitCoefficients.length);
      const gap = Array.from({ length }, (_, index) => (
        (costCoefficients[index - (length - costCoefficients.length)] ?? 0)
        - (profitCoefficients[index - (length - profitCoefficients.length)] ?? 0)
      ));
      const stationary = solvePolynomialForTarget(differentiatePolynomial(gap), 0);
      if (stationary.kind !== "finite") throw new Error("Expected finite stationary points");
      const points = [0, saturationQuantity, ...stationary.values.filter((value) => (
        value > 0 && value < saturationQuantity
      ))];
      points.forEach((value) => {
        expect(evaluatePolynomial(gap, value)).toBeGreaterThan(0);
      });
      const intersections = solvePolynomialForTarget(gap, 0);
      if (intersections.kind !== "finite") throw new Error("Expected finite intersections");
      expect(intersections.values.filter((value) => value >= 0)).toHaveLength(0);
    }
  });
});
