import { evaluatePolynomial, randomInteger, solvePolynomialForTarget, type Polynomial, type RandomSource } from "./polynomial";
import type { MissingEndpoint } from "./questionTemplates";
import type { PolynomialAnswer } from "./polynomialAnswers";

// 60 is divisible by every exponent in the primitive of a degree 2–4 polynomial.
// Keeping integer coefficients preserves exact equalities at integer critical points.
const INTEGRAL_SCALE = 60;

function scaledPrimitive(polynomial: Polynomial): number[] {
  return [
    ...polynomial.coefficients.map((coefficient, index) => (
      coefficient * (INTEGRAL_SCALE / (polynomial.degree + 1 - index))
    )),
    0
  ];
}

export type AreaIntegral = { lower: number; upper: number; value: number };

export function antiderivativeThroughPoint(
  polynomial: Polynomial, argumentName: string, x: number, y: number
): PolynomialAnswer {
  const coefficients = scaledPrimitive(polynomial);
  coefficients[coefficients.length - 1] = INTEGRAL_SCALE * y - evaluatePolynomial(coefficients, x);
  return { argumentName, scaledCoefficients: coefficients, scale: INTEGRAL_SCALE };
}

export function integrateInterval(polynomial: Polynomial, lower: number, upper: number): number {
  const primitive = scaledPrimitive(polynomial);
  return (evaluatePolynomial(primitive, upper) - evaluatePolynomial(primitive, lower)) / INTEGRAL_SCALE;
}

export function splitAreaIntegrals(polynomial: Polynomial, lower: number, upper: number): AreaIntegral[] {
  const primitive = scaledPrimitive(polynomial);
  const boundaries = [lower, ...polynomial.roots.filter((root) => lower < root && root < upper), upper];
  const values = boundaries.map((boundary) => evaluatePolynomial(primitive, boundary));
  return boundaries.slice(1).map((right, index) => ({
    lower: boundaries[index],
    upper: right,
    value: (values[index + 1] - values[index]) / INTEGRAL_SCALE
  }));
}

export function generateIntegralEndpoint(
  polynomial: Polynomial,
  known: number,
  missing: MissingEndpoint,
  allowNoSolution: boolean,
  random: RandomSource
): { targetValue: number; answers: number[] } | null {
  const primitive = scaledPrimitive(polynomial);
  const atKnown = evaluatePolynomial(primitive, known);
  const direction = missing === "upper" ? 1 : -1;
  const onRequiredSide = (value: number) => direction * (value - known) > 1e-10;
  const integralAt = (value: number) => direction * (evaluatePolynomial(primitive, value) - atKnown) / INTEGRAL_SCALE;

  if (allowNoSolution && random() < 0.2) {
    const extrema = [0, ...polynomial.roots.filter(onRequiredSide).map(integralAt)];
    const growsToPositiveInfinity = missing === "upper" || polynomial.degree % 2 === 0;
    const targetValue = growsToPositiveInfinity
      ? Math.ceil(Math.min(...extrema)) - randomInteger(1, 5, random)
      : Math.floor(Math.max(...extrema)) + randomInteger(1, 5, random);
    return { targetValue, answers: [] };
  }

  const other = missing === "upper" ? randomInteger(known + 1, 5, random) : randomInteger(-5, known - 1, random);
  const targetValue = Math.round(integralAt(other)) || 0;
  const solutions = solvePolynomialForTarget(primitive, atKnown + direction * targetValue * INTEGRAL_SCALE);
  if (solutions.kind !== "finite") return null;
  const answers = solutions.values.filter(onRequiredSide);
  return answers.length ? { targetValue, answers } : null;
}
