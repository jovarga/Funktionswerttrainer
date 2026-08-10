import { formatNumber } from "./answers";
import type { FunctionQuestion } from "./exercise";

export function formatCalculationPath(
  question: FunctionQuestion,
  functionName: string,
  argumentName: string
): string {
  const derivativeSuffix = question.derivativeOrder === 1
    ? "′"
    : question.derivativeOrder === 2
      ? "″"
      : "";
  const functionSymbol = `${functionName}${derivativeSuffix}`;

  if (question.answerMode === "difference" && question.secondArgumentValue !== undefined) {
    const firstPosition = formatNumber(question.argumentValue);
    const secondPosition = formatNumber(question.secondArgumentValue);
    return `(${functionSymbol}(${secondPosition}) - ${functionSymbol}(${firstPosition})) / (${secondPosition} - (${firstPosition}))`;
  }

  if (
    (question.answerMode === "absolute-change" || question.answerMode === "relative-change")
    && question.secondArgumentValue !== undefined
  ) {
    const firstPosition = formatNumber(question.argumentValue);
    const secondPosition = formatNumber(question.secondArgumentValue);
    const difference = `${functionSymbol}(${secondPosition}) - ${functionSymbol}(${firstPosition})`;
    return question.answerMode === "absolute-change"
      ? difference
      : `(${difference}) / ${functionSymbol}(${firstPosition})`;
  }

  return question.answerMode === "direct"
    ? `${functionSymbol}(${formatNumber(question.argumentValue)})`
    : `${formatNumber(question.targetValue)} = ${functionSymbol}(${argumentName})`;
}

export function formatCalculationPathLatex(
  question: FunctionQuestion,
  functionName: string,
  argumentName: string
): string {
  const derivativeSuffix = question.derivativeOrder === 1
    ? "^{\\prime}"
    : question.derivativeOrder === 2
      ? "^{\\prime\\prime}"
      : "";
  const functionSymbol = `${functionName}${derivativeSuffix}`;
  const at = (value: number | string) => `${functionSymbol}\\left(${value}\\right)`;

  if (question.answerMode === "difference" && question.secondArgumentValue !== undefined) {
    const firstPosition = formatNumber(question.argumentValue);
    const secondPosition = formatNumber(question.secondArgumentValue);
    return `\\frac{${at(secondPosition)}-${at(firstPosition)}}{${secondPosition}-(${firstPosition})}`;
  }

  if (
    (question.answerMode === "absolute-change" || question.answerMode === "relative-change")
    && question.secondArgumentValue !== undefined
  ) {
    const firstPosition = formatNumber(question.argumentValue);
    const secondPosition = formatNumber(question.secondArgumentValue);
    const difference = `${at(secondPosition)}-${at(firstPosition)}`;
    return question.answerMode === "absolute-change"
      ? difference
      : `\\frac{${difference}}{${at(firstPosition)}}`;
  }

  return question.answerMode === "direct"
    ? at(formatNumber(question.argumentValue))
    : `${formatNumber(question.targetValue)}=${at(argumentName)}`;
}
