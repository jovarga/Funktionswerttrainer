import { describe, expect, it } from "vitest";
import { formatQuestionAnswer, questionAnswersMatch } from "../src/questionUi";

describe("coordinate answers", () => {
  const question = { prompt: "", answers: [2, 10], answerKind: "coordinate" as const };

  it("checks quantity and price in order with the existing tolerance", () => {
    expect(questionAnswersMatch(question, [2.1, 9.9])).toBe(true);
    expect(questionAnswersMatch(question, [10, 2])).toBe(false);
    expect(questionAnswersMatch(question, [2])).toBe(false);
  });

  it("shows a coordinate pair and preserves unordered comparison for ordinary answers", () => {
    expect(formatQuestionAnswer(question)).toBe("(2, 10)");
    expect(questionAnswersMatch({ prompt: "", answers: [2, 10] }, [10, 2])).toBe(true);
  });
});
