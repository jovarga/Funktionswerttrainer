import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { generateEconomicsFunctions } from "../src/economics";
import { generateEconomicsQuestions } from "../src/economicsExercise";
import {
  ECONOMICS_QUESTION_TEMPLATES,
  ECONOMICS_TOPICS,
  renderEconomicsPrompt
} from "../src/economicsQuestionTemplates";
import { differentiatePolynomial, evaluatePolynomial } from "../src/polynomial";

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
}

describe("economics catalogue", () => {
  it("keeps the reviewed 59 formulations synchronized with their numbered file", () => {
    const documented = readFileSync(new URL("../questions-economics.md", import.meta.url), "utf8")
      .split(/\r?\n/)
      .filter((line) => /^\d+[ab]\. /.test(line))
      .map((line) => line.replaceAll("`", ""));
    const templates = ECONOMICS_QUESTION_TEMPLATES.flatMap((template) => (
      template.formulations.map((text, index) => `${template.id}${String.fromCharCode(97 + index)}. ${text}`)
    ));
    expect(documented).toHaveLength(59);
    expect(documented.sort()).toEqual(templates.sort());
  });

  it("uses grammatical quantity names and abbreviated numerical units", () => {
    expect(renderEconomicsPrompt("Welcher Preis ermöglicht den Verkauf von [x] ME?", 3))
      .toBe("Welcher Preis ermöglicht den Verkauf von 3 ME?");
    expect(renderEconomicsPrompt("Wie viele <ME> werden bei [x] GE / ME verkauft?", 4))
      .toBe("Wie viele Mengeneinheiten werden bei 4 GE / ME verkauft?");
    expect(renderEconomicsPrompt("Berechnen Sie den Erlös bei [x] verkauften <ME>.", 3))
      .toBe("Berechnen Sie den Erlös bei 3 verkauften Mengeneinheiten.");
  });
});

describe("economics question selection and answers", () => {
  it("filters roots outside the displayed domain and considers its upper endpoint for minima", () => {
    const functions = {
      costCoefficients: [1, 0, 200],
      priceCoefficients: [-10, 100],
      revenueCoefficients: [-10, 100, 0],
      profitCoefficients: [-11, 100, -200],
      saturationQuantity: 10,
      domainUpperBound: 11,
      domainFactor: 1.1,
      fixedCosts: 200,
      maximumPrice: 100,
      breakEvenQuantities: [(100 - Math.sqrt(1_200)) / 22, (100 + Math.sqrt(1_200)) / 22] as [number, number]
    };
    const random = seededRandom(9_876);
    const checkedTypes = new Set<number>();
    for (let sample = 0; sample < 100; sample += 1) {
      for (const question of generateEconomicsQuestions(functions, random)) {
        if (question.typeId === 8) {
          checkedTypes.add(8);
          expect(question.answers).toHaveLength(1);
          expect(question.answers[0]).toBeLessThanOrEqual(11);
        } else if (question.typeId === 11) {
          checkedTypes.add(11);
          expect(question.answers).toEqual([11]);
        } else if (question.typeId === 12) {
          checkedTypes.add(12);
          expect(question.answers).toEqual([321 / 11]);
        }
      }
    }
    expect(checkedTypes).toEqual(new Set([8, 11, 12]));
  });

  it("selects eleven distinct types, covers each topic, and solves the selected operations", () => {
    const random = seededRandom(14_321);
    const seen = new Set<number>();
    const formulations = new Set<string>();
    for (let sample = 0; sample < 300; sample += 1) {
      const functions = generateEconomicsFunctions(random);
      const questions = generateEconomicsQuestions(functions, random);
      expect(questions).toHaveLength(11);
      expect(new Set(questions.map((question) => question.typeId)).size).toBe(11);
      expect(new Set(questions.map((question) => question.calculationLatex)).size).toBe(11);
      expect(questions.filter((question) => question.answers.length === 0).length).toBeLessThanOrEqual(2);
      ECONOMICS_TOPICS.forEach((topic) => {
        expect(questions.filter((question) => question.topic === topic))
          .toHaveLength(topic === "cournot" ? 1 : 2);
      });
      const K = (x: number) => evaluatePolynomial(functions.costCoefficients, x);
      const p = (x: number) => evaluatePolynomial(functions.priceCoefficients, x);
      const E = (x: number) => x * p(x);
      const G = (x: number) => E(x) - K(x);
      const Kprime = (x: number) => evaluatePolynomial(differentiatePolynomial(functions.costCoefficients), x);
      const Eprime = (x: number) => evaluatePolynomial(differentiatePolynomial(functions.revenueCoefficients), x);
      const Gprime = (x: number) => evaluatePolynomial(differentiatePolynomial(functions.profitCoefficients), x);
      const profiles: Record<number, (x: number) => number> = {
        1: K, 2: K, 3: (x) => K(x) - K(0), 4: (x) => K(x) - K(0),
        5: Kprime, 6: Kprime, 7: (x) => K(x) / x, 8: (x) => K(x) / x,
        9: (x) => (K(x) - K(0)) / x, 10: (x) => (K(x) - K(0)) / x,
        15: p, 16: p, 19: E, 20: Eprime, 21: Eprime, 22: G, 23: G, 24: Gprime, 25: Gprime
      };
      for (const question of questions) {
        expect(question.argumentValue).toBeGreaterThanOrEqual(2);
        expect(question.prompt).not.toMatch(/\b1 verkauft|durchschnittlich|am größten|Preis je|Verkaufspreis je/);
        seen.add(question.typeId);
        formulations.add(question.formulationId);
        expect(question.answers.every(Number.isFinite)).toBe(true);
        expect(question.calculationLatex).not.toMatch(/operatorname|\\inf|\\max|\\leq/);
        if ([7, 8, 9, 10, 11, 12, 13, 14].includes(question.typeId)) {
          expect(question.calculationLatex).toContain("\\overline{K}");
        }
        expect(question.prompt).not.toMatch(/\[x\]|<ME>/);
        const profile = profiles[question.typeId];
        if (profile) {
          if ([2, 4, 6, 8, 10, 16, 21, 23, 25].includes(question.typeId)) {
            question.answers.forEach((answer) => {
              expect(Math.abs(profile(answer) - question.targetValue)).toBeLessThan(1e-6);
              expect(answer).toBeGreaterThanOrEqual(0);
              expect(answer).toBeLessThanOrEqual(functions.domainUpperBound + 1e-8);
            });
          } else {
            expect(question.answers[0]).toBeCloseTo(profile(question.argumentValue), 8);
          }
        } else if (question.typeId === 17) expect(question.answers).toEqual([p(0)]);
        else if (question.typeId === 18) expect(question.answers).toEqual([functions.saturationQuantity]);
        else if (question.typeId === 28) expect(question.answers).toEqual([functions.breakEvenQuantities[1]]);
        else if (question.typeId === 30) {
          expect(question.answers).toEqual([functions.breakEvenQuantities[0]]);
          expect(question.calculationLatex).toContain("erste Nullstelle");
        }
        else if (question.typeId === 29) {
          expect(question.answerKind).toBe("coordinate");
          expect(question.coordinateLabels).toEqual(["x_C", "y_C"]);
          expect(question.answers[1]).toBeCloseTo(p(question.answers[0]), 8);
          expect(Math.abs(Gprime(question.answers[0]))).toBeLessThan(1e-6);
        } else if ([26, 27].includes(question.typeId)) {
          const derivative = question.typeId === 26 ? Gprime : Eprime;
          question.answers.forEach((answer) => expect(Math.abs(derivative(answer))).toBeLessThan(1e-6));
        } else if (question.typeId === 11) {
          question.answers.forEach((answer) => {
            if (answer !== functions.domainUpperBound) {
              expect(Math.abs(answer * Kprime(answer) - K(answer))).toBeLessThan(1e-6);
            }
          });
          if (functions.costCoefficients.length === 2) expect(question.answers).toEqual([functions.domainUpperBound]);
        } else if (question.typeId === 12 && functions.costCoefficients.length === 2) {
          expect(question.answers).toEqual([K(functions.domainUpperBound) / functions.domainUpperBound]);
        } else if (question.typeId === 13) {
          if (functions.costCoefficients.length === 3) expect(question.answers).toEqual([]);
          question.answers.forEach((answer) => {
            if (answer !== functions.domainUpperBound) {
              expect(Math.abs(answer * Kprime(answer) - K(answer) + K(0))).toBeLessThan(1e-6);
            }
          });
        } else if (question.typeId === 14 && functions.costCoefficients.length < 4) {
          expect(question.answers).toEqual([functions.costCoefficients.at(-2)]);
        }
      }
    }
    expect(seen.size).toBe(30);
    expect(formulations.size).toBe(59);
  });
});
