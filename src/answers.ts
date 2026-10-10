export const ANSWER_TOLERANCE = 0.2;
const NUMBER_PATTERN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;

export function parseAnswerNumber(input: string): number | null {
  const value = input.trim();
  if (!value || !NUMBER_PATTERN.test(value)) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatNumber(value: number): string {
  if (Math.abs(value) < 0.0005) return "0";
  if (Math.abs(value - Math.round(value)) < 0.0005) return String(Math.round(value));
  return value.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

export function formatAnswerSet(values: readonly number[]): string {
  return values.length ? values.map(formatNumber).join("; ") : "Keine Lösung";
}

export function uniqueSorted(values: readonly number[]): number[] {
  return [...values]
    .sort((left, right) => left - right)
    .filter((value, index, sortedValues) => index === 0 || Math.abs(value - sortedValues[index - 1]) > 1e-9);
}

export function answerSetsMatch(
  expected: readonly number[],
  submitted: readonly number[],
  tolerance = ANSWER_TOLERANCE
): boolean {
  const expectedValues = uniqueSorted(expected);
  const submittedValues = uniqueSorted(submitted);
  return expectedValues.length === submittedValues.length
    && expectedValues.every(
      (value, index) => Math.abs(value - submittedValues[index]) <= tolerance
    );
}
