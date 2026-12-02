import { formatNumber, uniqueSorted } from "./answers";
import type { ExerciseSettings, FunctionQuestion } from "./exercise";
import { integrateInterval } from "./integralQuestions";
import { generateNumberChoices, type AnswerInputMode, type AnswerPresentation } from "./multipleChoice";
import {
  derivativeOfOrder, evaluatePolynomial, randomInteger, randomItem, shuffled, solvePolynomialForTarget,
  type Polynomial, type RandomSource
} from "./polynomial";
import { derivativeOrderForType, QUESTION_TEMPLATES, type ExerciseType, type QuestionTemplate } from "./questionTemplates";
import type { DisplayQuestion } from "./questionUi";
import { formatCalculationPathLatex } from "./resultFormatting";
import { generateStatementChoice, STATEMENT_TEMPLATES, STATEMENT_TOPICS, type StatementContext } from "./statementQuestions";
import { generateGraphRelationQuestions } from "./graphRelations";
import { createGraphMatchQuestion, graphMatchKinds, type MatchKind } from "./graphMatching";
import { graphSymbol, type GraphDerivativeOrder } from "./graphPlot";

export type FunctionGraph = {
  polynomial: Polynomial;
  functionName: string;
  derivativeOrder: GraphDerivativeOrder;
  xTicks: number[];
  yTicks: number[];
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
};

type GraphQuestionType = ExerciseType | "statements" | "graph-relation" | "graph-match";
export type GraphQuestion = DisplayQuestion & {
  type: GraphQuestionType;
  presentation: AnswerPresentation;
  calculationLatex: string;
  calculationNote?: string;
  position?: number;
  interval?: [number, number];
  target?: number;
  relationKeys?: string[];
  graphMatchKind?: MatchKind;
};

export type GraphSettings = ExerciseSettings & { answerInputMode: AnswerInputMode };
type GraphQuestionCandidate = Omit<GraphQuestion, "presentation">;
type Interval = [number, number];
const ROUND_LENGTH = 8;
const STATEMENT_COUNT = 2;
const CHANGE_TYPES = ["difference-direct", "absolute-change-direct", "relative-change-direct"] as const;
const INTEGRATION_TYPES = ["integral-direct", "antiderivative"] as const;
const SIGN_CHOICES = [-1, 0, 1];
const SIGN_LABELS = { [-1]: "Negativ", 0: "Null", 1: "Positiv" };
const DIRECTION_LABELS = { [-1]: "Fällt", 0: "Waagrechte Tangente", 1: "Steigt" };

function integerTicks(min: number, max: number): number[] {
  return Array.from({ length: max - min + 1 }, (_, index) => min + index);
}

function rootsAt(coefficients: readonly number[], target = 0): number[] {
  const solutions = solvePolynomialForTarget(coefficients, target);
  return solutions.kind === "finite" ? solutions.values : [];
}

function pairs(ticks: readonly number[]): Interval[] {
  return ticks.flatMap((left, index) => ticks.slice(index + 1).map((right): Interval => [left, right]));
}

function isLabelled(value: number, ticks: readonly number[]): boolean {
  return ticks.some((tick) => Math.abs(value - tick) < 1e-7);
}

export function generateFunctionGraph(
  random: RandomSource = Math.random, previous?: FunctionGraph, derivativeOrder: GraphDerivativeOrder = 1
): FunctionGraph {
  const degree = randomInteger(2, 3, random);
  let center = randomInteger(-1, 1, random);
  const height = randomInteger(-1, 1, random);
  const sign = random() < 0.5 ? -1 : 1;
  const coefficientsAt = (h: number) => (degree === 2
    ? [1, -2 * h, h ** 2 + height]
    : [1, -3 * h, 3 * h ** 2 - 3, -(h ** 3) + 3 * h + height]).map((value) => sign * value);
  let coefficients = coefficientsAt(center);
  if (previous?.polynomial.coefficients.join() === coefficients.join()) {
    center = center === 1 ? -1 : center + 1;
    coefficients = coefficientsAt(center);
  }
  const roots = rootsAt(coefficients);
  const radius = degree === 2 ? 3.15 : 2.25;
  const xMin = center - radius;
  const xMax = center + radius;
  const critical = rootsAt(derivativeOfOrder(coefficients, 1));
  const heights = [xMin, xMax, ...critical].map((x) => evaluatePolynomial(coefficients, x));
  const yMin = Math.floor(Math.min(0, ...heights)) - 1;
  const yMax = Math.ceil(Math.max(0, ...heights)) + 1;
  return {
    polynomial: { coefficients, degree, roots },
    derivativeOrder,
    functionName: randomItem(["f", "g", "h"], random),
    xMin, xMax, yMin, yMax,
    xTicks: integerTicks(Math.ceil(xMin), Math.floor(xMax)),
    yTicks: integerTicks(yMin, yMax)
  };
}

export function nextGraphDerivativeOrder(order: GraphDerivativeOrder): GraphDerivativeOrder {
  return order === 2 ? -1 : order === 1 ? 2 : order === 0 ? 1 : 0;
}

function numericQuestion(
  graph: FunctionGraph, type: ExerciseType, template: QuestionTemplate, position: number,
  target: number, answers: number[], interval?: Interval
): GraphQuestionCandidate {
  const functionName = graphSymbol(graph.functionName, graph.derivativeOrder);
  const show = (value: number) => formatNumber(value).replace("-", "−");
  const question: FunctionQuestion = {
    type, answerMode: template.answerMode, terminologyLevel: template.terminologyLevel,
    derivativeOrder: derivativeOrderForType(type), argumentValue: position,
    secondArgumentValue: interval?.[1], targetValue: target, answers,
    prompt: template.render({
      functionName, argumentName: "x", argumentValue: show(position),
      secondArgumentValue: interval ? show(interval[1]) : "", targetValue: show(target)
    })
  };
  return {
    type, prompt: question.prompt, answers, position, interval, target,
    calculationLatex: formatCalculationPathLatex(question, functionName, "x")
  };
}

function signQuestion(
  type: ExerciseType, prompt: string, value: number, expression: string,
  position: number, interval?: Interval
): GraphQuestionCandidate {
  const sign = Math.abs(value) < 1e-8 ? 0 : Math.sign(value);
  return {
    type, prompt, position, interval, answers: [sign],
    answerLabels: type === "antiderivative" ? DIRECTION_LABELS : SIGN_LABELS,
    calculationLatex: expression + (sign < 0 ? "<0" : sign > 0 ? ">0" : "=0")
  };
}

function graphCandidates(graph: FunctionGraph, settings: GraphSettings): GraphQuestionCandidate[] {
  const { polynomial, xTicks, yTicks, derivativeOrder } = graph;
  const f = graphSymbol(graph.functionName, derivativeOrder);
  const showPrimitive = derivativeOrder === 0 && settings.includeIntegralQuestions;
  const { coefficients } = polynomial;
  const height = (x: number) => evaluatePolynomial(coefficients, x);
  const slopes = derivativeOfOrder(coefficients, 1);
  const curvatures = derivativeOfOrder(coefficients, 2);
  const critical = rootsAt(slopes);
  const atTicks = xTicks.filter((x) => isLabelled(height(x), yTicks));
  const result: GraphQuestionCandidate[] = [];
  function addNumeric(
    type: ExerciseType, position: number, target: number, answers: number[], interval?: Interval
  ): void {
    for (const template of QUESTION_TEMPLATES[type]) {
      if (template.terminologyLevel > settings.terminologyLevel || (template.answerMode === "zero" && target !== 0)) continue;
      const question = numericQuestion(graph, type, template, position, target, answers, interval);
      // A zero of even multiplicity touches the axis.
      if (type === "function-inverse" && question.prompt.includes("schneidet")
        && answers.some((x) => Math.abs(evaluatePolynomial(slopes, x)) < 1e-8)) continue;
      result.push(question);
    }
  }

  atTicks.forEach((x) => addNumeric("function-direct", x, height(x), [height(x)]));
  for (const y of yTicks) {
    const tangentHits = critical.filter((x) => Math.abs(height(x) - y) < 1e-8);
    const solutions = [...rootsAt(coefficients, y), ...tangentHits];
    const visiblyUnreachable = polynomial.degree === 2
      && Math.sign(coefficients[0]) * (y - height(critical[0])) <= -1;
    if (!solutions.length && !visiblyUnreachable) continue;
    if (solutions.some((x) => !isLabelled(x, xTicks))) continue;
    addNumeric("function-inverse", 0, y, uniqueSorted(solutions.map(Math.round)));
  }

  for (const [type, values] of [["first-inverse", critical], ["second-inverse", rootsAt(curvatures)]] as const) {
    if (values.every((x) => isLabelled(x, xTicks))) addNumeric(type, 0, 0, values.map(Math.round));
  }
  const first = graphSymbol(graph.functionName, derivativeOrder === -1 ? 0 : 1, true);
  const second = graphSymbol(graph.functionName, derivativeOrder === -1 ? 1 : 2, true);
  for (const x of xTicks) {
    const slopePrompt = derivativeOrder === -1
      ? `Welches Vorzeichen hat ${graph.functionName}(${x})?`
      : `Welches Vorzeichen hat die Steigung des Graphen bei x = ${x}?`;
    result.push(signQuestion("first-direct", slopePrompt,
      evaluatePolynomial(slopes, x), `${first}(${x})`, x));
    const curvature = settings.terminologyLevel === 1 ? "die Krümmung des Graphen" : "die zweite Ableitung";
    result.push(signQuestion("second-direct", `Welches Vorzeichen hat ${curvature} bei x = ${x}?`,
      evaluatePolynomial(curvatures, x), `${second}(${x})`, x));
    if (showPrimitive) {
      result.push(signQuestion("antiderivative",
        `Steigt oder fällt eine Stammfunktion von ${f} bei x = ${x}, oder hat sie dort eine waagrechte Tangente?`,
        height(x), `${graphSymbol(graph.functionName, -1)}^{\\prime}(${x})=${f}(${x})`, x));
    }
  }

  if (settings.includeChangeQuestions) {
    for (const interval of pairs(atTicks)) {
      const [a, b] = interval;
      const change = height(b) - height(a);
      addNumeric("difference-direct", a, change / (b - a), [change / (b - a)], interval);
      addNumeric("absolute-change-direct", a, change, [change], interval);
      if (height(a) !== 0) addNumeric("relative-change-direct", a, change / height(a), [change / height(a)], interval);
    }
  }

  if (settings.includeIntegralQuestions) {
    const center = rootsAt(curvatures)[0];
    for (const interval of pairs(xTicks)) {
      const [a, b] = interval;
      const heights = [a, b, ...critical.filter((x) => a < x && x < b)].map(height);
      const symmetricCancellation = polynomial.degree === 3 && a + b === 2 * center && height(center) === 0;
      if (!symmetricCancellation && !heights.every((y) => y >= 0) && !heights.every((y) => y <= 0)) continue;
      result.push(signQuestion("integral-direct",
        `Welches Vorzeichen hat das bestimmte Integral im Intervall [${a}; ${b}]?`,
        integrateInterval(polynomial, a, b), `\\int_{${a}}^{${b}}${f}(x)\\,dx`, a, interval));
    }
  }
  return result;
}

function graphStatementQuestion(graph: FunctionGraph, settings: GraphSettings, random: RandomSource): GraphQuestion {
  const { polynomial, xTicks, yTicks } = graph;
  const context: StatementContext = {
    ...settings, polynomial, functionName: graphSymbol(graph.functionName, graph.derivativeOrder), argumentName: "x"
  };
  const height = (x: number) => evaluatePolynomial(polynomial.coefficients, x);
  const allIntervals = pairs(xTicks);
  const gridIntervals = pairs(xTicks.filter((x) => isLabelled(height(x), yTicks)));
  const pool = STATEMENT_TOPICS.flatMap((topic) => STATEMENT_TEMPLATES[topic].flatMap((template, index) => {
    if ((template.terminologyLevel ?? 1) > settings.terminologyLevel) return [];
    if (template.rightQuantity === "instantaneous") return [];
    if (template.requiresChangeQuestions && !settings.includeChangeQuestions) return [];
    const order = topic === "height" ? 0 : topic === "curvature" || template.id === "A3" ? 2 : 1;
    const roots = rootsAt(derivativeOfOrder(polynomial.coefficients, order));
    const intervals = (template.leftQuantity ? gridIntervals : allIntervals).filter(([a, b]) => {
      if ((template.leftQuantity === "relative" || template.rightQuantity === "relative") && height(a) === 0) return false;
      if (template.leftQuantity) return true;
      // Keep ambiguous sign transitions away from interval endpoints.
      return roots.every((root) => Math.abs(root - a) >= 0.25 && Math.abs(root - b) >= 0.25);
    });
    if (template.scope === "interval" && !intervals.length) return [];
    return [{ topic, index, intervals }];
  }));
  const shuffledPool = shuffled(pool, random);
  const topical = STATEMENT_TOPICS.flatMap((topic) => shuffledPool.find((entry) => entry.topic === topic) ?? []);
  const selected = [...topical, ...shuffledPool.filter((entry) => !topical.includes(entry))].slice(0, 5);
  const choices = shuffled(selected, random).map(({ topic, index, intervals }) =>
    generateStatementChoice(context, topic, index, random, {
      position: randomItem(xTicks, random),
      interval: randomItem(intervals.length ? intervals : allIntervals, random)
    })
  );
  const prompt = "Kreuze die zutreffende(n) Aussage(n) an.";
  return {
    type: "statements", prompt, answers: [], calculationLatex: "",
    presentation: { kind: "statements", topic: "mixed", prompt, choices }
  };
}

export function generateGraphQuestions(
  graph: FunctionGraph, settings: GraphSettings, random: RandomSource = Math.random,
  completed: readonly GraphQuestion[] = []
): GraphQuestion[] {
  if (completed.length === ROUND_LENGTH) return [...completed];
  const kinds = graphMatchKinds(graph.derivativeOrder);
  const standaloneTotal = ROUND_LENGTH - STATEMENT_COUNT - kinds.length;
  const completedStandalone = completed.filter(({ type }) => type !== "statements" && type !== "graph-match");
  const standaloneCount = standaloneTotal - completedStandalone.length;
  const statementCount = STATEMENT_COUNT - completed.filter(({ type }) => type === "statements").length;
  const questions = graph.derivativeOrder === 1 || graph.derivativeOrder === 2
    ? generateGraphRelationQuestions(graph, graph.derivativeOrder, settings, random, completed, standaloneCount, statementCount)
    : generateDirectGraphQuestions(graph, settings, random, completedStandalone, standaloneTotal, standaloneCount, statementCount);
  const matches = kinds
    .filter((kind) => !completed.some(({ graphMatchKind }) => graphMatchKind === kind))
    .map((kind) => createGraphMatchQuestion(graph, kind, random));
  return [...completed, ...shuffled([...questions, ...matches], random)];
}

function generateDirectGraphQuestions(
  graph: FunctionGraph, settings: GraphSettings, random: RandomSource,
  completed: readonly GraphQuestion[], standaloneTotal: number, standaloneCount: number, statementCount: number
): GraphQuestion[] {
  const candidates = graphCandidates(graph, settings).filter((candidate) =>
    !completed.some((question) => question.calculationLatex === candidate.calculationLatex)
  );
  const chosen: GraphQuestionCandidate[] = [];
  const completedTypes = new Set(completed.map((question) => question.type));
  const inverseDraw = random();
  const pick = (type: ExerciseType): boolean => {
    if (chosen.length >= standaloneCount || completedTypes.has(type)) return false;
    const options = candidates.filter((candidate) => candidate.type === type);
    if (!options.length) return false;
    if (type === "function-inverse") {
      const preferred = options.filter((option) => (option.answers.length === 0) === (inverseDraw < 0.2));
      chosen.push(randomItem(preferred.length ? preferred : options, random));
    } else {
      chosen.push(randomItem(options, random));
    }
    completedTypes.add(type);
    return true;
  };
  const readingTypes = ["function-direct", "function-inverse"] as const;
  const derivativeTypes = ["first-direct", "first-inverse", "second-direct", "second-inverse"] as const;
  const groups = [readingTypes, derivativeTypes, CHANGE_TYPES, INTEGRATION_TYPES];
  for (const group of groups) {
    if (!group.some((type) => completedTypes.has(type))) shuffled<ExerciseType>(group, random).some(pick);
  }
  shuffled<ExerciseType>(groups.flat(), random).forEach(pick);
  for (const candidate of shuffled(candidates, random)) {
    if (chosen.length === standaloneCount) break;
    if (!chosen.some((question) => question.calculationLatex === candidate.calculationLatex)) chosen.push(candidate);
  }

  const numeric = shuffled(chosen.filter((question) => !question.answerLabels), random);
  const alreadyMultipleChoice = completed.filter((question) => question.presentation.kind !== "text").length
    + chosen.length - numeric.length;
  const multipleChoice = new Set(numeric.slice(0, settings.answerInputMode === "multiple-choice" ? numeric.length
    : settings.answerInputMode === "mixed" ? Math.max(0, Math.floor(standaloneTotal / 2) - alreadyMultipleChoice) : 0));
  const questions = chosen.map((candidate): GraphQuestion => ({
    ...candidate,
    presentation: candidate.answerLabels
      ? { kind: "multiple-choice", choices: SIGN_CHOICES, labels: SIGN_CHOICES.map((sign) => candidate.answerLabels![sign]) }
      : multipleChoice.has(candidate)
        ? { kind: "multiple-choice", choices: graphNumberChoices(graph, candidate, random) }
        : { kind: "text" }
  }));
  const statementQuestions = Array.from({ length: statementCount }, () => graphStatementQuestion(graph, settings, random));
  return [...questions, ...statementQuestions];
}

function graphNumberChoices(graph: FunctionGraph, question: GraphQuestionCandidate, random: RandomSource): number[] {
  const ticks = question.type === "function-direct" ? graph.yTicks
    : question.type.endsWith("-inverse") ? graph.xTicks : undefined;
  if (!ticks) return generateNumberChoices(question.answers, random);
  const distractors = shuffled(ticks.filter((tick) => !question.answers.includes(tick)), random);
  return shuffled([...question.answers, ...distractors.slice(0, 6 - question.answers.length)], random);
}
