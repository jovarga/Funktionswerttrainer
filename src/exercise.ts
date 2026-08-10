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
  type TemplateContext,
  type TerminologyLevel
} from "./questionTemplates";
import { formatCalculationPath } from "./resultFormatting";

export type FunctionQuestion = {
  type: ExerciseType;
  answerMode: AnswerMode;
  terminologyLevel: TerminologyLevel;
  derivativeOrder: 0 | 1 | 2;
  argumentValue: number;
  secondArgumentValue?: number;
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

export type ExerciseSettings = {
  terminologyLevel: TerminologyLevel;
  includeChangeQuestions: boolean;
};

export const DEFAULT_EXERCISE_SETTINGS: ExerciseSettings = {
  terminologyLevel: 3,
  includeChangeQuestions: false
};

const FUNCTION_NAMES = ["f", "g", "h", "N", "S", "P", "p", "K", "E", "G"] as const;
const ARGUMENT_NAMES = ["x", "z", "t", "s"] as const;
const COMMON_SYMBOL_PAIRS = [
  ["f", "x"],
  ["g", "x"],
  ["h", "x"],
  ["f", "t"],
  ["N", "t"]
] as const;
const QUESTION_COUNT = 8;
const MAX_GENERATION_ATTEMPTS = 10_000;
const MAX_NO_SOLUTION_QUESTIONS = 2;
const TARGET_MIN = -10;
const TARGET_MAX = 10;

export type SolutionCount = "none" | "one" | "multiple";

export type InverseTarget = {
  targetValue: number;
  answers: number[];
  solutionCount: SolutionCount;
};

export type FunctionSymbols = {
  functionName: string;
  argumentName: string;
};

const SOLUTION_COUNT_WEIGHTS: Record<SolutionCount, number> = {
  none: 0.2,
  one: 0.4,
  multiple: 0.4
};

const CORE_DIRECT_TYPES: ExerciseType[] = [
  "function-direct",
  "first-direct",
  "second-direct"
];

const DIRECT_TYPES: ExerciseType[] = [
  ...CORE_DIRECT_TYPES,
  "difference-direct",
  "absolute-change-direct",
  "relative-change-direct"
];

const INVERSE_TYPES: ExerciseType[] = [
  "function-inverse",
  "first-inverse",
  "second-inverse"
];

const CHANGE_TYPES: ExerciseType[] = [
  "difference-direct",
  "absolute-change-direct",
  "relative-change-direct"
];

type ExerciseDirection = "direct" | "inverse";

export function selectFunctionSymbols(
  random: RandomSource = Math.random
): FunctionSymbols {
  if (random() < 0.75) {
    const [functionName, argumentName] = randomItem(COMMON_SYMBOL_PAIRS, random);
    return { functionName, argumentName };
  }

  return {
    functionName: randomItem(FUNCTION_NAMES, random),
    argumentName: randomItem(ARGUMENT_NAMES, random)
  };
}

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
  random: RandomSource,
  allowNoSolution = true
): SolutionCount | null {
  const available = (Object.keys(SOLUTION_COUNT_WEIGHTS) as SolutionCount[])
    .filter((count) => candidates[count].length > 0)
    .filter((count) => allowNoSolution || count !== "none");
  if (!available.length) return null;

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
  const target = selectConstrainedInverseTarget(coefficients, random, true);
  if (!target) throw new Error("Es ist kein zulässiger Zielwert verfügbar.");
  return target;
}

function selectConstrainedInverseTarget(
  coefficients: readonly number[],
  random: RandomSource,
  allowNoSolution: boolean
): InverseTarget | null {
  const candidates = classifyTargetCandidates(coefficients);
  const solutionCount = chooseSolutionCount(candidates, random, allowNoSolution);
  if (!solutionCount) return null;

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
  random: RandomSource,
  allowNoSolution: boolean
): FunctionQuestion | null {
  const derivativeOrder = derivativeOrderForType(type);
  const coefficients = derivativeOfOrder(polynomial.coefficients, derivativeOrder);
  const argumentValue = randomInteger(-4, 4, random);
  let secondArgumentValue: number | undefined;
  let targetValue = 0;
  let answers: number[];

  if (
    questionTemplate.answerMode === "difference"
    || questionTemplate.answerMode === "absolute-change"
    || questionTemplate.answerMode === "relative-change"
  ) {
    secondArgumentValue = randomItem(
      Array.from({ length: 9 }, (_, index) => index - 4)
        .filter((value) => value !== argumentValue),
      random
    );
    const firstPosition = Math.min(argumentValue, secondArgumentValue);
    const secondPosition = Math.max(argumentValue, secondArgumentValue);
    const firstValue = evaluatePolynomial(coefficients, firstPosition);
    const secondValue = evaluatePolynomial(coefficients, secondPosition);
    if (questionTemplate.answerMode === "relative-change" && firstValue === 0) return null;

    secondArgumentValue = secondPosition;
    if (questionTemplate.answerMode === "difference") {
      targetValue = (secondValue - firstValue) / (secondPosition - firstPosition);
    } else if (questionTemplate.answerMode === "absolute-change") {
      targetValue = secondValue - firstValue;
    } else {
      targetValue = (secondValue - firstValue) / firstValue;
    }
    answers = [targetValue];
    return {
      type,
      answerMode: questionTemplate.answerMode,
      terminologyLevel: questionTemplate.terminologyLevel,
      derivativeOrder,
      argumentValue: firstPosition,
      secondArgumentValue,
      targetValue,
      prompt: questionTemplate.render({
        functionName,
        argumentName,
        argumentValue: displayNumber(firstPosition),
        secondArgumentValue: displayNumber(secondArgumentValue),
        targetValue: displayNumber(targetValue)
      }),
      answers
    };
  } else if (questionTemplate.answerMode === "direct") {
    targetValue = evaluatePolynomial(coefficients, argumentValue);
    answers = [targetValue];
  } else if (questionTemplate.answerMode === "target") {
    const target = selectConstrainedInverseTarget(coefficients, random, allowNoSolution);
    if (!target) return null;
    targetValue = target.targetValue;
    answers = target.answers;
  } else {
    const solutions = solvePolynomialForTarget(coefficients, 0);
    if (solutions.kind === "infinite") return null;
    answers = solutions.values;
    if (!allowNoSolution && answers.length === 0) return null;
  }

  const context: TemplateContext = {
    functionName,
    argumentName,
    argumentValue: displayNumber(argumentValue),
    secondArgumentValue: "",
    targetValue: displayNumber(targetValue)
  };

  return {
    type,
    answerMode: questionTemplate.answerMode,
    terminologyLevel: questionTemplate.terminologyLevel,
    derivativeOrder,
    argumentValue,
    secondArgumentValue,
    targetValue,
    prompt: questionTemplate.render(context),
    answers
  };
}

function typeCannotHaveSolution(type: ExerciseType, polynomial: Polynomial): boolean {
  if (!INVERSE_TYPES.includes(type)) return false;

  const coefficients = derivativeOfOrder(polynomial.coefficients, derivativeOrderForType(type));
  const candidates = classifyTargetCandidates(coefficients);
  return candidates.one.length === 0 && candidates.multiple.length === 0;
}

function enabledExerciseTypes(settings: ExerciseSettings): ExerciseType[] {
  return settings.includeChangeQuestions
    ? [...EXERCISE_TYPES]
    : EXERCISE_TYPES.filter((type) => !CHANGE_TYPES.includes(type));
}

function quadraticQuestionTypeSchedule(
  random: RandomSource,
  settings: ExerciseSettings
): ExerciseType[] {
  const changeTypes = settings.includeChangeQuestions
    ? Array.from({ length: 2 }, () => randomItem(CHANGE_TYPES, random))
    : [];
  const extraDirections = Array.from(
    {
      length: settings.includeChangeQuestions
        ? 0
        : QUESTION_COUNT - CORE_DIRECT_TYPES.length - INVERSE_TYPES.length
    },
    () => randomItem<ExerciseDirection>(["direct", "inverse"], random)
  );
  const directions = shuffled<ExerciseDirection>([
    "direct",
    "direct",
    "direct",
    "inverse",
    "inverse",
    "inverse",
    ...extraDirections
  ], random);
  let hasSecondDerivativeQuestion = false;

  const coreTypes = directions.map((direction) => {
    const typePool = direction === "direct" ? CORE_DIRECT_TYPES : INVERSE_TYPES;
    const eligibleTypes = hasSecondDerivativeQuestion
      ? typePool.filter((type) => derivativeOrderForType(type) !== 2)
      : typePool;
    const type = randomItem(eligibleTypes, random);
    if (derivativeOrderForType(type) === 2) hasSecondDerivativeQuestion = true;
    return type;
  });
  return shuffled([...coreTypes, ...changeTypes], random);
}

function questionTypeSchedule(
  polynomial: Polynomial,
  random: RandomSource,
  settings: ExerciseSettings
): ExerciseType[] {
  if (polynomial.degree === 2) return quadraticQuestionTypeSchedule(random, settings);

  const schedule: ExerciseType[] = [...CORE_DIRECT_TYPES, ...INVERSE_TYPES];
  if (settings.includeChangeQuestions) {
    schedule.push(
      randomItem(CHANGE_TYPES, random),
      randomItem(CHANGE_TYPES, random)
    );
    return shuffled(schedule, random);
  }

  const enabledTypes = enabledExerciseTypes(settings);
  while (schedule.length < QUESTION_COUNT) {
    const unavoidableNoSolutions = schedule
      .filter((type) => typeCannotHaveSolution(type, polynomial))
      .length;
    const randomTypePool = unavoidableNoSolutions >= MAX_NO_SOLUTION_QUESTIONS
      ? enabledTypes.filter((type) => !typeCannotHaveSolution(type, polynomial))
      : enabledTypes;
    schedule.push(randomItem(randomTypePool, random));
  }

  return shuffled(schedule, random);
}

function generateQuestionSet(
  polynomial: Polynomial,
  functionName: string,
  argumentName: string,
  settings: ExerciseSettings,
  random: RandomSource
): FunctionQuestion[] {
  const questions: FunctionQuestion[] = [];
  const prompts = new Set<string>();
  const calculationPaths = new Set<string>();
  const schedule = questionTypeSchedule(polynomial, random, settings);
  let noSolutionCount = 0;

  for (let scheduleIndex = 0; scheduleIndex < schedule.length; scheduleIndex += 1) {
    const type = schedule[scheduleIndex];
    let generated = false;
    const remainingUnavoidableNoSolutions = schedule
      .slice(scheduleIndex)
      .filter((scheduledType) => typeCannotHaveSolution(scheduledType, polynomial))
      .length;
    const allowNoSolution = typeCannotHaveSolution(type, polynomial)
      || noSolutionCount < MAX_NO_SOLUTION_QUESTIONS - remainingUnavoidableNoSolutions;

    for (let attempts = 0; attempts < MAX_GENERATION_ATTEMPTS && !generated; attempts += 1) {
      const eligibleTemplates = QUESTION_TEMPLATES[type]
        .filter((questionTemplate) => questionTemplate.terminologyLevel <= settings.terminologyLevel);
      const questionTemplate = randomItem(eligibleTemplates, random);
      const question = generateQuestion(
        type,
        questionTemplate,
        polynomial,
        functionName,
        argumentName,
        random,
        allowNoSolution
      );
      if (!question || prompts.has(question.prompt)) continue;

      const calculationPath = formatCalculationPath(question, functionName, argumentName);
      if (calculationPaths.has(calculationPath)) continue;

      prompts.add(question.prompt);
      calculationPaths.add(calculationPath);
      questions.push(question);
      if (question.answers.length === 0) noSolutionCount += 1;
      generated = true;
    }

    if (!generated) {
      throw new Error("Es konnten keine acht unterschiedlichen Fragen erzeugt werden.");
    }
  }

  return questions;
}

export function generateExercise(
  random: RandomSource = Math.random,
  previousPolynomial?: Polynomial,
  settings: ExerciseSettings = DEFAULT_EXERCISE_SETTINGS
): Exercise {
  const polynomial = generateDifferentPolynomial(previousPolynomial, random);
  const { functionName, argumentName } = selectFunctionSymbols(random);
  const questions = generateQuestionSet(
    polynomial,
    functionName,
    argumentName,
    settings,
    random
  );
  return { polynomial, functionName, argumentName, questions };
}

export function regenerateRemainingQuestions(
  exercise: Exercise,
  completedQuestionCount: number,
  settings: ExerciseSettings,
  random: RandomSource = Math.random
): Exercise {
  const questions = exercise.questions.slice(0, completedQuestionCount);
  const prompts = new Set(questions.map((question) => question.prompt));
  const calculationPaths = new Set(questions.map((question) => formatCalculationPath(
    question,
    exercise.functionName,
    exercise.argumentName
  )));
  let noSolutionCount = questions.filter((question) => question.answers.length === 0).length;
  let secondDerivativeCount = questions.filter((question) => question.derivativeOrder === 2).length;
  let changeQuestionCount = questions.filter((question) => CHANGE_TYPES.includes(question.type)).length;
  const targetChangeQuestionCount = settings.includeChangeQuestions
    ? Math.min(2, changeQuestionCount + QUESTION_COUNT - questions.length)
    : changeQuestionCount;

  for (let attempts = 0; questions.length < QUESTION_COUNT && attempts < MAX_GENERATION_ATTEMPTS; attempts += 1) {
    const candidates = generateQuestionSet(
      exercise.polynomial,
      exercise.functionName,
      exercise.argumentName,
      settings,
      random
    );

    for (const question of candidates) {
      const calculationPath = formatCalculationPath(
        question,
        exercise.functionName,
        exercise.argumentName
      );
      if (prompts.has(question.prompt) || calculationPaths.has(calculationPath)) continue;
      const isChangeQuestion = CHANGE_TYPES.includes(question.type);
      if (!settings.includeChangeQuestions && isChangeQuestion) continue;
      if (isChangeQuestion && changeQuestionCount >= targetChangeQuestionCount) continue;
      const remainingSlots = QUESTION_COUNT - questions.length;
      const remainingChangeQuestions = targetChangeQuestionCount - changeQuestionCount;
      if (!isChangeQuestion && remainingSlots <= remainingChangeQuestions) continue;
      if (question.answers.length === 0 && noSolutionCount >= MAX_NO_SOLUTION_QUESTIONS) continue;
      if (
        exercise.polynomial.degree === 2
        && question.derivativeOrder === 2
        && secondDerivativeCount >= 1
      ) continue;

      questions.push(question);
      prompts.add(question.prompt);
      calculationPaths.add(calculationPath);
      if (question.answers.length === 0) noSolutionCount += 1;
      if (question.derivativeOrder === 2) secondDerivativeCount += 1;
      if (isChangeQuestion) changeQuestionCount += 1;
      if (questions.length === QUESTION_COUNT) break;
    }
  }

  if (questions.length < QUESTION_COUNT) {
    throw new Error("Die verbleibenden Fragen konnten nicht neu erzeugt werden.");
  }

  return { ...exercise, questions };
}
