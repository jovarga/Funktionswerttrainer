export const EXERCISE_TYPES = [
  "function-direct",
  "function-inverse",
  "first-direct",
  "first-inverse",
  "second-direct",
  "second-inverse"
] as const;

export type ExerciseType = (typeof EXERCISE_TYPES)[number];
export type AnswerMode = "direct" | "target" | "zero";

export type TemplateContext = {
  functionName: string;
  argumentName: string;
  argumentValue: string;
  targetValue: string;
};

export type QuestionTemplate = {
  answerMode: AnswerMode;
  render: (context: TemplateContext) => string;
};

const VERBS = ["Bestimmen", "Ermitteln", "Berechnen"] as const;

function template(answerMode: AnswerMode, render: QuestionTemplate["render"]): QuestionTemplate {
  return { answerMode, render };
}

function commands(
  answerMode: AnswerMode,
  render: (verb: (typeof VERBS)[number], context: TemplateContext) => string
): QuestionTemplate[] {
  return VERBS.map((verb) => template(answerMode, (context) => render(verb, context)));
}

function derivativeName(functionName: string, order: 1 | 2): string {
  return `${functionName}${"'".repeat(order)}`;
}

const functionDirect: QuestionTemplate[] = [
  template("direct", ({ argumentValue }) => `Welche Höhe hat die Funktion an der Stelle ${argumentValue}?`),
  ...commands("direct", (verb, { argumentValue }) => `${verb} Sie die Höhe der Funktion an der Stelle ${argumentValue}.`),
  template("direct", ({ argumentName, argumentValue }) => `Welche Höhe hat die Funktion bei ${argumentName} = ${argumentValue}?`),
  ...commands("direct", (verb, { argumentName, argumentValue }) => `${verb} Sie die Höhe der Funktion bei ${argumentName} = ${argumentValue}.`),
  template("direct", ({ argumentValue }) => `Welchen Funktionswert hat die Funktion an der Stelle ${argumentValue}?`),
  ...commands("direct", (verb, { argumentValue }) => `${verb} Sie den Funktionswert an der Stelle ${argumentValue}.`),
  template("direct", ({ argumentName, argumentValue }) => `Welchen Funktionswert hat die Funktion bei ${argumentName} = ${argumentValue}?`),
  ...commands("direct", (verb, { argumentName, argumentValue }) => `${verb} Sie den Funktionswert bei ${argumentName} = ${argumentValue}.`),
  ...commands("direct", (verb, { functionName, argumentName, argumentValue }) => `${verb} Sie den Wert von ${functionName} an der Stelle ${argumentName} = ${argumentValue}.`)
];

const functionInverse: QuestionTemplate[] = [
  template("target", ({ argumentName, targetValue }) => `Für welche Werte von ${argumentName} hat die Funktion die Höhe ${targetValue}?`),
  ...commands("target", (verb, { argumentName, targetValue }) => `${verb} Sie alle Werte von ${argumentName}, für die die Funktion die Höhe ${targetValue} hat.`),
  template("target", ({ argumentName, targetValue }) => `Für welche Werte von ${argumentName} hat die Funktion den Funktionswert ${targetValue}?`),
  ...commands("target", (verb, { argumentName, targetValue }) => `${verb} Sie alle Werte von ${argumentName}, für die die Funktion den Funktionswert ${targetValue} hat.`),
  template("zero", () => "Was sind die Nullstellen der Funktion?"),
  ...commands("zero", (verb, { functionName }) => `${verb} Sie die Nullstellen der Funktion ${functionName}.`),
  ...commands("zero", (verb, { functionName }) => `${verb} Sie die Stellen, an denen der Graph der Funktion ${functionName} die x-Achse schneidet.`)
];

function derivativeDirectTemplates(order: 1 | 2): QuestionTemplate[] {
  if (order === 2) {
    return [
      template("direct", ({ argumentValue }) => `Welchen Wert hat die zweite Ableitung an der Stelle ${argumentValue}?`),
      ...commands("direct", (verb, { argumentValue }) => `${verb} Sie den Wert der zweiten Ableitung an der Stelle ${argumentValue}.`),
      template("direct", ({ argumentName, argumentValue }) => `Welchen Wert hat die zweite Ableitung bei ${argumentName} = ${argumentValue}?`),
      ...commands("direct", (verb, { argumentName, argumentValue }) => `${verb} Sie den Wert der zweiten Ableitung bei ${argumentName} = ${argumentValue}.`),
      ...commands("direct", (verb, { functionName, argumentName, argumentValue }) => `${verb} Sie den Wert von ${derivativeName(functionName, 2)} an der Stelle ${argumentName} = ${argumentValue}.`),
      template("direct", ({ argumentValue }) => `Welche Krümmung hat die Funktion an der Stelle ${argumentValue}?`),
      ...commands("direct", (verb, { argumentValue }) => `${verb} Sie die Krümmung der Funktion an der Stelle ${argumentValue}.`),
      template("direct", ({ argumentName, argumentValue }) => `Welche Krümmung hat die Funktion bei ${argumentName} = ${argumentValue}?`),
      ...commands("direct", (verb, { argumentName, argumentValue }) => `${verb} Sie die Krümmung der Funktion bei ${argumentName} = ${argumentValue}.`)
    ];
  }

  return [
    template("direct", ({ argumentValue }) => `Welche Steigung hat die Funktion an der Stelle ${argumentValue}?`),
    ...commands("direct", (verb, { argumentValue }) => `${verb} Sie die Steigung der Funktion an der Stelle ${argumentValue}.`),
    template("direct", ({ argumentName, argumentValue }) => `Welche Steigung hat die Funktion bei ${argumentName} = ${argumentValue}?`),
    ...commands("direct", (verb, { argumentName, argumentValue }) => `${verb} Sie die Steigung der Funktion bei ${argumentName} = ${argumentValue}.`),
    template("direct", ({ argumentValue }) => `Welche momentane Änderungsrate hat die Funktion an der Stelle ${argumentValue}?`),
    ...commands("direct", (verb, { argumentValue }) => `${verb} Sie die momentane Änderungsrate der Funktion an der Stelle ${argumentValue}.`),
    template("direct", ({ argumentName, argumentValue }) => `Welche momentane Änderungsrate hat die Funktion bei ${argumentName} = ${argumentValue}?`),
    ...commands("direct", (verb, { argumentName, argumentValue }) => `${verb} Sie die momentane Änderungsrate der Funktion bei ${argumentName} = ${argumentValue}.`),
    template("direct", ({ argumentValue }) => `Welchen Differenzialquotienten hat die Funktion an der Stelle ${argumentValue}?`),
    ...commands("direct", (verb, { argumentValue }) => `${verb} Sie den Differenzialquotienten der Funktion an der Stelle ${argumentValue}.`),
    template("direct", ({ argumentName, argumentValue }) => `Welchen Differenzialquotienten hat die Funktion bei ${argumentName} = ${argumentValue}?`),
    ...commands("direct", (verb, { argumentName, argumentValue }) => `${verb} Sie den Differenzialquotienten der Funktion bei ${argumentName} = ${argumentValue}.`),
    template("direct", ({ argumentValue }) => `Welche Tangentensteigung hat die Funktion an der Stelle ${argumentValue}?`),
    ...commands("direct", (verb, { argumentValue }) => `${verb} Sie die Tangentensteigung an der Stelle ${argumentValue}.`),
    template("direct", ({ argumentName, argumentValue }) => `Welche Tangentensteigung hat die Funktion bei ${argumentName} = ${argumentValue}?`),
    ...commands("direct", (verb, { argumentName, argumentValue }) => `${verb} Sie die Tangentensteigung bei ${argumentName} = ${argumentValue}.`),
    ...commands("direct", (verb, { functionName, argumentName, argumentValue }) => `${verb} Sie den Wert von ${derivativeName(functionName, 1)} an der Stelle ${argumentName} = ${argumentValue}.`)
  ];
}

const firstInverse: QuestionTemplate[] = [
  template("target", ({ argumentName, targetValue }) => `Für welche Werte von ${argumentName} hat die Steigung den Wert ${targetValue}?`),
  ...commands("target", (verb, { argumentName, targetValue }) => `${verb} Sie alle Werte von ${argumentName}, für die die Steigung den Wert ${targetValue} hat.`),
  template("target", ({ argumentName, targetValue }) => `Für welche Werte von ${argumentName} hat die momentane Änderungsrate den Wert ${targetValue}?`),
  ...commands("target", (verb, { argumentName, targetValue }) => `${verb} Sie alle Werte von ${argumentName}, für die die momentane Änderungsrate den Wert ${targetValue} hat.`),
  template("target", ({ argumentName, targetValue }) => `Für welche Werte von ${argumentName} hat der Differenzialquotient den Wert ${targetValue}?`),
  ...commands("target", (verb, { argumentName, targetValue }) => `${verb} Sie alle Werte von ${argumentName}, für die der Differenzialquotient den Wert ${targetValue} hat.`),
  template("target", ({ argumentName, targetValue }) => `Für welche Werte von ${argumentName} hat die Funktion eine Tangentensteigung von ${targetValue}?`),
  ...commands("target", (verb, { argumentName, targetValue }) => `${verb} Sie alle Werte von ${argumentName}, für die die Tangentensteigung ${targetValue} beträgt.`),
  template("zero", () => "Was sind die Extremstellen der Funktion?"),
  ...commands("zero", (verb, { functionName }) => `${verb} Sie die lokalen Extremstellen der Funktion ${functionName}.`),
  ...commands("zero", (verb, { functionName }) => `${verb} Sie die Stellen, an denen der Graph von ${functionName} eine waagrechte Tangente hat.`)
];

const secondInverse: QuestionTemplate[] = [
  template("target", ({ argumentName, targetValue }) => `Für welche Werte von ${argumentName} hat die zweite Ableitung den Wert ${targetValue}?`),
  ...commands("target", (verb, { argumentName, targetValue }) => `${verb} Sie alle Werte von ${argumentName}, für die die zweite Ableitung den Wert ${targetValue} hat.`),
  template("target", ({ argumentName, targetValue }) => `Für welche Werte von ${argumentName} hat die Krümmung den Wert ${targetValue}?`),
  ...commands("target", (verb, { argumentName, targetValue }) => `${verb} Sie alle Werte von ${argumentName}, für die die Krümmung den Wert ${targetValue} hat.`),
  template("zero", () => "Was sind die Wendestellen der Funktion?"),
  ...commands("zero", (verb, { functionName }) => `${verb} Sie die Wendestellen der Funktion ${functionName}.`)
];

export const QUESTION_TEMPLATES: Record<ExerciseType, QuestionTemplate[]> = {
  "function-direct": functionDirect,
  "function-inverse": functionInverse,
  "first-direct": derivativeDirectTemplates(1),
  "first-inverse": firstInverse,
  "second-direct": derivativeDirectTemplates(2),
  "second-inverse": secondInverse
};

export function derivativeOrderForType(type: ExerciseType): 0 | 1 | 2 {
  if (type.startsWith("first")) return 1;
  if (type.startsWith("second")) return 2;
  return 0;
}
