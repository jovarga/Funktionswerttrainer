import {
  differentiatePolynomial,
  evaluatePolynomial,
  randomInteger,
  solvePolynomialForTarget,
  type RandomSource
} from "./polynomial";

export type EconomicsFunctions = {
  costCoefficients: number[];
  priceCoefficients: number[];
  revenueCoefficients: number[];
  profitCoefficients: number[];
  saturationQuantity: number;
  domainUpperBound: number;
  domainFactor: number;
  fixedCosts: number;
  maximumPrice: number;
  breakEvenQuantities: [number, number];
};

const MAX_GENERATION_ATTEMPTS = 1_000;

function increasingPolynomial(degree: number, saturation: number, random: RandomSource): number[] {
  const slope = randomInteger(1, 6, random);
  if (degree === 1) return [slope, 0];

  const scale = randomInteger(1, 3, random);
  if (degree === 2) return [scale, slope, 0];

  const inflection = randomInteger(1, saturation - 1, random);
  // The derivative is 3 * scale * (x - inflection)^2 + slope > 0.
  return [scale, -3 * scale * inflection, 3 * scale * inflection ** 2 + slope, 0];
}

function subtractPolynomials(left: readonly number[], right: readonly number[]): number[] {
  const length = Math.max(left.length, right.length);
  return Array.from({ length }, (_, index) => (
    (left[index - (length - left.length)] ?? 0)
    - (right[index - (length - right.length)] ?? 0)
  ));
}

function maximumOnInterval(coefficients: readonly number[], end: number): number {
  const stationary = solvePolynomialForTarget(differentiatePolynomial(coefficients), 0);
  const interior = stationary.kind === "finite"
    ? stationary.values.filter((value) => value > 0 && value < end)
    : [];
  return Math.max(...[0, ...interior, end].map((value) => evaluatePolynomial(coefficients, value)));
}

export function generateEconomicsFunctions(
  random: RandomSource = Math.random,
  previous?: EconomicsFunctions
): EconomicsFunctions {
  const costDegree = randomInteger(1, 3, random);
  const priceDegree = randomInteger(1, 2, random);

  for (let attempt = 0; attempt < MAX_GENERATION_ATTEMPTS; attempt += 1) {
    const saturationQuantity = randomInteger(4, 10, random);
    const variableCosts = increasingPolynomial(costDegree, saturationQuantity, random);
    const pricePrimitive = increasingPolynomial(priceDegree, saturationQuantity, random);
    const maximumPrice = evaluatePolynomial(pricePrimitive, saturationQuantity);
    const priceCoefficients = pricePrimitive.map((coefficient) => -coefficient);
    priceCoefficients[priceCoefficients.length - 1] = maximumPrice;
    const revenueCoefficients = [...priceCoefficients, 0];
    const availableForFixedCosts = subtractPolynomials(revenueCoefficients, variableCosts);
    const maximum = maximumOnInterval(availableForFixedCosts, saturationQuantity);
    const largestFixedCosts = Math.ceil(maximum) - 1;
    // K > G is equivalent to C > max(E / 2 - variableCosts).
    const twiceVariableCosts = variableCosts.map((coefficient) => 2 * coefficient);
    const revenueAboveTwiceVariableCosts = subtractPolynomials(revenueCoefficients, twiceVariableCosts);
    const lowerBound = maximumOnInterval(revenueAboveTwiceVariableCosts, saturationQuantity) / 2;
    const smallestFixedCosts = Math.max(1, Math.floor(lowerBound) + 1);
    if (largestFixedCosts < smallestFixedCosts) continue;

    const fixedCosts = randomInteger(smallestFixedCosts, largestFixedCosts, random);
    const costCoefficients = [...variableCosts];
    costCoefficients[costCoefficients.length - 1] = fixedCosts;
    const profitCoefficients = subtractPolynomials(revenueCoefficients, costCoefficients);
    const profitAboveCosts = subtractPolynomials(profitCoefficients, costCoefficients);
    if (maximumOnInterval(profitAboveCosts, saturationQuantity) >= 0) continue;
    const solutions = solvePolynomialForTarget(profitCoefficients, 0);
    if (solutions.kind !== "finite") continue;

    const breakEvenQuantities = solutions.values
      .filter((value) => value > 0 && value < saturationQuantity);
    if (breakEvenQuantities.length !== 2) continue;
    if (
      previous
      && costCoefficients.join(",") === previous.costCoefficients.join(",")
      && priceCoefficients.join(",") === previous.priceCoefficients.join(",")
    ) continue;

    const domainFactorPercent = randomInteger(101, 149, random);
    return {
      costCoefficients,
      priceCoefficients,
      revenueCoefficients,
      profitCoefficients,
      saturationQuantity,
      domainUpperBound: Math.ceil(saturationQuantity * domainFactorPercent / 100),
      domainFactor: domainFactorPercent / 100,
      fixedCosts,
      maximumPrice,
      breakEvenQuantities: [breakEvenQuantities[0], breakEvenQuantities[1]]
    };
  }

  throw new Error("Es konnten keine geeigneten Kosten- und Preisfunktionen erzeugt werden.");
}
