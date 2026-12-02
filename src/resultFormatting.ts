import { formatNumber } from "./answers";
import type { FunctionQuestion } from "./exercise";

function formatIntegralPath(
  question: FunctionQuestion,
  functionName: string,
  argumentName: string,
  latex: boolean
): string | undefined {
  const { answerMode, argumentValue, secondArgumentValue, missingEndpoint, targetValue, areaIntegrals } = question;
  if (answerMode === "antiderivative") {
    const point = `F(${formatNumber(argumentValue)})=${formatNumber(targetValue)}`;
    return latex
      ? `F^{\\prime}(${argumentName})=${functionName}(${argumentName}),\\quad ${point}`
      : `F′(${argumentName})=${functionName}(${argumentName}), ${point}`;
  }
  if (answerMode !== "integral" && answerMode !== "area" && answerMode !== "integral-endpoint") return;
  const functionValue = `${functionName}(${argumentName})`;
  const integralBetween = (lower: string, upper: string) => latex
    ? `\\int_{${lower}}^{${upper}} ${functionValue}\\,d${argumentName}`
    : `∫[${lower}; ${upper}] ${functionValue} d${argumentName}`;

  if (areaIntegrals) {
    return areaIntegrals.map(({ lower, upper, value }) => {
      const integral = integralBetween(formatNumber(lower), formatNumber(upper));
      if (value >= 0) return integral;
      return latex ? `\\left|${integral}\\right|` : `|${integral}|`;
    }).join(" + ");
  }

  const lower = missingEndpoint === "lower" ? "a" : formatNumber(argumentValue);
  const upper = missingEndpoint === "upper" ? "b"
    : missingEndpoint === "lower" ? formatNumber(argumentValue)
      : formatNumber(secondArgumentValue!);
  const integral = integralBetween(lower, upper);
  if (answerMode !== "integral-endpoint") return integral;
  return latex
    ? `${integral}=${formatNumber(targetValue)},\\quad ${lower}<${upper}`
    : `${integral} = ${formatNumber(targetValue)}, ${lower} < ${upper}`;
}

export function formatCalculationPath(
  question: FunctionQuestion,
  functionName: string,
  argumentName: string
): string {
  const integralPath = formatIntegralPath(question, functionName, argumentName, false);
  if (integralPath) return integralPath;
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
  const integralPath = formatIntegralPath(question, functionName, argumentName, true);
  if (integralPath) return integralPath;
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
