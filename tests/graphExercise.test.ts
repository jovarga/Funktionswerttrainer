import { describe, expect, it } from "vitest";
import { DEFAULT_EXERCISE_SETTINGS } from "../src/exercise";
import { generateFunctionGraph, generateGraphQuestions, nextGraphDerivativeOrder } from "../src/graphExercise";
import { createGraphMatchQuestion, graphMatchKinds } from "../src/graphMatching";
import { graphSymbol } from "../src/graphPlot";
import { derivativeOfOrder, evaluatePolynomial, solvePolynomialForTarget } from "../src/polynomial";
import { integrateInterval } from "../src/integralQuestions";
import { STATEMENT_TEMPLATES, type StatementChoice } from "../src/statementQuestions";

function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
}

const allTopics = { ...DEFAULT_EXERCISE_SETTINGS, includeChangeQuestions: true, includeIntegralQuestions: true };

describe("function graph trainer", () => {
  it("keeps all real roots and nonconstant derivative roots within the plotted window", () => {
    const random = seededRandom(57);
    for (let i = 0; i < 80; i += 1) {
      const graph = generateFunctionGraph(random, undefined, 0);
      for (let order = 0; order < graph.polynomial.degree; order += 1) {
        const solutions = solvePolynomialForTarget(derivativeOfOrder(graph.polynomial.coefficients, order), 0);
        expect(solutions.kind).toBe("finite");
        if (solutions.kind !== "finite") continue;
        for (const root of solutions.values) {
          expect(root).toBeGreaterThan(graph.xMin);
          expect(root).toBeLessThan(graph.xMax);
          const height = evaluatePolynomial(graph.polynomial.coefficients, root);
          expect(height).toBeGreaterThan(graph.yMin);
          expect(height).toBeLessThan(graph.yMax);
        }
      }
    }
  });

  it("uses readable ticks, requires every inverse solution, and offers only supported question types", () => {
    const random = seededRandom(154);
    const seen = new Set<string>();
    let noSolutions = 0;
    for (let i = 0; i < 90; i += 1) {
      const graph = generateFunctionGraph(random, undefined, 0);
      const questions = generateGraphQuestions(graph, { ...allTopics, answerInputMode: "multiple-choice" }, random);
      expect(questions).toHaveLength(8);
      expect(questions.filter(({ type }) => type === "statements")).toHaveLength(2);
      const at = (x: number) => evaluatePolynomial(graph.polynomial.coefficients, x);
      for (const question of questions) {
        seen.add(question.type);
        if (question.type === "graph-match") continue;
        if (question.presentation.kind === "statements") {
          const choices = question.presentation.choices as StatementChoice[];
          expect(choices).toHaveLength(5);
          expect(new Set(choices.map(({ id }) => id)).size).toBe(5);
          for (const { id, topic, position, interval } of choices) {
            expect(graph.xTicks).toContain(position);
            expect(interval.every((value) => graph.xTicks.includes(value))).toBe(true);
            const template = STATEMENT_TEMPLATES[topic].find((item) => item.id === id)!;
            expect(template.rightQuantity).not.toBe("instantaneous");
            if (template.leftQuantity) expect(interval.every((value) => graph.yTicks.includes(at(value)))).toBe(true);
            if (template.leftQuantity === "relative" || template.rightQuantity === "relative") expect(at(interval[0])).not.toBe(0);
          }
          continue;
        }

        expect(question.presentation.kind).toBe("multiple-choice");
        if (question.presentation.kind !== "multiple-choice") continue;
        if (question.answerLabels) {
          expect(question.presentation.choices).toEqual([-1, 0, 1]);
          const argument = question.position!;
          expect(graph.xTicks).toContain(argument);
          const order = question.type === "first-direct" ? 1 : question.type === "second-direct" ? 2 : 0;
          const value = question.type === "integral-direct"
            ? integrateInterval(graph.polynomial, ...question.interval!)
            : evaluatePolynomial(derivativeOfOrder(graph.polynomial.coefficients, order), argument);
          expect(question.answers).toEqual([Math.sign(value) || 0]);
        } else if (question.type.endsWith("-inverse")) {
          const order = question.type === "first-inverse" ? 1 : question.type === "second-inverse" ? 2 : 0;
          const solutions = solvePolynomialForTarget(derivativeOfOrder(graph.polynomial.coefficients, order), question.target!);
          expect(solutions.kind).toBe("finite");
          if (solutions.kind !== "finite") continue;
          expect(question.answers).toEqual(solutions.values.map(Math.round));
          expect(question.answers.every((value) => graph.xTicks.includes(value))).toBe(true);
          expect(question.presentation.choices.every((value) => graph.xTicks.includes(value))).toBe(true);
          if (!question.answers.length) noSolutions += 1;
          if (order === 0) expect(graph.yTicks).toContain(question.target);
        } else {
          const endpoints = question.interval ?? [question.position!];
          for (const x of endpoints) {
            expect(graph.xTicks).toContain(x);
            expect(graph.yTicks).toContain(at(x));
          }
          if (question.type === "relative-change-direct") expect(at(question.interval![0])).not.toBe(0);
        }
      }
    }
    expect(noSolutions).toBeGreaterThan(0);
    expect([...seen].sort()).toEqual([
      "absolute-change-direct", "antiderivative", "difference-direct", "first-direct", "first-inverse",
      "function-direct", "function-inverse", "graph-match", "integral-direct", "relative-change-direct",
      "second-direct", "second-inverse", "statements"
    ]);
  });

  it("preserves completed answers when formats change and keeps signs in multiple choice", () => {
    const random = seededRandom(987);
    const graph = generateFunctionGraph(random, undefined, 0);
    const textSettings = { ...DEFAULT_EXERCISE_SETTINGS, answerInputMode: "text" as const };
    const original = generateGraphQuestions(graph, textSettings, random);
    expect(original.filter(({ presentation }) => presentation.kind === "multiple-choice").length).toBeGreaterThanOrEqual(2);
    expect(original.some(({ presentation }) => presentation.kind === "text")).toBe(true);
    expect(original.filter(({ presentation }) => presentation.kind === "statements")).toHaveLength(2);
    const completed = original.slice(0, 5);
    const mixed = generateGraphQuestions(graph, { ...allTopics, answerInputMode: "mixed" }, random, completed);
    expect(mixed).toHaveLength(8);
    completed.forEach((question, index) => expect(mixed[index]).toBe(question));
    expect(mixed.filter(({ type }) => type === "statements")).toHaveLength(2);
    expect(generateFunctionGraph(() => 0, generateFunctionGraph(() => 0)).polynomial.coefficients)
      .not.toEqual(generateFunctionGraph(() => 0).polynomial.coefficients);
  });

  it("labels the given function and cycles through all four views", () => {
    const first = generateFunctionGraph(seededRandom(18));
    const second = generateFunctionGraph(seededRandom(19), first, nextGraphDerivativeOrder(first.derivativeOrder));
    const primitive = generateFunctionGraph(seededRandom(20), second, nextGraphDerivativeOrder(second.derivativeOrder));
    const base = generateFunctionGraph(seededRandom(21), primitive, nextGraphDerivativeOrder(primitive.derivativeOrder));
    expect([first.derivativeOrder, second.derivativeOrder, primitive.derivativeOrder, base.derivativeOrder]).toEqual([1, 2, -1, 0]);
    expect(([-1, 0, 1, 2] as const).map((order) => graphSymbol("f", order))).toEqual(["F", "f", "f′", "f″"]);
  });

  it("asks qualitative questions about related functions and grades conclusions from the plotted derivative", () => {
    const random = seededRandom(12);
    for (const order of [1, 2] as const) {
      for (let i = 0; i < 24; i += 1) {
        const graph = generateFunctionGraph(random, undefined, order);
        const settings = { ...allTopics, terminologyLevel: i % 2 ? 3 as const : 1 as const, answerInputMode: "multiple-choice" as const };
        const questions = generateGraphQuestions(graph, settings, random);
        expect(questions).toHaveLength(8);
        expect(questions.filter(({ type }) => type === "statements")).toHaveLength(2);
        const keys = questions.flatMap(({ relationKeys }) => relationKeys ?? []);
        const relationCount = order === 1 ? 14 : 15;
        expect(keys).toHaveLength(relationCount);
        expect(new Set(keys).size).toBe(relationCount);
        const at = (x: number) => evaluatePolynomial(graph.polynomial.coefficients, x);
        const bend = (x: number) => order === 1
          ? evaluatePolynomial(derivativeOfOrder(graph.polynomial.coefficients, 1), x)
          : at(x);
        const related = graph.functionName + (order === 1 ? "" : "′");
        for (const question of questions) {
          expect(question.presentation.kind).not.toBe("text");
          if (question.type === "graph-match") continue;
          if (question.presentation.kind === "statements") {
            expect(question.presentation.choices).toHaveLength(5);
            expect(question.presentation.choices.some(({ id }) => id.startsWith("second-derivative:"))).toBe(order === 1);
            for (const choice of question.presentation.choices) {
              const [kind, first, second] = choice.id.split(":");
              const x = Number(first);
              expect(graph.xTicks).toContain(x);
              if (kind === "height") {
                const y = Number(second);
                const sign = integrateInterval(graph.polynomial, x, y);
                const comparison = sign < 0 ? "<" : sign > 0 ? ">" : "=";
                expect(choice.correct).toBe(choice.text.includes(`${related}(${y}) ${comparison} ${related}(${x})`));
              }
              if (kind === "curvature") {
                const correctClaim = bend(x) < 0 ? "rechtsgekrümmt" : bend(x) > 0 ? "linksgekrümmt" : "gleich null";
                expect(choice.correct).toBe(choice.text.includes(correctClaim));
              }
              if (kind === "second-derivative") {
                const sign = bend(x) < 0 ? "<" : bend(x) > 0 ? ">" : "=";
                expect(choice.correct).toBe(choice.text.includes(`${graph.functionName}″(${x}) ${sign} 0`));
              }
            }
            continue;
          }
          const [kind, first, second] = question.relationKeys![0].split(":");
          const x = Number(first);
          if (kind === "direction") {
            expect(question.prompt).toContain(`Graph von ${related} bei`);
            expect(question.answers).toEqual([Math.sign(at(x)) + 1]);
          } else if (kind === "curvature") {
            expect(question.prompt).toContain(`Graph von ${graph.functionName} bei`);
            expect(question.answers).toEqual([Math.sign(bend(x)) + 1]);
          } else if (kind === "height") {
            expect(question.prompt).toContain("im Vergleich zu");
            expect(question.answers).toEqual([Math.sign(integrateInterval(graph.polynomial, x, Number(second))) + 1]);
          } else if (kind === "second-derivative") {
            expect(question.prompt).toBe(`Welches Vorzeichen hat ${graph.functionName}″(${x})?`);
            expect(question.answers).toEqual([Math.sign(bend(x)) + 1]);
          }
        }
        expect(questions.some(({ prompt }) => /Welches Vorzeichen hat [fgh]″/.test(prompt))).toBe(order === 1);
      }
    }
  });

  it("keeps a derivative plot and completed relation questions when the selected answer mode changes", () => {
    const random = seededRandom(54);
    const graph = generateFunctionGraph(random, undefined, 1);
    const original = generateGraphQuestions(graph, { ...allTopics, answerInputMode: "text" }, random);
    expect(original.filter(({ type }) => type === "statements")).toHaveLength(2);
    expect(original.every(({ presentation }) => presentation.kind !== "text")).toBe(true);
    const completed = original.slice(0, 3);
    const revised = generateGraphQuestions(graph, { ...allTopics, answerInputMode: "mixed" }, random, completed);
    expect(revised).toHaveLength(8);
    expect(revised.filter(({ type }) => type === "statements")).toHaveLength(2);
    completed.forEach((question, index) => expect(revised[index]).toBe(question));
  });

  it("uses a common scale and only mathematically valid answers in graph matches", () => {
    const random = seededRandom(431);
    const primitivePatterns = new Set<string>();
    const compareAt = [-2, -1, 0, 1, 2];
    const equalCurves = (left: readonly number[], right: readonly number[]) => compareAt.every((x) =>
      Math.abs(evaluatePolynomial(left, x) - evaluatePolynomial(right, x)) < 1e-8
    );
    for (const order of [-1, 0, 1, 2] as const) {
      const kinds = graphMatchKinds(order);
      for (let index = 0; index < 60; index += 1) {
        const given = generateFunctionGraph(random, undefined, order);
        const question = createGraphMatchQuestion(given, kinds[index % kinds.length], random);
        const presentation = question.presentation;
        if (presentation.kind !== "multiple-choice" || !presentation.graphs) throw new Error("Missing graph choices");
        const curves = presentation.graphs.map(({ polynomial }) => polynomial.coefficients);
        expect(curves).toHaveLength(4);
        expect(new Set(curves.map((curve) => curve.join(","))).size).toBe(4);
        expect(presentation.graphs.every(({ xMin, xMax, yMin, yMax }) =>
          xMin === given.xMin && xMax === given.xMax
          && yMin === presentation.graphs![0].yMin && yMax === presentation.graphs![0].yMax)).toBe(true);
        const { yMin, yMax } = presentation.graphs[0];
        const sampleHeights = curves.map((curve) => Array.from({ length: 41 }, (_, i) =>
          evaluatePolynomial(curve, given.xMin + (given.xMax - given.xMin) * i / 40)
        ));
        const heights = sampleHeights.flat();
        const lowest = Math.min(...heights);
        const highest = Math.max(...heights);
        expect(lowest).toBeGreaterThan(yMin);
        expect(highest).toBeLessThan(yMax);
        expect((highest - lowest) / (yMax - yMin)).toBeGreaterThan(0.88);
        for (const answer of question.answers) {
          const ownHeights = sampleHeights[answer];
          expect((Math.max(...ownHeights) - Math.min(...ownHeights)) / (yMax - yMin)).toBeGreaterThan(0.28);
        }

        const slopes = curves.map((curve) => derivativeOfOrder(curve, 1));
        if (presentation.singleChoice) {
          expect(question.prompt).toBe(`Welcher Graph zeigt ${graphSymbol(given.functionName, (order + 1) as 0 | 1 | 2)}(x)?`);
          expect(question.answers).toHaveLength(1);
          const derivative = derivativeOfOrder(given.polynomial.coefficients, 1);
          expect(question.answers).toEqual(curves.flatMap((curve, i) => equalCurves(curve, derivative) ? [i] : []));
        } else {
          const target = order === 0 ? given.functionName.toUpperCase() : graphSymbol(given.functionName, order === 1 ? 0 : 1);
          expect(question.prompt).toContain(`${target}(x)`);
          expect([1, 2]).toContain(question.answers.length);
          expect(question.answers).toEqual(slopes.flatMap((slope, i) => equalCurves(slope, given.polynomial.coefficients) ? [i] : []));
          const wrong = slopes.filter((_, i) => !question.answers.includes(i));
          const similarWrong = wrong.some((slope, i) => wrong.slice(i + 1).some((other) => equalCurves(slope, other)));
          primitivePatterns.add(`${question.answers.length}:${similarWrong}`);
        }
      }
    }
    expect(primitivePatterns).toEqual(new Set(["1:true", "1:false", "2:true", "2:false"]));
  });

  it("shuffles formats, respects the boundary views and preserves completed matches", () => {
    const random = seededRandom(95);
    for (const order of [-1, 0, 1, 2] as const) {
      const graph = generateFunctionGraph(random, undefined, order);
      const kinds = order === -1 ? ["derivative"] : order === 2 ? ["antiderivative"] : ["derivative", "antiderivative"];
      const original = generateGraphQuestions(graph, { ...allTopics, answerInputMode: "text" }, random);
      const sequences = new Set<string>();
      for (const mode of ["text", "mixed", "multiple-choice"] as const) {
        for (const answered of [0, 0, 0, 2, 5, 6, 7, 8]) {
          const completed = original.slice(0, answered);
          const updated = generateGraphQuestions(graph, { ...allTopics, answerInputMode: mode }, random, completed);
          expect(updated).toHaveLength(8);
          completed.forEach((question, index) => expect(updated[index]).toBe(question));
          expect(updated.filter(({ type }) => type !== "statements" && type !== "graph-match")).toHaveLength(6 - kinds.length);
          expect(updated.filter(({ type }) => type === "statements")).toHaveLength(2);
          expect(updated.filter(({ type }) => type === "graph-match").map(({ graphMatchKind }) => graphMatchKind).sort())
            .toEqual([...kinds].sort());
          if (order === -1) expect(updated.some(({ type }) => type === "antiderivative")).toBe(false);
          if (order === 2) expect(updated.some(({ prompt }) => prompt.includes("‴"))).toBe(false);
          if (answered === 0) sequences.add(updated.map(({ type, graphMatchKind }) =>
            graphMatchKind ?? (type === "statements" ? "statements" : "standalone")).join(","));
        }
      }
      expect(sequences.size).toBeGreaterThan(1);
    }
  });
});
