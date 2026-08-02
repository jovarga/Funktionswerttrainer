import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { generateExercise, selectInverseTarget, type SolutionCount } from "../src/exercise";
import { derivativeOfOrder, evaluatePolynomial } from "../src/polynomial";
import { EXERCISE_TYPES, QUESTION_TEMPLATES, type ExerciseType } from "../src/questionTemplates";

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
}

describe("question templates", () => {
  it("contains every reviewed formulation in its six groups", () => {
    expect(QUESTION_TEMPLATES["function-direct"]).toHaveLength(19);
    expect(QUESTION_TEMPLATES["function-inverse"]).toHaveLength(15);
    expect(QUESTION_TEMPLATES["first-direct"]).toHaveLength(35);
    expect(QUESTION_TEMPLATES["first-inverse"]).toHaveLength(23);
    expect(QUESTION_TEMPLATES["second-direct"]).toHaveLength(19);
    expect(QUESTION_TEMPLATES["second-inverse"]).toHaveLength(12);

    const context = {
      functionName: "f",
      argumentName: "t",
      argumentValue: "2",
      targetValue: "3"
    };
    const prompts = Object.values(QUESTION_TEMPLATES)
      .flat()
      .map((question) => question.render(context));

    expect(prompts).toHaveLength(123);
    expect(prompts.filter((prompt) => prompt.includes("Krümmung"))).toHaveLength(12);
    expect(prompts.some((prompt) => prompt.includes("Lösungsmenge"))).toBe(false);
    expect(prompts.some((prompt) => /Maximum- und Minimumstellen/.test(prompt))).toBe(false);
    expect(prompts.some((prompt) => prompt.includes("Krümmungsverhalten"))).toBe(false);
    expect(prompts.some((prompt) => /f'{0,2}\(/.test(prompt))).toBe(false);
    expect(prompts.some((prompt) => prompt.includes("t-Achse"))).toBe(false);
    expect(prompts.filter((prompt) => prompt.includes("x-Achse"))).toHaveLength(3);

    const documentedPrompts = readFileSync(new URL("../questions.md", import.meta.url), "utf8")
      .split(/\r?\n/)
      .filter((line) => /^\d+\. /.test(line))
      .map((line) => line.replace(/^\d+\. /, ""))
      .map((line) => line.replaceAll("`", ""))
      .map((line) => line
        .replaceAll("<F>", context.functionName)
        .replaceAll("<v>", context.argumentName)
        .replaceAll("<a>", context.argumentValue)
        .replaceAll("<y>", context.targetValue));

    expect(documentedPrompts).toEqual(prompts);
  });
});

describe("exercise generation", () => {
  it("generates eight distinct, mathematically valid questions", () => {
    const random = seededRandom(42);
    const typeCounts = Object.fromEntries(EXERCISE_TYPES.map((type) => [type, 0])) as Record<ExerciseType, number>;
    const functionNames = new Set<string>();
    const argumentNames = new Set<string>();

    for (let sample = 0; sample < 500; sample += 1) {
      const exercise = generateExercise(random);
      expect(exercise.questions).toHaveLength(8);
      expect(new Set(exercise.questions.map((question) => question.prompt)).size).toBe(8);
      EXERCISE_TYPES.forEach((type) => {
        expect(exercise.questions.some((question) => question.type === type)).toBe(true);
      });
      if (exercise.polynomial.degree === 2) {
        expect(exercise.questions.filter((question) => question.type === "second-direct"))
          .toHaveLength(1);
      }
      functionNames.add(exercise.functionName);
      argumentNames.add(exercise.argumentName);

      for (const question of exercise.questions) {
        typeCounts[question.type] += 1;
        const coefficients = derivativeOfOrder(
          exercise.polynomial.coefficients,
          question.derivativeOrder
        );

        expect(question.answers.every(Number.isFinite)).toBe(true);
        if (question.answerMode === "direct") {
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

    expect(functionNames).toEqual(new Set(["f", "g", "h", "N", "S", "P", "p"]));
    expect(argumentNames).toEqual(new Set(["x", "z", "t", "s"]));
    Object.values(typeCounts).forEach((count) => {
      expect(count).toBeGreaterThan(560);
      expect(count).toBeLessThan(780);
    });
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
