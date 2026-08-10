import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  DEFAULT_EXERCISE_SETTINGS,
  generateExercise,
  regenerateRemainingQuestions,
  selectFunctionSymbols,
  selectInverseTarget,
  type SolutionCount
} from "../src/exercise";
import { derivativeOfOrder, evaluatePolynomial } from "../src/polynomial";
import { EXERCISE_TYPES, QUESTION_TEMPLATES, type ExerciseType } from "../src/questionTemplates";
import { formatCalculationPath } from "../src/resultFormatting";

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
}

function sequenceRandom(values: number[]): () => number {
  let index = 0;
  return () => values[index++] ?? 0;
}

const ALL_QUESTION_SETTINGS = {
  terminologyLevel: 3 as const,
  includeChangeQuestions: true
};

describe("question templates", () => {
  it("contains every generated formulation in its nine groups", () => {
    expect(QUESTION_TEMPLATES["function-direct"]).toHaveLength(36);
    expect(QUESTION_TEMPLATES["function-inverse"]).toHaveLength(19);
    expect(QUESTION_TEMPLATES["first-direct"]).toHaveLength(60);
    expect(QUESTION_TEMPLATES["first-inverse"]).toHaveLength(27);
    expect(QUESTION_TEMPLATES["second-direct"]).toHaveLength(36);
    expect(QUESTION_TEMPLATES["second-inverse"]).toHaveLength(16);
    expect(QUESTION_TEMPLATES["difference-direct"]).toHaveLength(48);
    expect(QUESTION_TEMPLATES["absolute-change-direct"]).toHaveLength(12);
    expect(QUESTION_TEMPLATES["relative-change-direct"]).toHaveLength(12);

    const context = {
      functionName: "f",
      argumentName: "t",
      argumentValue: "2",
      secondArgumentValue: "4",
      targetValue: "3"
    };
    const prompts = Object.values(QUESTION_TEMPLATES)
      .flat()
      .map((question) => question.render(context));

    expect(prompts).toHaveLength(266);
    expect(new Set(prompts).size).toBe(266);
    expect(prompts.filter((prompt) => prompt.includes("Krümmung"))).toHaveLength(16);
    expect(prompts.some((prompt) => prompt.includes("Lösungsmenge"))).toBe(false);
    expect(prompts.some((prompt) => /Maximum- und Minimumstellen/.test(prompt))).toBe(false);
    expect(prompts.some((prompt) => prompt.includes("Krümmungsverhalten"))).toBe(false);
    expect(prompts.some((prompt) => /f'{0,2}\(/.test(prompt))).toBe(false);
    expect(prompts.some((prompt) => prompt.includes("t-Achse"))).toBe(false);
    expect(prompts.filter((prompt) => prompt.includes("x-Achse"))).toHaveLength(3);
    expect(Object.values(QUESTION_TEMPLATES).flat()
      .filter((question) => question.terminologyLevel === 3)).toHaveLength(18);
    expect(Object.values(QUESTION_TEMPLATES).flat()
      .filter((question) => question.terminologyLevel === 3)
      .every((question) => question.answerMode === "zero")).toBe(true);

    const legacyPrompts = readFileSync(new URL("../questions-legacy.md", import.meta.url), "utf8")
      .split(/\r?\n/)
      .filter((line) => /^\d+\. /.test(line))
      .map((line) => line.replace(/^\d+\. /, ""));
    expect(legacyPrompts).toHaveLength(123);

    const activeCatalogue = readFileSync(new URL("../questions.md", import.meta.url), "utf8");
    expect(activeCatalogue).toContain("insgesamt **266 Formulierungen**");
    expect(activeCatalogue).toContain("questions-legacy.md");
  });
});

describe("exercise generation", () => {
  it("selects common symbol pairs on the common path", () => {
    const pairs = [
      selectFunctionSymbols(sequenceRandom([0.5, 0])),
      selectFunctionSymbols(sequenceRandom([0.5, 0.2])),
      selectFunctionSymbols(sequenceRandom([0.5, 0.4])),
      selectFunctionSymbols(sequenceRandom([0.5, 0.6])),
      selectFunctionSymbols(sequenceRandom([0.5, 0.8]))
    ];

    expect(pairs).toEqual([
      { functionName: "f", argumentName: "x" },
      { functionName: "g", argumentName: "x" },
      { functionName: "h", argumentName: "x" },
      { functionName: "f", argumentName: "t" },
      { functionName: "N", argumentName: "t" }
    ]);
  });

  it("selects function and argument independently on the random path", () => {
    expect(selectFunctionSymbols(sequenceRandom([0.75, 0.99, 0.99]))).toEqual({
      functionName: "G",
      argumentName: "s"
    });
  });

  it("generates eight distinct, mathematically valid questions", () => {
    const random = seededRandom(42);
    const typeCounts = Object.fromEntries(EXERCISE_TYPES.map((type) => [type, 0])) as Record<ExerciseType, number>;
    const functionNames = new Set<string>();
    const argumentNames = new Set<string>();
    let quadraticsWithoutSecondDerivative = 0;
    let quadraticsWithSecondDerivative = 0;

    for (let sample = 0; sample < 500; sample += 1) {
      const exercise = generateExercise(random, undefined, ALL_QUESTION_SETTINGS);
      expect(exercise.questions).toHaveLength(8);
      expect(new Set(exercise.questions.map((question) => question.prompt)).size).toBe(8);
      expect(new Set(exercise.questions.map((question) => formatCalculationPath(
        question,
        exercise.functionName,
        exercise.argumentName
      ))).size).toBe(8);
      if (exercise.polynomial.degree === 2) {
        const secondDerivativeCount = exercise.questions
          .filter((question) => question.derivativeOrder === 2)
          .length;
        expect(secondDerivativeCount).toBeLessThanOrEqual(1);
        if (secondDerivativeCount === 0) quadraticsWithoutSecondDerivative += 1;
        else quadraticsWithSecondDerivative += 1;
      } else {
        EXERCISE_TYPES.filter((type) => ![
          "difference-direct",
          "absolute-change-direct",
          "relative-change-direct"
        ].includes(type)).forEach((type) => {
          expect(exercise.questions.some((question) => question.type === type)).toBe(true);
        });
      }
      expect(exercise.questions.filter((question) => question.type.endsWith("-direct")).length)
        .toBeGreaterThanOrEqual(3);
      expect(exercise.questions.filter((question) => question.type.endsWith("-inverse")).length)
        .toBeGreaterThanOrEqual(3);
      expect(exercise.questions.filter((question) => [
        "difference-direct",
        "absolute-change-direct",
        "relative-change-direct"
      ].includes(question.type))).toHaveLength(2);
      expect(exercise.questions.filter((question) => question.answers.length === 0).length)
        .toBeLessThanOrEqual(2);
      functionNames.add(exercise.functionName);
      argumentNames.add(exercise.argumentName);

      for (const question of exercise.questions) {
        typeCounts[question.type] += 1;
        const coefficients = derivativeOfOrder(
          exercise.polynomial.coefficients,
          question.derivativeOrder
        );

        expect(question.answers.every(Number.isFinite)).toBe(true);
        if (
          question.answerMode === "difference"
          || question.answerMode === "absolute-change"
          || question.answerMode === "relative-change"
        ) {
          expect(question.secondArgumentValue).toBeDefined();
          const secondArgumentValue = question.secondArgumentValue as number;
          expect(question.argumentValue).toBeLessThan(secondArgumentValue);
          const firstValue = evaluatePolynomial(coefficients, question.argumentValue);
          const secondValue = evaluatePolynomial(coefficients, secondArgumentValue);
          if (question.answerMode === "difference") {
            expect(question.answers).toEqual([
              (secondValue - firstValue) / (secondArgumentValue - question.argumentValue)
            ]);
          } else if (question.answerMode === "absolute-change") {
            expect(question.answers).toEqual([secondValue - firstValue]);
          } else {
            expect(firstValue).not.toBe(0);
            expect(question.answers).toEqual([(secondValue - firstValue) / firstValue]);
          }
        } else if (question.answerMode === "direct") {
          expect(question.answers).toEqual([
            evaluatePolynomial(coefficients, question.argumentValue)
          ]);
        } else {
          expect(question.targetValue).toBeGreaterThanOrEqual(-10);
          expect(question.targetValue).toBeLessThanOrEqual(10);
          expect(Number.isInteger(question.targetValue)).toBe(true);
          if (question.answerMode === "zero") expect(question.targetValue).toBe(0);
          question.answers.forEach((answer) => {
            expect(Math.abs(evaluatePolynomial(coefficients, answer) - question.targetValue)).toBeLessThan(1e-6);
          });
        }
      }
    }

    expect(functionNames).toEqual(new Set(["f", "g", "h", "N", "S", "P", "p", "K", "E", "G"]));
    expect(argumentNames).toEqual(new Set(["x", "z", "t", "s"]));
    expect(quadraticsWithoutSecondDerivative).toBeGreaterThan(0);
    expect(quadraticsWithSecondDerivative).toBeGreaterThan(0);
    Object.values(typeCounts).forEach((count) => {
      expect(count).toBeGreaterThan(100);
      expect(count).toBeLessThan(1_000);
    });
  });

  it("uses Level 3 without change questions by default", () => {
    const random = seededRandom(7_777);
    for (let sample = 0; sample < 100; sample += 1) {
      const exercise = generateExercise(random);
      expect(exercise.questions.some((question) => [
        "difference-direct",
        "absolute-change-direct",
        "relative-change-direct"
      ].includes(question.type))).toBe(false);
      expect(exercise.questions.every((question) => (
        question.terminologyLevel <= DEFAULT_EXERCISE_SETTINGS.terminologyLevel
      ))).toBe(true);
    }
  });

  it("regenerates only unanswered questions when settings change", () => {
    const random = seededRandom(8_888);
    const exercise = generateExercise(random, undefined, ALL_QUESTION_SETTINGS);
    const completedQuestions = exercise.questions.slice(0, 3);
    const regenerated = regenerateRemainingQuestions(exercise, 3, {
      terminologyLevel: 1,
      includeChangeQuestions: false
    }, random);

    expect(regenerated.polynomial).toBe(exercise.polynomial);
    expect(regenerated.questions.slice(0, 3)).toEqual(completedQuestions);
    expect(regenerated.questions.slice(3).every((question) => question.terminologyLevel === 1))
      .toBe(true);
    expect(regenerated.questions.slice(3).some((question) => [
      "difference-direct",
      "absolute-change-direct",
      "relative-change-direct"
    ].includes(question.type))).toBe(false);
  });

  it("adds exactly two change questions when they are enabled mid-round", () => {
    const random = seededRandom(9_999);
    const exercise = generateExercise(random);
    const regenerated = regenerateRemainingQuestions(exercise, 3, ALL_QUESTION_SETTINGS, random);

    expect(regenerated.questions.slice(0, 3)).toEqual(exercise.questions.slice(0, 3));
    expect(regenerated.questions.filter((question) => [
      "difference-direct",
      "absolute-change-direct",
      "relative-change-direct"
    ].includes(question.type))).toHaveLength(2);
  });
});

describe("inverse target selection", () => {
  it("uses the 20/40/40 distribution when all solution counts are available", () => {
    const random = seededRandom(1_234);
    const counts: Record<SolutionCount, number> = { none: 0, one: 0, multiple: 0 };

    for (let sample = 0; sample < 3_000; sample += 1) {
      const target = selectInverseTarget([1, 0, 0], random);
      counts[target.solutionCount] += 1;
      expect(target.answers.length === 0 ? "none" : target.answers.length === 1 ? "one" : "multiple")
        .toBe(target.solutionCount);
      expect(Number.isInteger(target.targetValue)).toBe(true);
    }

    expect(counts.none).toBeGreaterThan(500);
    expect(counts.none).toBeLessThan(700);
    expect(counts.one).toBeGreaterThan(1_050);
    expect(counts.one).toBeLessThan(1_350);
    expect(counts.multiple).toBeGreaterThan(1_050);
    expect(counts.multiple).toBeLessThan(1_350);
  });

  it("excludes categories that are available only at non-integer targets", () => {
    const random = seededRandom(4_321);
    const counts: Record<SolutionCount, number> = { none: 0, one: 0, multiple: 0 };

    for (let sample = 0; sample < 1_500; sample += 1) {
      const target = selectInverseTarget([1, -1, 0], random);
      counts[target.solutionCount] += 1;
      expect(Number.isInteger(target.targetValue)).toBe(true);
    }

    expect(counts.one).toBe(0);
    expect(counts.none).toBeGreaterThan(400);
    expect(counts.none).toBeLessThan(600);
    expect(counts.multiple).toBeGreaterThan(900);
    expect(counts.multiple).toBeLessThan(1_100);
  });

  it("rescales unavailable categories for linear and constant polynomials", () => {
    const random = seededRandom(9_876);

    for (let sample = 0; sample < 100; sample += 1) {
      expect(selectInverseTarget([2, 1], random).solutionCount).toBe("one");
      const constantTarget = selectInverseTarget([3], random);
      expect(constantTarget.solutionCount).toBe("none");
      expect(constantTarget.targetValue).not.toBe(3);
    }
  });
});
