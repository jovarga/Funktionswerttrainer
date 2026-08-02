import {
  derivativeOfOrder,
  evaluatePolynomial,
  generatePolynomial,
  randomInteger,
  randomItem,
  shuffled,
  solvePolynomialForTarget,
  type Polynomial,
  type RandomSource
} from "./polynomial";
import {
  derivativeOrderForType,
  EXERCISE_TYPES,
  QUESTION_TEMPLATES,
  type AnswerMode,
  type ExerciseType,
  type QuestionTemplate,
  type TemplateContext
} from "./questionTemplates";

export type FunctionQuestion = {
  type: ExerciseType;
  answerMode: AnswerMode;
  derivativeOrder: 0 | 1 | 2;
  argumentValue: number;
  targetValue: number;
  prompt: string;
  answers: number[];
};

export type Exercise = {
  polynomial: Polynomial;
  functionName: string;
  argumentName: string;
  questions: FunctionQuestion[];
};

const FUNCTION_NAMES = ["f", "g", "h", "N", "S", "P", "p"] as const;
const ARGUMENT_NAMES = ["x", "z", "t", "s"] as const;
const QUESTION_COUNT = 8;
const MAX_GENERATION_ATTEMPTS = 10_000;
const TARGET_MIN = -10;
const TARGET_MAX = 10;

export type SolutionCount = "none" | "one" | "multiple";

export type InverseTarget = {
  targetValue: number;
  answers: number[];
  solutionCount: SolutionCount;
};

const SOLUTION_COUNT_WEIGHTS: Record<SolutionCount, number> = {
  none: 0.2,
  one: 0.4,
  multiple: 0.4
};

const DIRECT_TYPES: ExerciseType[] = [
  "function-direct",
  "first-direct",
  "second-direct"
];

const INVERSE_TYPES: ExerciseType[] = [
  "function-inverse",
  "first-inverse",
  "second-inverse"
];

function displayNumber(value: number): string {
  return String(value).replace("-", "−");
}

function solutionCountFor(answers: readonly number[]): SolutionCount {
  if (answers.length === 0) return "none";
  if (answers.length === 1) return "one";
  return "multiple";
}

function emptyTargetCandidates(): Record<SolutionCount, number[]> {
  return {
    none: [],
    one: [],
    multiple: []
  };
}

function finiteSolutions(coefficients: readonly number[], targetValue: number): number[] | null {
  const solutions = solvePolynomialForTarget(coefficients, targetValue);
  return solutions.kind === "finite" ? solutions.values : null;
}

function classifyTargetCandidates(
  coefficients: readonly number[]
): Record<SolutionCount, number[]> {
  const candidates = emptyTargetCandidates();

  for (let integer = TARGET_MIN; integer <= TARGET_MAX; integer += 1) {
    const answers = finiteSolutions(coefficients, integer);
    if (answers) candidates[solutionCountFor(answers)].push(integer);
  }

  return candidates;
}

function chooseSolutionCount(
  candidates: Record<SolutionCount, number[]>,
  random: RandomSource
): SolutionCount {
  const available = (Object.keys(SOLUTION_COUNT_WEIGHTS) as SolutionCount[])
    .filter((count) => candidates[count].length > 0);
  const totalWeight = available.reduce((sum, count) => sum + SOLUTION_COUNT_WEIGHTS[count], 0);
  let draw = random() * totalWeight;

  for (const count of available) {
    draw -= SOLUTION_COUNT_WEIGHTS[count];
    if (draw < 0) return count;
  }

  return available[available.length - 1];
}

export function selectInverseTarget(
  coefficients: readonly number[],
  random: RandomSource = Math.random
): InverseTarget {
  const candidates = classifyTargetCandidates(coefficients);
  const solutionCount = chooseSolutionCount(candidates, random);
  const targetValue = randomItem(candidates[solutionCount], random);

  const answers = finiteSolutions(coefficients, targetValue);
  if (!answers) throw new Error("Der Zielwert darf nicht unendlich viele Lösungen erzeugen.");

  return { targetValue, answers, solutionCount };
}

function samePolynomial(left: Polynomial, right?: Polynomial): boolean {
  return Boolean(right) && left.roots.join(",") === right?.roots.join(",");
}

function generateDifferentPolynomial(previous: Polynomial | undefined, random: RandomSource): Polynomial {
  let polynomial = generatePolynomial(random);
  while (samePolynomial(polynomial, previous)) {
    polynomial = generatePolynomial(random);
  }
  return polynomial;
}

function generateQuestion(
  type: ExerciseType,
  questionTemplate: QuestionTemplate,
  polynomial: Polynomial,
  functionName: string,
  argumentName: string,
  random: RandomSource
): FunctionQuestion | null {
  const derivativeOrder = derivativeOrderForType(type);
  const coefficients = derivativeOfOrder(polynomial.coefficients, derivativeOrder);
  const argumentValue = randomInteger(-4, 4, random);
  let targetValue = 0;
  let answers: number[];

  if (questionTemplate.answerMode === "direct") {
    targetValue = evaluatePolynomial(coefficients, argumentValue);
    answers = [targetValue];
  } else if (questionTemplate.answerMode === "target") {
    const target = selectInverseTarget(coefficients, random);
    targetValue = target.targetValue;
    answers = target.answers;
  } else {
    const solutions = solvePolynomialForTarget(coefficients, 0);
    if (solutions.kind === "infinite") return null;
    answers = solutions.values;
  }

  const context: TemplateContext = {
    functionName,
    argumentName,
    argumentValue: displayNumber(argumentValue),
    targetValue: displayNumber(targetValue)
  };

  return {
    type,
    answerMode: questionTemplate.answerMode,
    derivativeOrder,
    argumentValue,
    targetValue,
    prompt: questionTemplate.render(context),
    answers
  };
}

function questionTypeSchedule(polynomial: Polynomial, random: RandomSource): ExerciseType[] {
  const randomTypePool = polynomial.degree === 2
    ? EXERCISE_TYPES.filter((type) => type !== "second-direct")
    : EXERCISE_TYPES;
  const randomTypes = Array.from(
    { length: QUESTION_COUNT - DIRECT_TYPES.length - INVERSE_TYPES.length },
    () => randomItem(randomTypePool, random)
  );

  return shuffled([...DIRECT_TYPES, ...INVERSE_TYPES, ...randomTypes], random);
}

export function generateExercise(
  random: RandomSource = Math.random,
  previousPolynomial?: Polynomial
): Exercise {
  const polynomial = generateDifferentPolynomial(previousPolynomial, random);
  const functionName = randomItem(FUNCTION_NAMES, random);
  const argumentName = randomItem(ARGUMENT_NAMES, random);
  const questions: FunctionQuestion[] = [];
  const prompts = new Set<string>();

  for (const type of questionTypeSchedule(polynomial, random)) {
    let generated = false;

    for (let attempts = 0; attempts < MAX_GENERATION_ATTEMPTS && !generated; attempts += 1) {
      const questionTemplate = randomItem(QUESTION_TEMPLATES[type], random);
      const question = generateQuestion(
        type,
        questionTemplate,
        polynomial,
        functionName,
        argumentName,
        random
      );
      if (!question || prompts.has(question.prompt)) continue;

      prompts.add(question.prompt);
      questions.push(question);
      generated = true;
    }

    if (!generated) {
      throw new Error("Es konnten keine acht unterschiedlichen Fragen erzeugt werden.");
    }
  }

  return { polynomial, functionName, argumentName, questions };
}
