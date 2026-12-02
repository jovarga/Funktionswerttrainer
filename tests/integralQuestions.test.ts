import { describe, expect, it } from "vitest";
import { antiderivativeThroughPoint, generateIntegralEndpoint, integrateInterval, splitAreaIntegrals } from "../src/integralQuestions";
import { coefficientsFromRoots, differentiatePolynomial, evaluatePolynomial } from "../src/polynomial";
import { formatPolynomialAnswer, parsePolynomialAnswer, polynomialAnswerMatches } from "../src/polynomialAnswers";
import { formatCalculationPath, formatCalculationPathLatex } from "../src/resultFormatting";
import { generateExercise, type FunctionQuestion } from "../src/exercise";

const polynomial = { degree: 2, roots: [-1, 1], coefficients: coefficientsFromRoots([-1, 1]) };

describe("definite integrals and area", () => {
  it("sums unsigned pieces for area and signed pieces for the definite integral", () => {
    expect(integrateInterval(polynomial, -2, 2)).toBeCloseTo(4 / 3);
    expect(splitAreaIntegrals(polynomial, -2, 2)).toEqual([
      { lower: -2, upper: -1, value: 4 / 3 },
      { lower: -1, upper: 1, value: -4 / 3 },
      { lower: 1, upper: 2, value: 4 / 3 }
    ]);
    expect(splitAreaIntegrals(polynomial, -1, 1)).toEqual([{ lower: -1, upper: 1, value: -4 / 3 }]);
  });

  it("returns all ordered endpoints and excludes the known endpoint for a zero integral", () => {
    const upper = generateIntegralEndpoint(polynomial, -1, "upper", false, () => 0.4);
    expect(upper?.targetValue).toBe(0);
    expect(upper?.answers).toHaveLength(1);
    expect(upper?.answers[0]).toBeCloseTo(2);

    const tangent = generateIntegralEndpoint(polynomial, 2, "lower", false, () => 0.6);
    expect(tangent?.targetValue).toBe(0);
    expect(tangent?.answers).toHaveLength(1);
    expect(tangent?.answers[0]).toBeCloseTo(-1);

    const multiple = generateIntegralEndpoint(polynomial, -2, "upper", false, () => 0.2);
    expect(multiple?.answers).toHaveLength(3);
    for (const answer of multiple?.answers ?? []) {
      expect(answer).toBeGreaterThan(-2);
      expect(integrateInterval(polynomial, -2, answer)).toBeCloseTo(multiple!.targetValue);
    }
  });

  it("can generate a target outside the attainable range", () => {
    expect(generateIntegralEndpoint(polynomial, 2, "upper", true, () => 0))
      .toEqual({ targetValue: -1, answers: [] });
  });

  it("checks equivalent formulas for the unique antiderivative through the given point", () => {
    const answer = antiderivativeThroughPoint(polynomial, "t", 2, 1);
    const coefficients = answer.scaledCoefficients.map((value) => value / answer.scale);
    expect(differentiatePolynomial(coefficients)).toEqual(polynomial.coefficients);
    expect(evaluatePolynomial(coefficients, 2)).toBeCloseTo(1);
    expect(formatPolynomialAnswer(answer, true)).toBe("\\frac{1}{3}t^{3} - t + \\frac{1}{3}");
    for (const formula of ["t^3/3-t+1/3", "t^3/6+t^3/6-t+1/3", "F(t) = (t(t^2-3)+1)/3", "1/3 + 1/3t^3 − t"]) {
      expect(polynomialAnswerMatches(answer, parsePolynomialAnswer(formula, "t")!)).toBe(true);
    }
    expect(polynomialAnswerMatches(answer, parsePolynomialAnswer("t^3/3-t", "t")!)).toBe(false);
    expect(polynomialAnswerMatches(answer, parsePolynomialAnswer("t^3/3-2t+1/3", "t")!)).toBe(false);
    for (const invalid of ["x^3/3", "t^3/3+C", "1/0", "t^-2", "t^13", "F(x)=t", "t/t", "1 2"]) {
      expect(parsePolynomialAnswer(invalid, "t")).toBeNull();
    }
  });

  it("applies the 0.2 tolerance to each simplified coefficient, including absent powers", () => {
    const answer = antiderivativeThroughPoint(polynomial, "x", 2, 1);
    const matches = (formula: string) => polynomialAnswerMatches(answer, parsePolynomialAnswer(formula, "x")!);
    expect(matches("0.25x^3 + 0.25x^3 - 1.2x + 0.4")).toBe(true);
    expect(matches("0.25x^3 + 0.29x^3 - x + 0.4")).toBe(false);
    expect(matches("x^3/3 - 1.201x + 0.4")).toBe(false);
    expect(matches("0.2x^4 + x^3/3 - x + 0.4")).toBe(true);
    expect(matches("0.201x^4 + x^3/3 - x + 0.4")).toBe(false);

    const quartic = { degree: 4, roots: [-2, -1, 1, 2], coefficients: coefficientsFromRoots([-2, -1, 1, 2]) };
    const fifthDegreeAnswer = antiderivativeThroughPoint(quartic, "x", 0, 0);
    expect(polynomialAnswerMatches(fifthDegreeAnswer, parsePolynomialAnswer("-5x^3/3+4x", "x")!)).toBe(true);
  });

  it("uses exact simplification while preserving formula input and domain rules", () => {
    expect(parsePolynomialAnswer("F(z) = 1/3z^3 + 0,1z + 0,2z - 0,3z", "z"))
      .toEqual([1 / 3, 0, 0, 0]);
    expect(parsePolynomialAnswer("z^3/(z-z+3)", "z")).toEqual([1 / 3, 0, 0, 0]);
    expect(parsePolynomialAnswer("-(z+1)^2", "z")).toEqual([-1, -2, -1]);
    expect(parsePolynomialAnswer("(z^2-1)/(z-1)", "z")).toBeNull();
    expect(parsePolynomialAnswer("z-z+0/(z-1)", "z")).toBeNull();
    expect(parsePolynomialAnswer("z/(0,1+0,2-0,3)", "z")).toBeNull();
    expect(parsePolynomialAnswer("(z^12+1)^12", "z")).toBeNull();
    expect(parsePolynomialAnswer("((((9^12)^12)^12)^12)^12", "z")).toBeNull();
  });

  it("shows appropriate signed and endpoint calculation paths", () => {
    let state = 17;
    const exercise = generateExercise(() => {
      state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
      return state / 4_294_967_296;
    }, undefined, { terminologyLevel: 1, includeChangeQuestions: false, includeIntegralQuestions: true });
    const pathFor = (type: string) => formatCalculationPathLatex(
      exercise.questions.find((question) => question.type === type)!, "f", "t"
    );
    expect(pathFor("integral-direct")).toMatch(/^\\int_\{-?\d+\}\^\{-?\d+\} f\(t\)/);
    expect(pathFor("integral-inverse")).toMatch(/\\,dt=-?\d+,\\quad (a<-?\d+|-?\d+<b)$/);
  });

  it("wraps only the whole negative integral in the area calculation path", () => {
    const question: FunctionQuestion = {
      type: "area-direct", answerMode: "area", argumentValue: -2, secondArgumentValue: 2,
      areaIntegrals: splitAreaIntegrals(polynomial, -2, 2),
      derivativeOrder: 0, terminologyLevel: 1, targetValue: 4, prompt: "", answers: [4]
    };
    expect(formatCalculationPath(question, "f", "t"))
      .toBe("∫[-2; -1] f(t) dt + |∫[-1; 1] f(t) dt| + ∫[1; 2] f(t) dt");
    expect(formatCalculationPathLatex(question, "f", "t"))
      .toBe("\\int_{-2}^{-1} f(t)\\,dt + \\left|\\int_{-1}^{1} f(t)\\,dt\\right| + \\int_{1}^{2} f(t)\\,dt");
  });
});
