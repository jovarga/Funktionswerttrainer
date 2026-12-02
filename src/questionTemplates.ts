export const EXERCISE_TYPES = [
  "function-direct",
  "function-inverse",
  "first-direct",
  "first-inverse",
  "second-direct",
  "second-inverse",
  "difference-direct",
  "absolute-change-direct",
  "relative-change-direct",
  "integral-direct",
  "integral-inverse",
  "area-direct",
  "antiderivative"
] as const;

export type ExerciseType = (typeof EXERCISE_TYPES)[number];
export type TerminologyLevel = 1 | 2 | 3;
export type MissingEndpoint = "lower" | "upper";
export type AnswerMode =
  | "direct"
  | "target"
  | "zero"
  | "difference"
  | "absolute-change"
  | "relative-change"
  | "integral"
  | "integral-endpoint"
  | "area"
  | "antiderivative";

export const INTEGRAL_TYPES: readonly ExerciseType[] = ["integral-direct", "integral-inverse", "area-direct", "antiderivative"];

export type TemplateContext = {
  functionName: string;
  argumentName: string;
  argumentValue: string;
  secondArgumentValue: string;
  targetValue: string;
  missingEndpoint?: MissingEndpoint;
};

export type QuestionTemplate = {
  answerMode: AnswerMode;
  terminologyLevel: TerminologyLevel;
  render: (context: TemplateContext) => string;
};

type DirectQuantity = {
  terminologyLevel: TerminologyLevel;
  questionStart: (context: TemplateContext) => string;
  commandObject: (context: TemplateContext) => string;
};

type InverseQuantity = {
  terminologyLevel: TerminologyLevel;
  questionPredicate: (context: TemplateContext) => string;
  relativePredicate: (context: TemplateContext) => string;
};

const VERBS = ["Bestimmen", "Ermitteln", "Berechnen"] as const;

function template(
  answerMode: AnswerMode,
  render: QuestionTemplate["render"],
  terminologyLevel: TerminologyLevel = 1
): QuestionTemplate {
  return { answerMode, terminologyLevel, render };
}

function commands(
  answerMode: AnswerMode,
  render: (verb: (typeof VERBS)[number], context: TemplateContext) => string,
  terminologyLevel: TerminologyLevel = 1
): QuestionTemplate[] {
  return VERBS.map((verb) => template(
    answerMode,
    (context) => render(verb, context),
    terminologyLevel
  ));
}

function derivativeName(functionName: string, order: 1 | 2): string {
  return `${functionName}${order === 1 ? "ʹ" : "ʺ"}`;
}

const LOCATIONS = [
  ({ argumentValue }: TemplateContext) => `an der Stelle ${argumentValue}`,
  ({ argumentName, argumentValue }: TemplateContext) => `bei ${argumentName} = ${argumentValue}`,
  ({ argumentName, argumentValue }: TemplateContext) => `an der Stelle ${argumentName} = ${argumentValue}`
] as const;

const TWO_POINT_LOCATIONS = [
  ({ argumentValue, secondArgumentValue }: TemplateContext) =>
    `zwischen den Stellen ${argumentValue} und ${secondArgumentValue}`,
  ({ argumentName, argumentValue, secondArgumentValue }: TemplateContext) =>
    `zwischen ${argumentName} = ${argumentValue} und ${argumentName} = ${secondArgumentValue}`,
  ({ argumentValue, secondArgumentValue }: TemplateContext) =>
    `im Intervall [${argumentValue}; ${secondArgumentValue}]`
] as const;

const CHANGE_LOCATIONS = [
  ({ argumentValue, secondArgumentValue }: TemplateContext) =>
    `von der Stelle ${argumentValue} bis zur Stelle ${secondArgumentValue}`,
  ({ argumentName, argumentValue, secondArgumentValue }: TemplateContext) =>
    `von ${argumentName} = ${argumentValue} bis ${argumentName} = ${secondArgumentValue}`,
  ({ argumentValue, secondArgumentValue }: TemplateContext) =>
    `im Intervall [${argumentValue}; ${secondArgumentValue}]`
] as const;

function directTemplates(quantities: readonly DirectQuantity[]): QuestionTemplate[] {
  return quantities.flatMap((quantity) => LOCATIONS.flatMap((location) => [
    template(
      "direct",
      (context) => `${quantity.questionStart(context)} ${location(context)}?`,
      quantity.terminologyLevel
    ),
    ...commands(
      "direct",
      (verb, context) => `${verb} Sie ${quantity.commandObject(context)} ${location(context)}.`,
      quantity.terminologyLevel
    )
  ]));
}

function inverseTemplates(quantities: readonly InverseQuantity[]): QuestionTemplate[] {
  return quantities.flatMap((quantity) => [
    template(
      "target",
      (context) => `Für welche Werte von ${context.argumentName} ${quantity.questionPredicate(context)}?`,
      quantity.terminologyLevel
    ),
    ...commands(
      "target",
      (verb, context) => `${verb} Sie alle Werte von ${context.argumentName}, für die ${quantity.relativePredicate(context)}.`,
      quantity.terminologyLevel
    )
  ]);
}

function twoPointTemplates(
  answerMode: "difference" | "absolute-change" | "relative-change",
  quantities: readonly DirectQuantity[],
  locations: readonly ((context: TemplateContext) => string)[]
): QuestionTemplate[] {
  return quantities.flatMap((quantity) => locations.flatMap((location) => [
    template(
      answerMode,
      (context) => `${quantity.questionStart(context)} ${location(context)}?`,
      quantity.terminologyLevel
    ),
    ...commands(
      answerMode,
      (verb, context) => `${verb} Sie ${quantity.commandObject(context)} ${location(context)}.`,
      quantity.terminologyLevel
    )
  ]));
}

const functionDirect = directTemplates([
  {
    terminologyLevel: 1,
    questionStart: () => "Welche Höhe hat die Funktion",
    commandObject: () => "die Höhe der Funktion"
  },
  {
    terminologyLevel: 1,
    questionStart: () => "Welchen Funktionswert hat die Funktion",
    commandObject: () => "den Funktionswert"
  },
  {
    terminologyLevel: 2,
    questionStart: ({ functionName }) => `Welchen Wert hat ${functionName}`,
    commandObject: ({ functionName }) => `den Wert von ${functionName}`
  }
]);

const functionInverse = [
  ...inverseTemplates([
    {
      terminologyLevel: 1,
      questionPredicate: ({ targetValue }) => `hat die Funktion die Höhe ${targetValue}`,
      relativePredicate: ({ targetValue }) => `die Funktion die Höhe ${targetValue} hat`
    },
    {
      terminologyLevel: 1,
      questionPredicate: ({ targetValue }) => `hat die Funktion den Funktionswert ${targetValue}`,
      relativePredicate: ({ targetValue }) => `die Funktion den Funktionswert ${targetValue} hat`
    },
    {
      terminologyLevel: 2,
      questionPredicate: ({ functionName, targetValue }) => `hat ${functionName} den Wert ${targetValue}`,
      relativePredicate: ({ functionName, targetValue }) => `${functionName} den Wert ${targetValue} hat`
    }
  ]),
  template("zero", () => "Was sind die Nullstellen der Funktion?", 3),
  ...commands("zero", (verb, { functionName }) => `${verb} Sie die Nullstellen der Funktion ${functionName}.`, 3),
  ...commands("zero", (verb, { functionName }) => `${verb} Sie die Stellen, an denen der Graph der Funktion ${functionName} die x-Achse schneidet.`, 3)
];

const firstDirect = directTemplates([
  {
    terminologyLevel: 1,
    questionStart: () => "Welche Steigung hat die Funktion",
    commandObject: () => "die Steigung der Funktion"
  },
  {
    terminologyLevel: 2,
    questionStart: () => "Welche momentane Änderungsrate hat die Funktion",
    commandObject: () => "die momentane Änderungsrate der Funktion"
  },
  {
    terminologyLevel: 2,
    questionStart: () => "Welchen Differenzialquotienten hat die Funktion",
    commandObject: () => "den Differenzialquotienten der Funktion"
  },
  {
    terminologyLevel: 1,
    questionStart: () => "Welche Tangentensteigung hat die Funktion",
    commandObject: () => "die Tangentensteigung"
  },
  {
    terminologyLevel: 2,
    questionStart: ({ functionName }) => `Welchen Wert hat ${derivativeName(functionName, 1)}`,
    commandObject: ({ functionName }) => `den Wert von ${derivativeName(functionName, 1)}`
  }
]);

const firstInverse = [
  ...inverseTemplates([
    {
      terminologyLevel: 1,
      questionPredicate: ({ targetValue }) => `hat die Steigung den Wert ${targetValue}`,
      relativePredicate: ({ targetValue }) => `die Steigung den Wert ${targetValue} hat`
    },
    {
      terminologyLevel: 2,
      questionPredicate: ({ targetValue }) => `hat die momentane Änderungsrate den Wert ${targetValue}`,
      relativePredicate: ({ targetValue }) => `die momentane Änderungsrate den Wert ${targetValue} hat`
    },
    {
      terminologyLevel: 2,
      questionPredicate: ({ targetValue }) => `hat der Differenzialquotient den Wert ${targetValue}`,
      relativePredicate: ({ targetValue }) => `der Differenzialquotient den Wert ${targetValue} hat`
    },
    {
      terminologyLevel: 1,
      questionPredicate: ({ targetValue }) => `hat die Funktion eine Tangentensteigung von ${targetValue}`,
      relativePredicate: ({ targetValue }) => `die Tangentensteigung ${targetValue} beträgt`
    },
    {
      terminologyLevel: 2,
      questionPredicate: ({ functionName, targetValue }) => `hat ${derivativeName(functionName, 1)} den Wert ${targetValue}`,
      relativePredicate: ({ functionName, targetValue }) => `${derivativeName(functionName, 1)} den Wert ${targetValue} hat`
    }
  ]),
  template("zero", () => "Was sind die Extremstellen der Funktion?", 3),
  ...commands("zero", (verb, { functionName }) => `${verb} Sie die lokalen Extremstellen der Funktion ${functionName}.`, 3),
  ...commands("zero", (verb, { functionName }) => `${verb} Sie die Stellen, an denen der Graph von ${functionName} eine waagrechte Tangente hat.`, 3)
];

const secondDirect = directTemplates([
  {
    terminologyLevel: 2,
    questionStart: () => "Welchen Wert hat die zweite Ableitung",
    commandObject: () => "den Wert der zweiten Ableitung"
  },
  {
    terminologyLevel: 1,
    questionStart: () => "Welche Krümmung hat die Funktion",
    commandObject: () => "die Krümmung der Funktion"
  },
  {
    terminologyLevel: 2,
    questionStart: ({ functionName }) => `Welchen Wert hat ${derivativeName(functionName, 2)}`,
    commandObject: ({ functionName }) => `den Wert von ${derivativeName(functionName, 2)}`
  }
]);

const secondInverse = [
  ...inverseTemplates([
    {
      terminologyLevel: 2,
      questionPredicate: ({ targetValue }) => `hat die zweite Ableitung den Wert ${targetValue}`,
      relativePredicate: ({ targetValue }) => `die zweite Ableitung den Wert ${targetValue} hat`
    },
    {
      terminologyLevel: 1,
      questionPredicate: ({ targetValue }) => `hat die Krümmung den Wert ${targetValue}`,
      relativePredicate: ({ targetValue }) => `die Krümmung den Wert ${targetValue} hat`
    },
    {
      terminologyLevel: 2,
      questionPredicate: ({ functionName, targetValue }) => `hat ${derivativeName(functionName, 2)} den Wert ${targetValue}`,
      relativePredicate: ({ functionName, targetValue }) => `${derivativeName(functionName, 2)} den Wert ${targetValue} hat`
    }
  ]),
  template("zero", () => "Was sind die Wendestellen der Funktion?", 3),
  ...commands("zero", (verb, { functionName }) => `${verb} Sie die Wendestellen der Funktion ${functionName}.`, 3)
];

const differenceDirect = twoPointTemplates("difference", [
  {
    terminologyLevel: 1,
    questionStart: () => "Welchen Differenzenquotienten hat die Funktion",
    commandObject: () => "den Differenzenquotienten der Funktion"
  },
  {
    terminologyLevel: 1,
    questionStart: () => "Welche mittlere Änderungsrate hat die Funktion",
    commandObject: () => "die mittlere Änderungsrate der Funktion"
  },
  {
    terminologyLevel: 1,
    questionStart: () => "Welche mittlere Änderung hat die Funktion",
    commandObject: () => "die mittlere Änderung der Funktion"
  },
  {
    terminologyLevel: 1,
    questionStart: () => "Welche Sekantensteigung hat die Funktion",
    commandObject: () => "die Sekantensteigung der Funktion"
  }
], TWO_POINT_LOCATIONS);

const absoluteChangeDirect = twoPointTemplates("absolute-change", [
  {
    terminologyLevel: 1,
    questionStart: () => "Wie groß ist die absolute Änderung der Funktion",
    commandObject: () => "die absolute Änderung der Funktion"
  }
], CHANGE_LOCATIONS);

const relativeChangeDirect = twoPointTemplates("relative-change", [
  {
    terminologyLevel: 1,
    questionStart: () => "Wie groß ist die relative Änderung der Funktion",
    commandObject: () => "die relative Änderung der Funktion"
  }
], CHANGE_LOCATIONS);

const INTEGRATION_BOUNDS = [
  (lower: string, upper: string, argumentName: string) =>
    `von ${argumentName} = ${lower} bis ${argumentName} = ${upper}`,
  (lower: string, upper: string) => `im Intervall [${lower}; ${upper}]`
];

const integralDirect = INTEGRATION_BOUNDS.map((bounds) => template("integral",
  ({ argumentValue, secondArgumentValue, argumentName }) =>
    `Berechnen Sie den Wert des bestimmten Integrals der Funktion ${bounds(argumentValue, secondArgumentValue, argumentName)}.`
));

const integralInverse = INTEGRATION_BOUNDS.flatMap((bounds) =>
  [false, true].map((nameEndpoint) =>
    template("integral-endpoint", ({ argumentValue, argumentName, targetValue, missingEndpoint }) => {
      const missing = missingEndpoint === "lower" ? "a" : "b";
      const lower = missing === "a" ? missing : argumentValue;
      const upper = missing === "b" ? missing : argumentValue;
      const sought = nameEndpoint ? `von ${missing}` : "der fehlenden Integrationsgrenze";
      return `Das bestimmte Integral der Funktion ${bounds(lower, upper, argumentName)} hat den Wert ${targetValue}.\nBestimmen Sie alle möglichen Werte ${sought}.`;
    })
  )
);

const areaDirect = INTEGRATION_BOUNDS.map((bounds) => template("area",
  ({ argumentValue, secondArgumentValue, argumentName }) =>
    `Berechnen Sie den Flächeninhalt zwischen dem Graphen der Funktion und der x-Achse ${bounds(argumentValue, secondArgumentValue, argumentName)}.`
));

export const QUESTION_TEMPLATES: Record<ExerciseType, QuestionTemplate[]> = {
  "function-direct": functionDirect,
  "function-inverse": functionInverse,
  "first-direct": firstDirect,
  "first-inverse": firstInverse,
  "second-direct": secondDirect,
  "second-inverse": secondInverse,
  "difference-direct": differenceDirect,
  "absolute-change-direct": absoluteChangeDirect,
  "relative-change-direct": relativeChangeDirect,
  "integral-direct": integralDirect,
  "integral-inverse": integralInverse,
  "area-direct": areaDirect,
  antiderivative: [template("antiderivative", ({ functionName, argumentValue, targetValue }) =>
    `Bestimme die Stammfunktion von ${functionName}, die durch den Punkt (${argumentValue}|${targetValue}) geht.`
  )]
};

export function derivativeOrderForType(type: ExerciseType): 0 | 1 | 2 {
  if (type.startsWith("first")) return 1;
  if (type.startsWith("second")) return 2;
  return 0;
}
