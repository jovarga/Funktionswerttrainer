import type { EconomicsFunctions } from "./economics";
import {
  ECONOMICS_QUESTION_TEMPLATES,
  ECONOMICS_TOPICS,
  renderEconomicsPrompt,
  type EconomicsTopic
} from "./economicsQuestionTemplates";
import {
  differentiatePolynomial,
  evaluatePolynomial,
  randomInteger,
  shuffled,
  solvePolynomialForTarget,
  type RandomSource
} from "./polynomial";

export type EconomicsQuestion = {
  typeId: number;
  formulationId: string;
  topic: EconomicsTopic;
  prompt: string;
  answers: number[];
  answerKind: "set" | "coordinate";
  coordinateLabels?: [string, string];
  calculationLatex: string;
  argumentValue: number;
  targetValue: number;
};

type Quantity = {
  coefficients: number[];
  dividedByX: boolean;
  latex: (argument: string) => string;
};

function subtract(left: number[], right: number[]): number[] {
  const length = Math.max(left.length, right.length);
  return Array.from({ length }, (_, index) => (
    (left[index - length + left.length] ?? 0) - (right[index - length + right.length] ?? 0)
  ));
}

function realRoots(coefficients: number[]): number[] | null {
  const roots = solvePolynomialForTarget(coefficients, 0);
  return roots.kind === "finite" ? roots.values : null;
}

function maximumPositions(coefficients: number[], end: number): number[] {
  const interior = (realRoots(differentiatePolynomial(coefficients)) ?? [])
    .filter((value) => value > 0 && value < end);
  const positions = [0, ...interior, end];
  const values = positions.map((value) => evaluatePolynomial(coefficients, value));
  const maximum = Math.max(...values);
  return positions.filter((_, index) => Math.abs(values[index] - maximum) <= 1e-7);
}

function quantities(functions: EconomicsFunctions): Record<number, Quantity> {
  const K = functions.costCoefficients;
  const V = [...K];
  V[V.length - 1] = 0;
  const at = (name: string) => (argument: string) => `${name}\\left(${argument}\\right)`;
  const profile = (coefficients: number[], name: string): Quantity => ({
    coefficients, dividedByX: false, latex: at(name)
  });
  const cost = profile(K, "K");
  const variable = profile(V, "K_v");
  const marginal = profile(differentiatePolynomial(K), "K^{\\prime}");
  const unit: Quantity = {
    coefficients: K, dividedByX: true,
    latex: at("\\overline{K}")
  };
  const variableUnit = profile(V.slice(0, -1), "\\overline{K}_v");
  const price = profile(functions.priceCoefficients, "p");
  const revenue = profile(functions.revenueCoefficients, "E");
  const marginalRevenue = profile(differentiatePolynomial(functions.revenueCoefficients), "E^{\\prime}");
  const profit = profile(functions.profitCoefficients, "G");
  const marginalProfit = profile(differentiatePolynomial(functions.profitCoefficients), "G^{\\prime}");
  return {
    1: cost, 2: cost, 3: variable, 4: variable, 5: marginal, 6: marginal,
    7: unit, 8: unit, 9: variableUnit, 10: variableUnit,
    15: price, 16: price, 19: revenue, 20: marginalRevenue, 21: marginalRevenue,
    22: profit, 23: profit, 24: marginalProfit, 25: marginalProfit
  };
}

function quantityValue(quantity: Quantity, position: number): number {
  const value = evaluatePolynomial(quantity.coefficients, position);
  return quantity.dividedByX ? value / position : value;
}

function inverseAnswers(quantity: Quantity, target: number, end: number, positiveOnly: boolean): number[] | null {
  const equation = [...quantity.coefficients];
  if (quantity.dividedByX) equation[equation.length - 2] -= target;
  else equation[equation.length - 1] -= target;
  const roots = realRoots(equation);
  if (!roots) return null;
  return roots.filter((value) => (
    (positiveOnly ? value > 1e-8 : value >= 0)
    && value <= end + 1e-8
  ));
}

function unitCostMinimum(functions: EconomicsFunctions): { positions: number[]; value: number } {
  const K = functions.costCoefficients;
  const numerator = subtract([...differentiatePolynomial(K), 0], K);
  const positions = [functions.domainUpperBound, ...(realRoots(numerator) ?? [])
    .filter((value) => value > 0 && value < functions.domainUpperBound)];
  const values = positions.map((value) => evaluatePolynomial(K, value) / value);
  const minimum = Math.min(...values);
  return { positions: positions.filter((_, index) => Math.abs(values[index] - minimum) < 1e-7), value: minimum };
}

function variableUnitCostMinimum(functions: EconomicsFunctions): { positions: number[]; value: number } {
  const coefficients = functions.costCoefficients.slice(0, -1);
  if (coefficients.length < 3) return { positions: [], value: coefficients.at(-1) as number };
  const position = Math.min(functions.domainUpperBound, -coefficients[1] / (2 * coefficients[0]));
  return { positions: [position], value: evaluatePolynomial(coefficients, position) };
}

const INVERSE_IDS = new Set([2, 4, 6, 8, 10, 16, 21, 23, 25]);

function generateQuestion(
  typeId: number,
  functions: EconomicsFunctions,
  random: RandomSource
): Omit<EconomicsQuestion, "formulationId" | "topic" | "prompt"> | null {
  const end = functions.saturationQuantity;
  const quantity = quantities(functions)[typeId];
  const argumentValue = randomInteger(2, end, random);
  let targetValue = 0;
  let answers: number[];
  let answerKind: EconomicsQuestion["answerKind"] = "set";
  let coordinateLabels: EconomicsQuestion["coordinateLabels"];
  let calculationLatex: string;

  if (quantity) {
    if (INVERSE_IDS.has(typeId)) {
      targetValue = Math.round(quantityValue(quantity, argumentValue));
      answers = inverseAnswers(quantity, targetValue, functions.domainUpperBound, typeId === 8 || typeId === 10) ?? [];
      calculationLatex = `${quantity.latex("x")}=${targetValue}`;
    } else {
      answers = [quantityValue(quantity, argumentValue)];
      calculationLatex = quantity.latex(String(argumentValue));
    }
  } else if (typeId === 11 || typeId === 12) {
    const minimum = unitCostMinimum(functions);
    answers = typeId === 11 ? minimum.positions : [minimum.value];
    calculationLatex = typeId === 11
      ? "\\overline{K}^{\\prime}(x)=0"
      : "\\overline{K}(x_{\\mathrm{opt}})";
  } else if (typeId === 13 || typeId === 14) {
    const minimum = variableUnitCostMinimum(functions);
    if (typeId === 13 && functions.costCoefficients.length === 2) return null;
    answers = typeId === 13 ? minimum.positions : [minimum.value];
    calculationLatex = typeId === 13
      ? "\\overline{K}_v^{\\prime}(x)=0"
      : "\\overline{K}_v(x_{\\mathrm{min}})";
  } else if (typeId === 17) {
    answers = [functions.maximumPrice];
    calculationLatex = "p(0)";
  } else if (typeId === 18) {
    answers = [end];
    calculationLatex = "p(x)=0";
  } else if (typeId === 26 || typeId === 27 || typeId === 29) {
    const name = typeId === 27 ? "E" : "G";
    const coefficients = typeId === 27 ? functions.revenueCoefficients : functions.profitCoefficients;
    const positions = maximumPositions(coefficients, functions.domainUpperBound);
    if (typeId === 29) {
      if (positions.length !== 1) return null;
      answers = [positions[0], evaluatePolynomial(functions.priceCoefficients, positions[0])];
      answerKind = "coordinate";
      coordinateLabels = ["x_C", "y_C"];
      calculationLatex = "x_C\\rightarrow G^{\\prime}(x)=0,\\quad y_C\\rightarrow p(x_C)";
    } else {
      answers = positions;
      calculationLatex = `${name}^{\\prime}(x)=0`;
    }
  } else if (typeId === 28 || typeId === 30) {
    answers = [functions.breakEvenQuantities[typeId === 28 ? 1 : 0]];
    calculationLatex = `G(x)=0,\\quad\\text{${typeId === 28 ? "zweite" : "erste"} Nullstelle}`;
  } else {
    throw new Error(`Unbekannter wirtschaftlicher Fragetyp: ${typeId}`);
  }

  return { typeId, argumentValue, targetValue, answers, answerKind, coordinateLabels, calculationLatex };
}

export function generateEconomicsQuestions(
  functions: EconomicsFunctions,
  random: RandomSource = Math.random
): EconomicsQuestion[] {
  const selectedTypes = ECONOMICS_TOPICS.flatMap((topic) => {
    const eligible = ECONOMICS_QUESTION_TEMPLATES.filter((template) => {
      if (template.topic !== topic) return false;
      if (functions.costCoefficients.length === 2 && [6, 10, 13].includes(template.id)) return false;
      return true;
    });
    return shuffled(eligible, random).slice(0, topic === "cournot" ? 1 : 2);
  });
  const questions: EconomicsQuestion[] = [];
  const paths = new Set<string>();
  let emptyAnswers = 0;
  for (const template of shuffled(selectedTypes, random)) {
    let question: EconomicsQuestion | null = null;
    for (let attempt = 0; attempt < 1_000 && !question; attempt += 1) {
      const generated = generateQuestion(template.id, functions, random);
      if (!generated || paths.has(generated.calculationLatex)) continue;
      if (generated.answers.length === 0 && emptyAnswers >= 2) continue;
      const formulationIndex = randomInteger(0, template.formulations.length - 1, random);
      question = {
        ...generated,
        topic: template.topic,
        formulationId: `${template.id}${String.fromCharCode(97 + formulationIndex)}`,
        prompt: renderEconomicsPrompt(
          template.formulations[formulationIndex],
          INVERSE_IDS.has(template.id) ? generated.targetValue : generated.argumentValue
        )
      };
    }
    if (!question) throw new Error("Es konnten keine geeigneten wirtschaftlichen Fragen erzeugt werden.");
    questions.push(question);
    paths.add(question.calculationLatex);
    if (question.answers.length === 0) emptyAnswers += 1;
  }
  return questions;
}
