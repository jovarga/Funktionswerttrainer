import { roots as findRootIntervals } from "flo-poly";

export type Polynomial = {
  degree: number;
  roots: number[];
  coefficients: number[];
};

export type PolynomialSolutions =
  | { kind: "finite"; values: number[] }
  | { kind: "infinite" };

export type RandomSource = () => number;

const ROOT_CANDIDATES = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
const ZERO_EPSILON = 1e-10;

export function randomInteger(min: number, max: number, random: RandomSource): number {
  return Math.floor(random() * (max - min + 1)) + min;
}

export function shuffled<T>(values: readonly T[], random: RandomSource): T[] {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInteger(0, index, random);
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

export function randomItem<T>(values: readonly T[], random: RandomSource): T {
  return values[randomInteger(0, values.length - 1, random)];
}

export function coefficientsFromRoots(roots: readonly number[]): number[] {
  return roots.reduce<number[]>((coefficients, root) => {
    const next = Array.from({ length: coefficients.length + 1 }, () => 0);
    coefficients.forEach((coefficient, index) => {
      next[index] += coefficient;
      next[index + 1] -= coefficient * root;
    });
    return next;
  }, [1]);
}

export function generatePolynomial(random: RandomSource = Math.random): Polynomial {
  const degree = randomInteger(2, 4, random);
  const roots = shuffled(ROOT_CANDIDATES, random).slice(0, degree).sort((a, b) => a - b);
  return {
    degree,
    roots,
    coefficients: coefficientsFromRoots(roots)
  };
}

export function evaluatePolynomial(coefficients: readonly number[], value: number): number {
  return coefficients.reduce((result, coefficient) => result * value + coefficient, 0);
}

export function differentiatePolynomial(coefficients: readonly number[]): number[] {
  const degree = coefficients.length - 1;
  if (degree <= 0) return [0];
  return coefficients.slice(0, -1).map((coefficient, index) => coefficient * (degree - index));
}

export function derivativeOfOrder(coefficients: readonly number[], order: number): number[] {
  let derivative = [...coefficients];
  for (let count = 0; count < order; count += 1) {
    derivative = differentiatePolynomial(derivative);
  }
  return derivative;
}

function removeLeadingZeros(coefficients: readonly number[]): number[] {
  const firstNonZero = coefficients.findIndex((coefficient) => Math.abs(coefficient) > ZERO_EPSILON);
  return firstNonZero === -1 ? [0] : coefficients.slice(firstNonZero);
}

export function solvePolynomialForTarget(
  coefficients: readonly number[],
  target: number
): PolynomialSolutions {
  const equation = [...coefficients];
  equation[equation.length - 1] -= target;
  const normalized = removeLeadingZeros(equation);

  if (normalized.length === 1) {
    return Math.abs(normalized[0]) <= ZERO_EPSILON
      ? { kind: "infinite" }
      : { kind: "finite", values: [] };
  }

  const intervals = findRootIntervals(normalized.map((coefficient) => [0, coefficient])) ?? [];
  const values = intervals
    .map((interval) => (Math.abs(interval.t) <= ZERO_EPSILON ? 0 : interval.t))
    .sort((left, right) => left - right)
    .filter((value, index, allValues) => index === 0 || Math.abs(value - allValues[index - 1]) > ZERO_EPSILON);

  return { kind: "finite", values };
}

export function formatPolynomialLatex(
  coefficients: readonly number[],
  variableName = "x"
): string {
  const degree = coefficients.length - 1;
  const terms: string[] = [];

  coefficients.forEach((coefficient, index) => {
    if (coefficient === 0) return;

    const power = degree - index;
    const magnitude = Math.abs(coefficient);
    const variable = power === 0
      ? ""
      : power === 1
        ? variableName
        : `${variableName}^{${power}}`;
    const numericPart = magnitude === 1 && power > 0 ? "" : String(magnitude);
    const term = `${numericPart}${variable}`;

    if (!terms.length) {
      terms.push(coefficient < 0 ? `-${term}` : term);
    } else {
      terms.push(`${coefficient < 0 ? "-" : "+"} ${term}`);
    }
  });

  return terms.join(" ") || "0";
}

export function formatPolynomialText(
  coefficients: readonly number[],
  variableName = "x"
): string {
  return formatPolynomialLatex(coefficients, variableName)
    .replaceAll("^{", " hoch ")
    .replaceAll("}", "");
}
