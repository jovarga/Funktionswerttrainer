import { describe, expect, it } from "vitest";
import {
  coefficientsFromRoots,
  derivativeOfOrder,
  evaluatePolynomial,
  solvePolynomialForTarget
} from "../src/polynomial";

describe("polynomial operations", () => {
  it("expands integer roots and evaluates the result", () => {
    const coefficients = coefficientsFromRoots([-2, -1, 1, 2]);
    expect(coefficients).toEqual([1, 0, -5, 0, 4]);
    expect([-2, -1, 1, 2].map((root) => evaluatePolynomial(coefficients, root))).toEqual([0, 0, 0, 0]);
  });

  it("calculates first and second derivatives", () => {
    expect(derivativeOfOrder([1, 0, -5, 0, 4], 1)).toEqual([4, 0, -10, 0]);
    expect(derivativeOfOrder([1, 0, -5, 0, 4], 2)).toEqual([12, 0, -10]);
  });

  it("finds every distinct real root through degree four", () => {
    const solutions = solvePolynomialForTarget([1, 0, -5, 0, 4], 0);
    expect(solutions.kind).toBe("finite");
    if (solutions.kind === "finite") {
      expect(solutions.values).toHaveLength(4);
      expect(solutions.values).toEqual(expect.arrayContaining([-2, -1, 1, 2]));
    }
  });

  it("distinguishes empty and infinite solution sets", () => {
    expect(solvePolynomialForTarget([1, 0, 1], 0)).toEqual({ kind: "finite", values: [] });
    expect(solvePolynomialForTarget([2], 0)).toEqual({ kind: "finite", values: [] });
    expect(solvePolynomialForTarget([2], 2)).toEqual({ kind: "infinite" });
  });

  it("returns no inflection positions for a quadratic", () => {
    const secondDerivative = derivativeOfOrder([1, -3, 2], 2);
    expect(solvePolynomialForTarget(secondDerivative, 0)).toEqual({ kind: "finite", values: [] });
  });
});
