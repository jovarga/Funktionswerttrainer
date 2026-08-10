import { describe, expect, it } from "vitest";
import { answerSetsMatch, formatAnswerSet, parseAnswerNumber } from "../src/answers";

describe("answer parsing and comparison", () => {
  it("accepts integers and decimal points only", () => {
    expect(parseAnswerNumber("-3")).toBe(-3);
    expect(parseAnswerNumber(".25")).toBe(0.25);
    expect(parseAnswerNumber("2.5")).toBe(2.5);
    expect(parseAnswerNumber("2,5")).toBeNull();
    expect(parseAnswerNumber("1/2")).toBeNull();
    expect(parseAnswerNumber("")).toBeNull();
  });

  it("compares unordered sets with tolerance 0.2", () => {
    expect(answerSetsMatch([-2, 1.5], [1.68, -2.19])).toBe(true);
    expect(answerSetsMatch([-2, 1.5], [1.71, -2])).toBe(false);
    expect(answerSetsMatch([], [])).toBe(true);
    expect(answerSetsMatch([], [0])).toBe(false);
  });

  it("treats duplicate submitted values as one set element", () => {
    expect(answerSetsMatch([1, 2], [2, 1, 1])).toBe(true);
  });

  it("formats correct answers rounded to two decimal places", () => {
    expect(formatAnswerSet([Math.sqrt(2), 2])).toBe("1.41; 2");
  });
});
