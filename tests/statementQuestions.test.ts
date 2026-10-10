import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  evaluateStatement,
  generateStatementPresentation,
  generateMixedStatementPresentation,
  STATEMENT_TEMPLATES,
  STATEMENT_TOPICS
} from "../src/statementQuestions";
import { createAnswerPresentations } from "../src/multipleChoice";
import { generateExercise } from "../src/exercise";
import { evaluatePolynomial } from "../src/polynomial";
import { renderToString } from "katex";

const ORIGINAL_TOPICS = ["monotonicity", "curvature", "height"] as const;

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
}

describe("statement mathematics", () => {
  it("allows an isolated zero derivative in a strictly increasing polynomial", () => {
    expect(evaluateStatement([1, 0, 0, 0], "monotonicity", 2, 0, [-1, 1])).toBe(true);
    expect(evaluateStatement([1, 0, 0, 0], "monotonicity", 4, 0, [-1, 1])).toBe(false);
    expect(evaluateStatement([1, 0, 0, 0], "monotonicity", 0, 0, [-1, 1])).toBe(false);
    expect(evaluateStatement([5], "monotonicity", 2, 0, [-1, 1])).toBe(false);
    expect(evaluateStatement([5], "monotonicity", 3, 0, [-1, 1])).toBe(false);
  });

  it("detects changes inside intervals even when endpoint signs agree", () => {
    expect(evaluateStatement([1, 0, -3, 0], "monotonicity", 2, 0, [-2, 2])).toBe(false);
    expect(evaluateStatement([1, 0, -3, 0], "monotonicity", 4, 0, [-2, 2])).toBe(true);
    expect(evaluateStatement([1, 0, -6, 0, 0], "curvature", 2, 0, [-2, 2])).toBe(false);
    expect(evaluateStatement([1, 0, -6, 0, 0], "curvature", 4, 0, [-2, 2])).toBe(true);
    expect(evaluateStatement([1, 0, -1], "height", 2, 0, [-2, 2])).toBe(false);
    expect(evaluateStatement([1, 0, -1], "height", 4, 0, [-2, 2])).toBe(true);
  });

  it("distinguishes touching zero from crossing it and excludes boundary changes", () => {
    expect(evaluateStatement([1, 0, 0], "height", 4, 0, [-1, 1])).toBe(false);
    expect(evaluateStatement([1, 0, 0], "height", 2, 0, [0, 1])).toBe(false);
    expect(evaluateStatement([1, 0, 0], "monotonicity", 4, 0, [0, 1])).toBe(false);
    expect(evaluateStatement([1, 0, 0, 0], "height", 4, 0, [-1, 1])).toBe(true);
    expect(evaluateStatement([1, 0, 0, 0], "curvature", 4, 0, [0, 1])).toBe(false);
    expect(evaluateStatement([1, -1, -1, 1], "height", 4, 0, [0, 2])).toBe(false);
    expect(evaluateStatement([1, -1, -1, 1], "height", 4, 0, [-2, 2])).toBe(true);
  });

  it("negates all change assertions and handles constant second derivatives", () => {
    for (const topic of ORIGINAL_TOPICS) {
      const positive = evaluateStatement([1, 0, 0], topic, 4, 0, [-2, 2]);
      expect(evaluateStatement([1, 0, 0], topic, 4, 0, [-2, 2], true)).toBe(!positive);
    }
    expect(evaluateStatement([1, 0, 0], "curvature", 2, 0, [-5, 5])).toBe(true);
    expect(evaluateStatement([1, 0, 0], "curvature", 3, 0, [-5, 5])).toBe(false);
    expect(evaluateStatement([0], "height", 2, 0, [-5, 5])).toBe(false);
  });
});

describe("statement generation and catalogue", () => {
  it("preserves every approved variant in its numbered catalogue", () => {
    const documented = readFileSync(new URL("../questions-statements.md", import.meta.url), "utf8")
      .split(/\r?\n/).filter((line) => /^[MKHA]\d+[a-z]\. /.test(line));
    const expected = Object.values(STATEMENT_TEMPLATES).flatMap((templates) => templates.flatMap((template) => (
      template.variants.map((variant, index) => `${template.id}${String.fromCharCode(97 + index)}. ${variant.text}`)
    )));
    expect(documented).toHaveLength(95);
    expect(documented.sort()).toEqual(expected.sort());
  });

  it("generates five independent statements with correct truth values for a quadratic", () => {
    const random = seededRandom(543);
    const context = { polynomial: { coefficients: [1, 0, 0] }, functionName: "g", argumentName: "t" };
    const seen = new Set<string>();
    for (let sample = 0; sample < 100; sample += 1) {
      for (const topic of ORIGINAL_TOPICS) {
        const presentation = generateStatementPresentation(context, topic, random);
        expect(presentation.choices).toHaveLength(5);
        presentation.choices.forEach((choice, index) => {
          seen.add(choice.text.replace(/\[-?\d+, -?\d+\]/g, "[a,b]").replace(/Stelle -?\d+/g, "Stelle [x]"));
          const [a, b] = choice.interval;
          expect(a).toBeLessThan(b);
          expect(a).toBeGreaterThanOrEqual(-5);
          expect(b).toBeLessThanOrEqual(5);
          let expected: boolean;
          if (topic === "monotonicity") expected = [choice.position > 0, choice.position < 0, a >= 0, b <= 0, a < 0 && b > 0][index];
          else if (topic === "curvature") expected = [true, false, true, false, false][index];
          else expected = [choice.position !== 0, false, a > 0 || b < 0, false, false][index];
          expect(choice.correct).toBe(choice.negated ? !expected : expected);
          expect(choice.text).not.toMatch(/\[x\]|\[a,b\]/);
        });
      }
    }
    expect(seen.size).toBe(28);
  });

  it("balances mixed rounds and preserves the quadratic second-derivative limit", () => {
    const random = seededRandom(987);
    for (let sample = 0; sample < 100; sample += 1) {
      const exercise = generateExercise(random);
      const formats = createAnswerPresentations(exercise.questions, "mixed", random, exercise);
      expect(formats.filter((format) => format.kind === "text")).toHaveLength(4);
      expect(formats.filter((format) => format.kind === "multiple-choice")).toHaveLength(2);
      expect(formats.filter((format) => format.kind === "statements")).toHaveLength(2);
      if (exercise.polynomial.degree === 2) {
        const count = formats.filter((format, index) => format.kind === "statements"
          ? format.choices.some((choice) => choice.topic === "curvature" || choice.id === "A3")
          : exercise.questions[index].derivativeOrder === 2).length;
        expect(count).toBeLessThanOrEqual(1);
      }
      const choices = createAnswerPresentations(exercise.questions, "multiple-choice", random, exercise);
      expect(choices.filter((format) => format.kind === "multiple-choice")).toHaveLength(4);
      expect(choices.filter((format) => format.kind === "statements")).toHaveLength(4);
      if (exercise.polynomial.degree === 2) expect(choices.filter((format, index) => (
        format.kind === "statements"
          ? format.choices.some((choice) => choice.topic === "curvature" || choice.id === "A3")
          : exercise.questions[index].derivativeOrder === 2
      )).length).toBeLessThanOrEqual(1);
    }
  });
  it("mixes five distinct statement types without naming the topic in the prompt", () => {
    const random = seededRandom(4_567);
    const context = { polynomial: { coefficients: [1, 0, -1, 0] }, functionName: "f", argumentName: "x" };
    for (let sample = 0; sample < 100; sample += 1) {
      const presentation = generateMixedStatementPresentation(context, random);
      expect(presentation.prompt).toBe("Kreuze die zutreffende(n) Aussage(n) an.");
      expect(presentation.choices).toHaveLength(5);
      expect(new Set(presentation.choices.map((choice) => choice.id)).size).toBe(5);
      expect(new Set(presentation.choices.map((choice) => choice.topic))).toEqual(new Set(STATEMENT_TOPICS));
      for (const choice of presentation.choices) {
        expect(choice.correct).toBe(evaluateStatement(
          context.polynomial.coefficients, choice.topic, Number(choice.id.slice(1)) - 1,
          choice.position, choice.interval, choice.negated, choice.assertion
        ));
      }
      const limited = generateMixedStatementPresentation(context, random, false);
      expect(new Set(limited.choices.map((choice) => choice.topic)))
        .toEqual(new Set(["height", "monotonicity", "rates"]));
      expect(limited.choices.some((choice) => choice.id === "A3")).toBe(false);
    }
  });

  it("gates rates by cumulative terminology levels and the change-question checkbox", () => {
    const random = seededRandom(1_234);
    const context = { polynomial: { coefficients: [1, 0, -1, 0] }, functionName: "g", argumentName: "t" };
    for (const terminologyLevel of [1, 2, 3] as const) {
      for (const includeChangeQuestions of [false, true]) {
        const seen = new Set<string>();
        for (let sample = 0; sample < 200; sample += 1) {
          const presentation = generateMixedStatementPresentation({ ...context, terminologyLevel, includeChangeQuestions }, random);
          expect(presentation.choices).toHaveLength(5);
          for (const choice of presentation.choices.filter((choice) => choice.topic === "rates")) {
            seen.add(choice.id);
            if (terminologyLevel === 1) expect(["A5", "A7", "A8", "A11", "A12", "A13"]).toContain(choice.id);
            if (!includeChangeQuestions) expect(["A1", "A2", "A3", "A4"]).toContain(choice.id);
            expect(choice.text).not.toMatch(/\[x\]|\[a,b\]/);
          }
        }
        expect(seen).toEqual(new Set(terminologyLevel === 1
          ? includeChangeQuestions ? ["A5", "A7", "A8", "A11", "A12", "A13"] : []
          : includeChangeQuestions ? STATEMENT_TEMPLATES.rates.map((template) => template.id) : ["A1", "A2", "A3", "A4"]));
      }
    }
  });

  it("evaluates instantaneous, average and compared rates without confusing average with monotonicity", () => {
    const square = [1, 0, 0];
    expect(evaluateStatement(square, "rates", 0, 0, [-1, 1], false, "zero")).toBe(true);
    expect(evaluateStatement(square, "rates", 0, -1, [-1, 1], false, "negative")).toBe(true);
    expect(evaluateStatement(square, "rates", 1, 0, [0, 1], false, "positive")).toBe(false);
    expect(evaluateStatement(square, "rates", 2, 0, [-1, 1], false, "increasing")).toBe(true);
    expect(evaluateStatement([2, 3], "rates", 2, 0, [-1, 1], false, "increasing")).toBe(false);
    expect(evaluateStatement(square, "rates", 3, 0, [-1, 1])).toBe(true);
    expect(evaluateStatement(square, "rates", 3, 0, [-1, 1], true)).toBe(false);
    expect(evaluateStatement(square, "rates", 4, 0, [-1, 1], false, "zero")).toBe(true);
    expect(evaluateStatement(square, "rates", 4, 0, [-1, 2], false, "positive")).toBe(true);
    expect(evaluateStatement(square, "monotonicity", 2, 0, [-1, 2])).toBe(false);
    expect(evaluateStatement(square, "rates", 5, 0, [0, 2], false, "greater")).toBe(true);
    expect(evaluateStatement(square, "rates", 5, 2, [0, 2], false, "less")).toBe(true);
    expect(evaluateStatement(square, "rates", 5, 1, [0, 2], false, "greater")).toBe(false);
    expect(evaluateStatement(square, "rates", 5, 1, [0, 2], false, "less")).toBe(false);
  });

  it("handles signed absolute and relative changes, including negative initial values and zero changes", () => {
    const negativeStart = [1, 0, -4];
    expect(evaluateStatement(negativeStart, "rates", 6, 0, [0, 1], false, "positive")).toBe(true);
    expect(evaluateStatement(negativeStart, "rates", 7, 0, [0, 1], false, "negative")).toBe(true);
    expect(evaluateStatement([1, 0, 0], "rates", 6, 0, [-1, 1], false, "zero")).toBe(true);
    expect(evaluateStatement([1, 0, 0], "rates", 7, 0, [-1, 1], false, "zero")).toBe(true);
    expect(evaluateStatement([1, 0, 0], "rates", 7, 0, [0, 1], false, "positive")).toBe(false);
  });

  it("generates and grades every change comparison with finite values and valid calculation paths", () => {
    const random = seededRandom(45_678);
    const context = { polynomial: { coefficients: [1, 0, -1] }, functionName: "h", argumentName: "z", includeChangeQuestions: true };
    const seen = new Set<string>();
    const operands: Record<string, [string, string?]> = {
      A5: ["average"], A6: ["average", "instantaneous"], A7: ["absolute"], A8: ["relative"],
      A9: ["absolute", "instantaneous"], A10: ["relative", "instantaneous"],
      A11: ["absolute", "average"], A12: ["relative", "average"], A13: ["absolute", "relative"]
    };
    for (let sample = 0; sample < 100; sample += 1) {
      for (const choice of generateStatementPresentation(context, "rates", random).choices) {
        const pair = operands[choice.id];
        if (!pair) continue;
        const [a, b] = choice.interval;
        const start = evaluatePolynomial(context.polynomial.coefficients, a);
        const absolute = evaluatePolynomial(context.polynomial.coefficients, b) - start;
        const values: Record<string, number> = { absolute, relative: absolute / start, average: absolute / (b - a), instantaneous: 2 * choice.position };
        const left = values[pair[0]];
        const right = pair[1] ? values[pair[1]] : 0;
        expect(Number.isFinite(left) && Number.isFinite(right)).toBe(true);
        const expected = choice.assertion === "positive" || choice.assertion === "greater" ? left > right
          : choice.assertion === "negative" || choice.assertion === "less" ? left < right : left === right;
        expect(choice.correct).toBe(expected);
        expect(() => renderToString(choice.calculationLatex, { throwOnError: true })).not.toThrow();
        expect(choice.text).not.toMatch(/\[x\]|\[a,b\]/);
        seen.add(choice.text.replace(/\[-?\d+, -?\d+\]/g, "[a,b]").replace(/Stelle -?\d+/g, "Stelle [x]"));
      }
    }
    expect(seen.size).toBe(49);
    const zeroContext = { ...context, polynomial: { coefficients: [0] } };
    for (let sample = 0; sample < 100; sample += 1) {
      const choices = generateMixedStatementPresentation(zeroContext, random).choices;
      expect(choices).toHaveLength(5);
      expect(choices.some((choice) => ["A8", "A10", "A12", "A13"].includes(choice.id))).toBe(false);
    }
  });
});
