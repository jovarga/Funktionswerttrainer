import { Polynomial } from "nerdamer/algebra";
import { ANSWER_TOLERANCE } from "./answers";

export type PolynomialAnswer = {
  argumentName: string;
  scaledCoefficients: readonly number[];
  scale: number;
};

const MAX_DEGREE = 12;
const COEFFICIENT_LIMIT = 10n ** 512n;
const DECIMAL = /^(?:\d+(?:\.\d*)?|\.\d+)$/;

export function parsePolynomialAnswer(input: string, argumentName: string): number[] | null {
  if (input.length > 256) return null;
  const expression = input.trim().replaceAll("−", "-").replace(/[·×]/g, "*").replaceAll(",", ".");
  const definition = expression.match(/^[a-z]\s*\(\s*([a-z])\s*\)\s*=\s*/i);
  if (definition && definition[1] !== argumentName) return null;
  const tokens = expression.slice(definition?.[0].length ?? 0)
    .match(/\d+(?:\.\d*)?|\.\d+|\S/g) ?? [];
  let index = 0;
  const peek = () => tokens[index];
  const take = () => tokens[index++];
  const variables = [argumentName];

  function bounded(polynomial: Polynomial): Polynomial {
    // Bound exact arithmetic before another operation can amplify the result.
    if (polynomial.numericCoeffs().some(({ numerator, denominator }) =>
      numerator <= -COEFFICIENT_LIMIT || numerator >= COEFFICIENT_LIMIT || denominator >= COEFFICIENT_LIMIT
    )) throw new RangeError();
    return polynomial;
  }

  // Keep the trainer's input grammar, especially the order of multiplication and
  // division. Nerdamer handles all polynomial arithmetic and coefficient collection.
  function sum(): Polynomial {
    let result = product();
    while (peek() === "+" || peek() === "-") {
      const operator = take();
      const next = product();
      result = bounded(operator === "+" ? result.plus(next) : result.minus(next));
    }
    return result;
  }

  function product(): Polynomial {
    let result = signedPower();
    while (peek() === "*" || peek() === "/" || peek() === argumentName || peek() === "(") {
      if (peek() === "/") {
        take();
        const divisor = signedPower();
        const constant = divisor.constantTerm();
        // Check before dividing, since cancellation could hide a hole in the domain.
        if (divisor.deg() !== 0 || constant.isZero()) throw new SyntaxError();
        result = bounded(result.times(new Polynomial(constant.pow(-1), variables)));
      } else {
        if (peek() === "*") take();
        const factor = signedPower();
        if (result.deg() + factor.deg() > MAX_DEGREE) throw new RangeError();
        result = bounded(result.times(factor));
      }
    }
    return result;
  }

  function signedPower(): Polynomial {
    if (peek() === "+" || peek() === "-") {
      const sign = take() === "+" ? 1 : -1;
      const value = signedPower();
      return sign === 1 ? value : new Polynomial(0, variables).minus(value);
    }
    const base = atom();
    if (peek() !== "^") return base;
    take();
    const exponent = take();
    if (!/^\d+$/.test(exponent ?? "")) throw new SyntaxError();
    const power = Number(exponent);
    if (power > MAX_DEGREE || base.deg() * power > MAX_DEGREE) throw new RangeError();
    return bounded(base.pow(power));
  }

  function atom(): Polynomial {
    const token = take();
    if (token === "(") {
      const value = sum();
      if (take() !== ")") throw new SyntaxError();
      return value;
    }
    if (token === argumentName || DECIMAL.test(token ?? "")) return new Polynomial(token, variables);
    throw new SyntaxError();
  }

  try {
    const coefficients = sum().toArray(true, argumentName);
    return index === tokens.length && coefficients.every(Number.isFinite) ? coefficients.reverse() : null;
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof RangeError) return null;
    throw error;
  }
}

export function polynomialAnswerMatches(answer: PolynomialAnswer, submitted: readonly number[]): boolean {
  const expected = answer.scaledCoefficients;
  const powerCount = Math.max(expected.length, submitted.length);
  for (let power = 0; power < powerCount; power += 1) {
    const target = (expected.at(-1 - power) ?? 0) / answer.scale;
    const actual = submitted.at(-1 - power) ?? 0;
    if (!(actual >= target - ANSWER_TOLERANCE && actual <= target + ANSWER_TOLERANCE)) return false;
  }
  return true;
}

function greatestCommonDivisor(left: number, right: number): number {
  return right === 0 ? left : greatestCommonDivisor(right, left % right);
}

export function formatPolynomialAnswer(answer: PolynomialAnswer, latex = false): string {
  const terms: string[] = [];
  answer.scaledCoefficients.forEach((coefficient, index) => {
    if (coefficient === 0) return;
    const power = answer.scaledCoefficients.length - 1 - index;
    const magnitude = Math.abs(coefficient);
    const divisor = greatestCommonDivisor(magnitude, answer.scale);
    const numerator = magnitude / divisor;
    const denominator = answer.scale / divisor;
    const factor = denominator > 1
      ? latex ? `\\frac{${numerator}}{${denominator}}` : `${numerator}/${denominator}`
      : numerator === 1 && power > 0 ? "" : String(numerator);
    const variable = power > 0 ? answer.argumentName : "";
    const exponent = power > 1 ? latex ? `^{${power}}` : `^${power}` : "";
    const sign = terms.length ? (coefficient < 0 ? " - " : " + ") : (coefficient < 0 ? "-" : "");
    terms.push(`${sign}${factor}${variable}${exponent}`);
  });
  return terms.join("") || "0";
}
