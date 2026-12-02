import type { FunctionGraph, GraphQuestion } from "./graphExercise";
import { graphSymbol, type FunctionPlot, type GraphDerivativeOrder } from "./graphPlot";
import { antiderivativeThroughPoint } from "./integralQuestions";
import {
  derivativeOfOrder, evaluatePolynomial, randomInteger, randomItem, shuffled, solvePolynomialForTarget,
  type RandomSource
} from "./polynomial";

const OPTION_LABELS = ["Graph A", "Graph B", "Graph C", "Graph D"];
const OPTION_VALUES = [0, 1, 2, 3];
export type MatchKind = "derivative" | "antiderivative";
const MATCH_TARGETS: Record<GraphDerivativeOrder, Partial<Record<MatchKind, GraphDerivativeOrder>>> = {
  [-1]: { derivative: 0 },
  0: { derivative: 1, antiderivative: -1 },
  1: { derivative: 2, antiderivative: 0 },
  2: { antiderivative: 1 }
};

export function graphMatchKinds(order: GraphDerivativeOrder): MatchKind[] {
  return (["derivative", "antiderivative"] as const).filter((kind) => MATCH_TARGETS[order][kind] !== undefined);
}

function shiftVertically(coefficients: readonly number[], shift: number): number[] {
  return [...coefficients.slice(0, -1), coefficients.at(-1)! + shift];
}

function shiftHorizontally(coefficients: readonly number[], shift: number): number[] {
  // Horner substitution with (x - shift) translates each root and turning point.
  let shifted = [coefficients[0]];
  for (const coefficient of coefficients.slice(1)) {
    shifted = [
      ...shifted.map((value, index) => value - shift * (shifted[index - 1] ?? 0)),
      coefficient - shift * shifted.at(-1)!
    ];
  }
  return shifted;
}

function curveRange(graph: FunctionGraph, coefficients: readonly number[]): { min: number; max: number } {
  const { xMin, xMax } = graph;
  const stationary = solvePolynomialForTarget(derivativeOfOrder(coefficients, 1), 0);
  const roots = stationary.kind === "finite" ? stationary.values.filter((x) => xMin < x && x < xMax) : [];
  const heights = [xMin, xMax, ...roots].map((x) => evaluatePolynomial(coefficients, x));
  return { min: Math.min(...heights), max: Math.max(...heights) };
}

function sharedPlotWindow(graph: FunctionGraph, curves: number[][]): Omit<FunctionPlot, "polynomial"> {
  const { xMin, xMax, xTicks } = graph;
  const ranges = curves.map((coefficients) => curveRange(graph, coefficients));
  const min = Math.min(0, ...ranges.map((range) => range.min));
  const max = Math.max(0, ...ranges.map((range) => range.max));
  const padding = (max - min) * 0.045;
  const yMin = min - padding;
  const yMax = max + padding;
  const desiredStep = (yMax - yMin) / 5;
  const power = 10 ** Math.floor(Math.log10(desiredStep));
  const step = [1, 2, 2.5, 5, 10].find((factor) => factor * power >= desiredStep)! * power;
  const firstTick = Math.ceil(yMin / step);
  const lastTick = Math.floor(yMax / step);
  const yTicks = Array.from({ length: lastTick - firstTick + 1 }, (_, index) =>
    Number(((index + firstTick) * step).toPrecision(10))
  );
  return { xMin, xMax, xTicks, yMin, yMax, yTicks };
}

function centerCurve(graph: FunctionGraph, coefficients: readonly number[], spanLimit = Infinity): number[] {
  const { min, max } = curveRange(graph, coefficients);
  const factor = Math.min(1, spanLimit / (max - min));
  const centered = shiftVertically(coefficients, -(min + max) / 2);
  return centered.map((coefficient) => factor * coefficient);
}

function equalCoefficients(left: readonly number[], right: readonly number[]): boolean {
  return left.length === right.length && left.every((value, index) => Math.abs(value - right[index]) < 1e-8);
}

function antiderivativeOptions(
  polynomial: readonly number[], wrong: readonly number[][], correctCount: number, shiftUnit: number, random: RandomSource
): number[][] {
  const translate = (curve: readonly number[], units: number) => shiftVertically(curve, units * shiftUnit);
  const translatedPair = (curve: readonly number[]) => {
    const offset = randomInteger(-2, 2, random);
    const gap = randomItem([-4, -3, 3, 4], random);
    return [translate(curve, offset), translate(curve, offset + gap)];
  };
  const makeSimilarDistractors = random() < 0.5;
  const distractors = shuffled(wrong, random);
  const correct = correctCount === 2 ? translatedPair(polynomial) : [translate(polynomial, randomInteger(-2, 2, random))];
  const incorrect = makeSimilarDistractors
    ? [...translatedPair(distractors[0]), ...distractors.slice(1, 3 - correctCount)]
    : distractors.slice(0, 4 - correctCount).map((curve) => translate(curve, randomInteger(-2, 2, random)));
  return [...correct, ...incorrect];
}

export function createGraphMatchQuestion(graph: FunctionGraph, kind: MatchKind, random: RandomSource): GraphQuestion {
  const { polynomial, derivativeOrder, functionName } = graph;
  const targetOrder = MATCH_TARGETS[derivativeOrder][kind];
  if (targetOrder === undefined) throw new RangeError("Diese Graphenzuordnung ist nicht verfügbar.");
  const given = polynomial.coefficients;
  const antiderivative = kind === "antiderivative";
  const correctCount = antiderivative && random() < 0.5 ? 2 : 1;
  const firstDerivative = derivativeOfOrder(given, 1);
  const primitive = antiderivative ? antiderivativeThroughPoint(polynomial, "x", 0, 0) : undefined;
  const correctCurve = primitive
    ? centerCurve(graph, primitive.scaledCoefficients.map((coefficient) => coefficient / primitive.scale))
    : firstDerivative;
  const { min, max } = curveRange(graph, correctCurve);
  const span = max - min;
  const wrongDegree = antiderivative ? centerCurve(graph, given, span * 1.15) : derivativeOfOrder(given, 2);
  const shifted = shiftHorizontally(correctCurve, random() < 0.5 ? -0.5 : 0.5);
  const wrong = [
    wrongDegree,
    correctCurve.map((coefficient) => -coefficient),
    antiderivative ? centerCurve(graph, shifted) : shifted
  ];
  const curves = shuffled(antiderivative
    ? antiderivativeOptions(correctCurve, wrong, correctCount, span / 12, random)
    : [correctCurve, ...wrong], random);
  const answers = curves.flatMap((curve, index) => (
    (antiderivative ? equalCoefficients(derivativeOfOrder(curve, 1), given)
      : equalCoefficients(curve, firstDerivative)) ? [index] : []
  ));
  if (curves.length !== OPTION_LABELS.length || answers.length !== correctCount
    || curves.some((curve, index) => curves.slice(index + 1).some((other) => equalCoefficients(curve, other)))) {
    throw new Error("Die Graphenauswahl enthält unerwartete Lösungen.");
  }
  const targetSymbol = graphSymbol(functionName, targetOrder);
  const givenLatex = graphSymbol(functionName, derivativeOrder, true);
  const targetLatex = graphSymbol(functionName, targetOrder, true);
  const relation = antiderivative
    ? `\\frac{d}{dx}${targetLatex}(x)=${givenLatex}(x)`
    : `\\frac{d}{dx}${givenLatex}(x)=${targetLatex}(x)`;
  const window = sharedPlotWindow(graph, curves);
  const target = antiderivative && derivativeOrder === 0
    ? `eine Stammfunktion ${targetSymbol}(x) von ${functionName}`
    : `${targetSymbol}(x)`;
  const prompt = antiderivative
    ? `Welche Graphen können ${target} darstellen? Wähle alle passenden aus.`
    : `Welcher Graph zeigt ${target}?`;
  return {
    type: "graph-match", graphMatchKind: kind, prompt, answers, answerTolerance: 0, answerLabels: OPTION_LABELS,
    calculationLatex: relation,
    calculationNote: antiderivative
      ? "Die Steigung eines passenden Graphen stimmt an jeder Stelle mit der gegebenen Höhe überein. Vertikale Verschiebungen sind möglich."
      : "Die Höhe des gesuchten Graphen entspricht an jeder Stelle der Steigung des gegebenen Graphen.",
    presentation: {
      kind: "multiple-choice", choices: OPTION_VALUES, labels: OPTION_LABELS,
      graphs: curves.map((coefficients) => ({ ...window, polynomial: { coefficients } })),
      singleChoice: !antiderivative
    }
  };
}
