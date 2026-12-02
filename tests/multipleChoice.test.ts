import { describe, expect, it } from "vitest";
import { ANSWER_TOLERANCE, answerSetsMatch } from "../src/answers";
import { createAnswerPresentations, generateNumberChoices } from "../src/multipleChoice";
import { generateExercise } from "../src/exercise";
import { INTEGRAL_TYPES } from "../src/questionTemplates";

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
}

describe("numeric multiple choice", () => {
  it("keeps the formula in a text field and reserves numeric presentations for other integral questions", () => {
    const random = seededRandom(319);
    const exercise = generateExercise(random, undefined, {
      terminologyLevel: 1, includeChangeQuestions: true, includeIntegralQuestions: true
    });
    const integralQuestions = exercise.questions.filter(({ type }) => INTEGRAL_TYPES.includes(type));
    for (const [mode, statementCount] of [["multiple-choice", 4], ["mixed", 2], ["text", 0]] as const) {
      const presentations = createAnswerPresentations(exercise.questions, mode, random, exercise);
      expect(presentations.filter(({ kind }) => kind === "statements")).toHaveLength(statementCount);
      exercise.questions.forEach((question, index) => {
        if (integralQuestions.includes(question)) expect(presentations[index].kind).not.toBe("statements");
        if (question.type === "antiderivative") expect(presentations[index].kind).toBe("text");
      });
    }
    const latePresentations = createAnswerPresentations(integralQuestions, "multiple-choice", random, exercise);
    expect(latePresentations.filter(({ kind }) => kind === "multiple-choice")).toHaveLength(3);
    expect(latePresentations.filter(({ kind }) => kind === "text")).toHaveLength(1);
  });

  it("includes every solution and excludes tolerance-accepted distractors", { timeout: 30_000 }, () => {
    const random = seededRandom(5_432);
    for (let sample = 0; sample < 200; sample += 1) {
      const exercise = generateExercise(random);
      for (const question of exercise.questions) {
        const choices = generateNumberChoices(question.answers, random);
        expect(choices).toHaveLength(6);
        expect(new Set(choices).size).toBe(6);
        expect(choices.every(Number.isFinite)).toBe(true);
        const correct = choices.filter((choice) => question.answers.some((answer) => (
          Math.abs(choice - answer) <= ANSWER_TOLERANCE
        )));
        expect(answerSetsMatch(question.answers, correct)).toBe(true);
        expect(answerSetsMatch(question.answers, choices)).toBe(false);
        if (question.answers.length === 0) expect(answerSetsMatch(question.answers, [])).toBe(true);
      }
    }
  });

  it("retains distinct choices when close solutions would round to the same number", () => {
    const answers = [1.001, 1.004];
    const choices = generateNumberChoices(answers, seededRandom(123));
    expect(choices).toContain(1.001);
    expect(choices).toContain(1.004);
    expect(new Set(choices).size).toBe(6);
  });

  it("produces six choices even for a repeating random source", () => {
    expect(new Set(generateNumberChoices([-2, 1], () => 0)).size).toBe(6);
    expect(new Set(generateNumberChoices([], () => 0)).size).toBe(6);
  });

  it("assigns only the requested format and splits eight-question mixed rounds evenly", () => {
    const questions = Array.from({ length: 8 }, () => ({ answers: [3] }));
    const random = seededRandom(789);
    expect(createAnswerPresentations(questions, "text", random).every((format) => format.kind === "text")).toBe(true);
    expect(createAnswerPresentations(questions, "multiple-choice", random)
      .every((format) => format.kind === "multiple-choice")).toBe(true);
    const sequences = new Set<string>();
    for (let sample = 0; sample < 100; sample += 1) {
      const formats = createAnswerPresentations(questions, "mixed", random);
      expect(formats.filter((format) => format.kind === "multiple-choice")).toHaveLength(4);
      expect(formats.filter((format) => format.kind === "text")).toHaveLength(4);
      sequences.add(formats.map((format) => format.kind).join(","));
    }
    expect(sequences.size).toBeGreaterThan(20);
  });
});
