import { describe, expect, it } from "vitest";
import { generateThermalExpansionExercise } from "../src/advancedExercises";
import { formatQuestionAnswer, questionAnswersMatch } from "../src/questionUi";

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
}

describe("thermal expansion exercise", () => {
  it("uses integer temperatures within the requested ranges and computes both answers", () => {
    const random = seededRandom(9_456);
    const temperatures = new Set<number>();
    for (let sample = 0; sample < 500; sample += 1) {
      const exercise = generateThermalExpansionExercise(random);
      const { firstTemperature, finalTemperature, questions } = exercise;
      temperatures.add(firstTemperature);
      expect(firstTemperature).toBeGreaterThanOrEqual(20);
      expect(firstTemperature).toBeLessThanOrEqual(40);
      expect(finalTemperature).toBeGreaterThan(firstTemperature);
      expect(finalTemperature).toBeLessThan(1_000);
      expect(Number.isInteger(firstTemperature) && Number.isInteger(finalTemperature)).toBe(true);
      expect(questions).toHaveLength(2);
      expect(questions[0].answers[0]).toBeCloseTo(12e-6 * (firstTemperature + 273), 12);
      expect(questions[1].answers[0]).toBeCloseTo((finalTemperature - firstTemperature) / (firstTemperature + 273), 12);
      expect(questions[1].prompt).toContain(`${firstTemperature} °C auf ${finalTemperature} °C`);
      questions.forEach((question) => {
        expect(questionAnswersMatch(question, question.answers)).toBe(true);
        expect(questionAnswersMatch(question, [0])).toBe(false);
      });
    }
    expect(temperatures.size).toBe(21);
  });

  it("preserves small results and calculates the original 20 to 100 degree example", () => {
    const draws = [0, 79.5 / 979];
    const exercise = generateThermalExpansionExercise(() => draws.shift() as number);
    expect(exercise.firstTemperature).toBe(20);
    expect(exercise.finalTemperature).toBe(100);
    expect(formatQuestionAnswer(exercise.questions[0])).toBe("0.003516");
    expect(formatQuestionAnswer(exercise.questions[1])).toBe("0.27303754");
    expect(questionAnswersMatch(exercise.questions[1], [27.303754])).toBe(false);
  });

  it("includes boundary temperatures and generates a different pair when skipping", () => {
    expect(generateThermalExpansionExercise(() => 0).finalTemperature).toBe(21);
    const largest = generateThermalExpansionExercise(() => 0.999999);
    expect(largest.firstTemperature).toBe(40);
    expect(largest.finalTemperature).toBe(999);
    const random = seededRandom(123);
    const previous = generateThermalExpansionExercise(random);
    const next = generateThermalExpansionExercise(random, previous);
    expect([next.firstTemperature, next.finalTemperature])
      .not.toEqual([previous.firstTemperature, previous.finalTemperature]);
  });
});
