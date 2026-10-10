import { randomInteger, type RandomSource } from "./polynomial";
import type { DisplayQuestion } from "./questionUi";

export type AdvancedQuestion = DisplayQuestion & {
  calculationLatex: string;
};

export type ThermalExpansionExercise = {
  firstTemperature: number;
  finalTemperature: number;
  formulaLatex: string;
  questions: AdvancedQuestion[];
};

export function generateThermalExpansionExercise(
  random: RandomSource = Math.random,
  previous?: ThermalExpansionExercise
): ThermalExpansionExercise {
  for (let attempt = 0; attempt < 1_000; attempt += 1) {
    const firstTemperature = randomInteger(20, 40, random);
    const finalTemperature = randomInteger(firstTemperature + 1, 999, random);
    if (previous?.firstTemperature === firstTemperature && previous.finalTemperature === finalTemperature) continue;

    const firstLength = 12e-6 * (firstTemperature + 273);
    const finalLength = 12e-6 * (finalTemperature + 273);
    const relativeChange = (finalLength - firstLength) / firstLength;
    return {
      firstTemperature,
      finalTemperature,
      formulaLatex: "L(T)=12\\cdot10^{-6}\\cdot(T+273)",
      questions: [
        {
          partLabel: "Teil a",
          prompt: `Berechne die Länge der Stange bei ${firstTemperature} °C.`,
          answers: [firstLength],
          decimalPlaces: 6,
          answerTolerance: firstLength * 0.01,
          calculationLatex: `L(${firstTemperature})`
        },
        {
          partLabel: "Teil b",
          prompt: `Wie groß ist die relative Längenänderung, wenn die Stange von ${firstTemperature} °C auf ${finalTemperature} °C aufgeheizt wird?`,
          answers: [relativeChange],
          decimalPlaces: 8,
          answerTolerance: Math.min(0.005, relativeChange * 0.02),
          calculationLatex: `\\frac{L(${finalTemperature})-L(${firstTemperature})}{L(${firstTemperature})}`
        }
      ]
    };
  }
  throw new Error("Es konnte keine neue Aufgabe zur Längenänderung erzeugt werden.");
}
