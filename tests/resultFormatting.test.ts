import { describe, expect, it } from "vitest";
import { formatCalculationPath, formatCalculationPathLatex } from "../src/resultFormatting";
import type { FunctionQuestion } from "../src/exercise";

function question(
  answerMode: FunctionQuestion["answerMode"],
  derivativeOrder: FunctionQuestion["derivativeOrder"],
  targetValue = answerMode === "zero" ? 0 : 4
): FunctionQuestion {
  return {
    type: "function-direct",
    answerMode,
    terminologyLevel: 1,
    derivativeOrder,
    argumentValue: -3,
    secondArgumentValue: ["difference", "absolute-change", "relative-change"].includes(answerMode)
      ? 2
      : undefined,
    targetValue,
    prompt: "",
    answers: []
  };
}

describe("result formatting", () => {
  it("formats direct calculation paths with the argument value", () => {
    expect(formatCalculationPath(question("direct", 1), "g", "x")).toBe("g′(-3)");
  });

  it("formats inverse calculation paths with the target and argument symbol", () => {
    expect(formatCalculationPath(question("target", 2), "N", "t")).toBe("4 = N″(t)");
    expect(formatCalculationPath(question("zero", 0), "f", "x")).toBe("0 = f(x)");
  });

  it("gives zero formulations and inverse target zero the same path", () => {
    expect(formatCalculationPath(question("target", 1, 0), "f", "x"))
      .toBe(formatCalculationPath(question("zero", 1), "f", "x"));
  });

  it("formats difference quotients with both argument values", () => {
    expect(formatCalculationPath(question("difference", 0), "f", "x"))
      .toBe("(f(2) - f(-3)) / (2 - (-3))");
  });

  it("formats absolute and relative change paths", () => {
    expect(formatCalculationPath(question("absolute-change", 0), "f", "x"))
      .toBe("f(2) - f(-3)");
    expect(formatCalculationPath(question("relative-change", 0), "f", "x"))
      .toBe("(f(2) - f(-3)) / f(-3)");
  });

  it("typesets derivative primes as superscripts", () => {
    expect(formatCalculationPathLatex(question("direct", 2), "f", "x"))
      .toBe("f^{\\prime\\prime}\\left(-3\\right)");
  });
});
