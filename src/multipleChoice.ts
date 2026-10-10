import { ANSWER_TOLERANCE, uniqueSorted } from "./answers";
import { randomInteger, randomItem, shuffled, type RandomSource } from "./polynomial";
import {
  generateMixedStatementPresentation,
  type StatementContext,
  type StatementPresentation
} from "./statementQuestions";

export type AnswerInputMode = "text" | "multiple-choice" | "mixed";

export type AnswerPresentation =
  | { kind: "text" }
  | { kind: "multiple-choice"; choices: number[] }
  | StatementPresentation;

const CHOICE_COUNT = 6;

export function generateNumberChoices(
  answers: readonly number[],
  random: RandomSource = Math.random
): number[] {
  const correct = uniqueSorted(answers);
  if (!correct.every(Number.isFinite) || correct.length > CHOICE_COUNT) {
    throw new Error("Die Antworten passen nicht in sechs numerische Auswahlmöglichkeiten.");
  }

  let choices: number[] = [];
  for (let precision = 2; precision <= 12; precision += 1) {
    choices = correct.map((value) => Number(value.toFixed(precision)));
    if (new Set(choices).size === correct.length) break;
  }

  function addDistractor(value: number): void {
    if (!Number.isFinite(value) || choices.includes(value)) return;
    if (correct.some((answer) => Math.abs(answer - value) <= ANSWER_TOLERANCE)) return;
    if (choices.some((choice) => Math.abs(choice - value) <= ANSWER_TOLERANCE)) return;
    choices.push(value);
  }

  for (let attempt = 0; choices.length < CHOICE_COUNT && attempt < 100; attempt += 1) {
    const anchor = correct.length ? randomItem(correct, random) : 0;
    const candidate = Number((anchor + randomInteger(-10, 10, random)).toFixed(2));
    addDistractor(candidate);
  }

  // Ensure six choices even when an injected random source repeatedly draws the same number.
  const anchor = Math.ceil(correct.at(-1) ?? 0);
  for (let offset = 1; choices.length < CHOICE_COUNT; offset += 1) {
    addDistractor(anchor + offset);
  }
  return shuffled(choices, random);
}

export function createAnswerPresentations(
  questions: readonly { answers: readonly number[]; derivativeOrder?: number }[],
  mode: AnswerInputMode,
  random: RandomSource = Math.random,
  statementContext?: StatementContext
): AnswerPresentation[] {
  const multipleChoiceCount = mode === "multiple-choice"
    ? questions.length
    : mode === "mixed"
      ? Math.floor(questions.length / 2) + (questions.length % 2 && random() < 0.5 ? 1 : 0)
      : 0;
  const formats = shuffled(
    questions.map((_, index) => index < multipleChoiceCount),
    random
  );
  const statementCount = statementContext ? Math.floor(multipleChoiceCount / 2) : 0;
  const statementIndices = new Set(shuffled(
    formats.flatMap((multipleChoice, index) => multipleChoice ? [index] : []), random
  ).slice(0, statementCount));
  let secondDerivativeCount = questions.filter((question, index) => (
    !statementIndices.has(index) && question.derivativeOrder === 2
  )).length;
  let emptyCount = questions.filter((question, index) => (
    !statementIndices.has(index) && question.answers.length === 0
  )).length;
  return questions.map((question, index): AnswerPresentation => {
    if (!formats[index]) return { kind: "text" };
    if (!statementIndices.has(index) || !statementContext) {
      return { kind: "multiple-choice", choices: generateNumberChoices(question.answers, random) };
    }
    const quadratic = statementContext.polynomial.coefficients.length === 3;
    for (let attempt = 0; attempt < 1_000; attempt += 1) {
      const presentation = generateMixedStatementPresentation(statementContext, random, !quadratic || secondDerivativeCount < 1);
      const empty = presentation.choices.every((choice) => !choice.correct);
      if (empty && emptyCount >= 2) continue;
      if (empty) emptyCount += 1;
      if (presentation.choices.some((choice) => choice.topic === "curvature" || choice.id === "A3")) secondDerivativeCount += 1;
      return presentation;
    }
    throw new Error("Es konnten keine geeigneten Aussagen erzeugt werden.");
  });
}
