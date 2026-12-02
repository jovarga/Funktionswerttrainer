import {
  derivativeOfOrder,
  evaluatePolynomial,
  randomInteger,
  randomItem,
  shuffled,
  solvePolynomialForTarget,
  type RandomSource
} from "./polynomial";

export const STATEMENT_TOPICS = ["monotonicity", "curvature", "height", "rates"] as const;
export type StatementTopic = (typeof STATEMENT_TOPICS)[number];
export type StatementContext = {
  polynomial: { coefficients: number[] };
  functionName: string;
  argumentName: string;
  terminologyLevel?: 1 | 2 | 3;
  includeChangeQuestions?: boolean;
};

type Assertion = "positive" | "negative" | "zero" | "increasing" | "decreasing" | "sign-change" | "greater" | "less";
type ChangeQuantity = "average" | "instantaneous" | "absolute" | "relative";
type StatementVariant = { text: string; negated?: boolean; assertion?: Assertion };
type StatementTemplate = {
  id: string;
  scope: "point" | "interval";
  assertion: Assertion;
  terminologyLevel?: 1 | 2;
  requiresChangeQuestions?: boolean;
  leftQuantity?: ChangeQuantity;
  rightQuantity?: ChangeQuantity;
  variants: readonly StatementVariant[];
};

const instantaneousTerms = ["momentane Änderungsrate", "Differentialquotient"];
const averageTerms = ["mittlere Änderungsrate", "Differenzenquotient", "Sekantensteigung"];

function rateSubject(term: string): string {
  return `${term.endsWith("quotient") ? "Der" : "Die"} ${term}`;
}

function signVariants(terms: readonly string[], location: string, includeZero: boolean): StatementVariant[] {
  const assertions: Assertion[] = includeZero ? ["positive", "negative", "zero"] : ["positive", "negative"];
  return assertions.flatMap((assertion) => terms.map((term) => ({
    text: `${rateSubject(term)} der Funktion ${location} ${assertion === "positive" ? "positiv" : assertion === "negative" ? "negativ" : "gleich 0"}.`,
    assertion
  })));
}

function comparisonVariants(leftTerms: readonly string[], rightTerms: readonly string[], rightAtPoint = false): StatementVariant[] {
  return (["greater", "less"] as const).flatMap((assertion) => leftTerms.flatMap((left) => rightTerms.map((right) => ({
    text: `${rateSubject(left)} im Intervall [a,b] ist ${assertion === "greater" ? "größer" : "kleiner"} als ${right.endsWith("quotient") ? "der" : "die"} ${right} ${rightAtPoint ? "an der Stelle [x]" : "im selben Intervall"}.`,
    assertion
  }))));
}

export const STATEMENT_TEMPLATES: Record<StatementTopic, readonly StatementTemplate[]> = {
  monotonicity: [
    { id: "M1", scope: "point", assertion: "positive", variants: [
      { text: "Die Funktion steigt an der Stelle [x]." }
    ] },
    { id: "M2", scope: "point", assertion: "negative", variants: [
      { text: "Die Funktion fällt an der Stelle [x]." }
    ] },
    { id: "M3", scope: "interval", assertion: "increasing", variants: [
      { text: "Die Funktion ist im Intervall [a,b] streng monoton steigend." }
    ] },
    { id: "M4", scope: "interval", assertion: "decreasing", variants: [
      { text: "Die Funktion ist im Intervall [a,b] streng monoton fallend." }
    ] },
    { id: "M5", scope: "interval", assertion: "sign-change", variants: [
      { text: "Die Funktion ändert ihre Monotonie im Intervall [a,b]." },
      { text: "Die Funktion ändert ihre Monotonie im Intervall [a,b] nicht.", negated: true }
    ] }
  ],
  curvature: [
    { id: "K1", scope: "point", assertion: "positive", variants: [
      { text: "Die Funktion hat an der Stelle [x] eine positive Krümmung." },
      { text: "Die Funktion weist an der Stelle [x] eine Linkskrümmung auf." },
      { text: "Der Graph der Funktion ist an der Stelle [x] linksgekrümmt." }
    ] },
    { id: "K2", scope: "point", assertion: "negative", variants: [
      { text: "Die Funktion hat an der Stelle [x] eine negative Krümmung." },
      { text: "Die Funktion weist an der Stelle [x] eine Rechtskrümmung auf." },
      { text: "Der Graph der Funktion ist an der Stelle [x] rechtsgekrümmt." }
    ] },
    { id: "K3", scope: "interval", assertion: "positive", variants: [
      { text: "Die Krümmung der Funktion ist im Intervall [a,b] überall positiv." },
      { text: "Die Funktion weist im gesamten Intervall [a,b] eine Linkskrümmung auf." },
      { text: "Der Graph der Funktion ist im gesamten Intervall [a,b] linksgekrümmt." }
    ] },
    { id: "K4", scope: "interval", assertion: "negative", variants: [
      { text: "Die Krümmung der Funktion ist im Intervall [a,b] überall negativ." },
      { text: "Die Funktion weist im gesamten Intervall [a,b] eine Rechtskrümmung auf." },
      { text: "Der Graph der Funktion ist im gesamten Intervall [a,b] rechtsgekrümmt." }
    ] },
    { id: "K5", scope: "interval", assertion: "sign-change", variants: [
      { text: "Die Krümmung der Funktion wechselt im Intervall [a,b] das Vorzeichen." },
      { text: "Das Krümmungsverhalten der Funktion ändert sich im Intervall [a,b]." },
      { text: "Die Krümmung der Funktion wechselt im Intervall [a,b] das Vorzeichen nicht.", negated: true },
      { text: "Das Krümmungsverhalten der Funktion ändert sich im Intervall [a,b] nicht.", negated: true }
    ] }
  ],
  height: [
    { id: "H1", scope: "point", assertion: "positive", variants: [
      { text: "Die Höhe der Funktion ist an der Stelle [x] größer als 0." }
    ] },
    { id: "H2", scope: "point", assertion: "negative", variants: [
      { text: "Die Höhe der Funktion ist an der Stelle [x] kleiner als 0." }
    ] },
    { id: "H3", scope: "interval", assertion: "positive", variants: [
      { text: "Der Graph der Funktion liegt im Intervall [a,b] vollständig oberhalb der x-Achse." }
    ] },
    { id: "H4", scope: "interval", assertion: "negative", variants: [
      { text: "Der Graph der Funktion liegt im Intervall [a,b] vollständig unterhalb der x-Achse." }
    ] },
    { id: "H5", scope: "interval", assertion: "sign-change", variants: [
      { text: "Die Funktion wechselt im Intervall [a,b] das Vorzeichen." },
      { text: "Die Funktion wechselt im Intervall [a,b] das Vorzeichen nicht.", negated: true }
    ] }
  ],
  rates: [
    { id: "A1", scope: "point", assertion: "positive", terminologyLevel: 2,
      variants: signVariants(instantaneousTerms, "ist an der Stelle [x]", true) },
    { id: "A2", scope: "interval", assertion: "positive", terminologyLevel: 2,
      variants: signVariants(instantaneousTerms, "ist im gesamten Intervall [a,b]", false) },
    { id: "A3", scope: "interval", assertion: "increasing", terminologyLevel: 2,
      variants: (["increasing", "decreasing"] as const).flatMap((assertion) => instantaneousTerms.map((term) => ({
        text: `${rateSubject(term)} nimmt im Intervall [a,b] streng monoton ${assertion === "increasing" ? "zu" : "ab"}.`, assertion
      }))) },
    { id: "A4", scope: "interval", assertion: "sign-change", terminologyLevel: 2,
      variants: [false, true].flatMap((negated) => instantaneousTerms.map((term) => ({
        text: `${rateSubject(term)} wechselt im Intervall [a,b] das Vorzeichen${negated ? " nicht" : ""}.`, negated
      }))) },
    { id: "A5", scope: "interval", assertion: "positive", terminologyLevel: 1, requiresChangeQuestions: true, leftQuantity: "average",
      variants: signVariants(averageTerms, "im Intervall [a,b] ist", true) },
    { id: "A6", scope: "interval", assertion: "greater", terminologyLevel: 2, requiresChangeQuestions: true,
      leftQuantity: "average", rightQuantity: "instantaneous", variants: comparisonVariants(averageTerms, instantaneousTerms, true) },
    { id: "A7", scope: "interval", assertion: "positive", terminologyLevel: 1, requiresChangeQuestions: true,
      leftQuantity: "absolute", variants: signVariants(["absolute Änderung"], "im Intervall [a,b] ist", true) },
    { id: "A8", scope: "interval", assertion: "positive", terminologyLevel: 1, requiresChangeQuestions: true,
      leftQuantity: "relative", variants: signVariants(["relative Änderung"], "im Intervall [a,b] ist", true) },
    { id: "A9", scope: "interval", assertion: "greater", terminologyLevel: 2, requiresChangeQuestions: true,
      leftQuantity: "absolute", rightQuantity: "instantaneous", variants: comparisonVariants(["absolute Änderung"], instantaneousTerms, true) },
    { id: "A10", scope: "interval", assertion: "greater", terminologyLevel: 2, requiresChangeQuestions: true,
      leftQuantity: "relative", rightQuantity: "instantaneous", variants: comparisonVariants(["relative Änderung"], instantaneousTerms, true) },
    { id: "A11", scope: "interval", assertion: "greater", terminologyLevel: 1, requiresChangeQuestions: true,
      leftQuantity: "absolute", rightQuantity: "average", variants: comparisonVariants(["absolute Änderung"], averageTerms) },
    { id: "A12", scope: "interval", assertion: "greater", terminologyLevel: 1, requiresChangeQuestions: true,
      leftQuantity: "relative", rightQuantity: "average", variants: comparisonVariants(["relative Änderung"], averageTerms) },
    { id: "A13", scope: "interval", assertion: "greater", terminologyLevel: 1, requiresChangeQuestions: true,
      leftQuantity: "absolute", rightQuantity: "relative", variants: comparisonVariants(["absolute Änderung"], ["relative Änderung"]) }
  ]
};

export type StatementAnswer = {
  id: string;
  topic: StatementTopic;
  text: string;
  correct: boolean;
  calculationLatex: string;
  calculationNote?: string;
};

export type StatementChoice = StatementAnswer & {
  position: number;
  interval: [number, number];
  negated: boolean;
  assertion: Assertion;
};

export type StatementPresentation<Choice extends StatementAnswer = StatementChoice> = {
  kind: "statements";
  topic: StatementTopic | "mixed";
  prompt: string;
  choices: Choice[];
};

type IntervalSigns = {
  positive: boolean;
  negative: boolean;
  nonnegative: boolean;
  nonpositive: boolean;
  signChange: boolean;
};

function intervalSigns(coefficients: readonly number[], a: number, b: number): IntervalSigns {
  const solution = solvePolynomialForTarget(coefficients, 0);
  const roots = solution.kind === "finite" ? solution.values.filter((root) => root > a && root < b) : [];
  const partitions = [a, ...roots, b];
  // Between consecutive polynomial roots the sign is constant; isolated zeros do not change it.
  const signs = partitions.slice(1).map((right, index) => (
    Math.sign(evaluatePolynomial(coefficients, (partitions[index] + right) / 2))
  ));
  const endpoints = [a, b].map((value) => Math.sign(evaluatePolynomial(coefficients, value)));
  const nonzero = signs.filter((sign) => sign !== 0);
  return {
    positive: endpoints.every((sign) => sign > 0) && roots.length === 0,
    negative: endpoints.every((sign) => sign < 0) && roots.length === 0,
    nonnegative: [...signs, ...endpoints].every((sign) => sign >= 0) && signs.some((sign) => sign > 0),
    nonpositive: [...signs, ...endpoints].every((sign) => sign <= 0) && signs.some((sign) => sign < 0),
    signChange: nonzero.some((sign, index) => index > 0 && sign !== nonzero[index - 1])
  };
}

export function evaluateStatement(
  coefficients: readonly number[],
  topic: StatementTopic,
  index: number,
  position: number,
  interval: readonly [number, number],
  negated = false,
  variantAssertion?: Assertion
): boolean {
  const template = STATEMENT_TEMPLATES[topic][index];
  const assertion = variantAssertion ?? template.assertion;
  const order = topic === "monotonicity" || topic === "rates" ? 1 : topic === "curvature" ? 2 : 0;
  const relevant = derivativeOfOrder(coefficients, topic === "rates" && template.id === "A3" ? 2 : order);
  let result: boolean;
  if (template.leftQuantity) {
    const [a, b] = interval;
    const start = evaluatePolynomial(coefficients, a);
    const absolute = evaluatePolynomial(coefficients, b) - start;
    if ((template.leftQuantity === "relative" || template.rightQuantity === "relative") && start === 0) return false;
    const values: Record<ChangeQuantity, number> = {
      absolute,
      relative: absolute / start,
      average: absolute / (b - a),
      instantaneous: evaluatePolynomial(derivativeOfOrder(coefficients, 1), position)
    };
    const left = values[template.leftQuantity];
    const right = template.rightQuantity ? values[template.rightQuantity] : 0;
    result = assertion === "positive" ? left > 0 : assertion === "negative" ? left < 0
      : assertion === "zero" ? left === 0 : assertion === "greater" ? left > right : left < right;
  } else if (template.scope === "point") {
    const value = evaluatePolynomial(relevant, position);
    result = assertion === "positive" ? value > 0 : assertion === "negative" ? value < 0 : value === 0;
  } else {
    const signs = intervalSigns(relevant, interval[0], interval[1]);
    if (assertion === "increasing") result = signs.nonnegative;
    else if (assertion === "decreasing") result = signs.nonpositive;
    else if (assertion === "positive") result = signs.positive;
    else if (assertion === "negative") result = signs.negative;
    else result = signs.signChange;
  }
  return negated ? !result : result;
}

export function generateStatementChoice(
  context: StatementContext,
  topic: StatementTopic,
  index: number,
  random: RandomSource,
  location?: { position: number; interval: [number, number] }
): StatementChoice {
  const template = STATEMENT_TEMPLATES[topic][index];
  const order = topic === "rates" && template.id === "A3" ? 2
    : topic === "monotonicity" || topic === "rates" ? 1 : topic === "curvature" ? 2 : 0;
  const symbol = `${context.functionName}${order ? `^{${"\\prime".repeat(order)}}` : ""}`;
  const position = location?.position ?? randomInteger(-5, 5, random);
  const needsNonzeroStart = template.leftQuantity === "relative" || template.rightQuantity === "relative";
  const first = location?.interval[0] ?? (needsNonzeroStart
    ? randomItem(Array.from({ length: 10 }, (_, i) => i - 5).filter((value) => evaluatePolynomial(context.polynomial.coefficients, value) !== 0), random)
    : randomInteger(-5, 4, random));
  const second = location?.interval[1] ?? randomInteger(first + 1, 5, random);
  const interval: [number, number] = [first, second];
  const variant = randomItem(template.variants, random);
  const negated = variant.negated ?? false;
  const assertion = variant.assertion ?? template.assertion;
  const relation = assertion === "positive" ? ">0"
    : assertion === "negative" ? "<0" : assertion === "zero" ? "=0"
      : assertion === "increasing" ? "\\geq0" : "\\leq0";
  const absolute = `${context.functionName}(${second})-${context.functionName}(${first})`;
  const quantities: Record<ChangeQuantity, string> = {
    absolute: `\\left(${absolute}\\right)`,
    relative: `\\frac{${absolute}}{${context.functionName}(${first})}`,
    average: `\\frac{${absolute}}{${second}-(${first})}`,
    instantaneous: `${context.functionName}^{\\prime}(${position})`
  };
  const calculationLatex = template.leftQuantity
    ? `${quantities[template.leftQuantity]}${template.rightQuantity ? `${assertion === "greater" ? ">" : "<"}${quantities[template.rightQuantity]}` : relation}`
    : template.scope === "point"
    ? `${symbol}(${position})${relation}`
    : template.assertion === "sign-change"
      ? `${symbol}(${context.argumentName})=0,\\quad ${context.argumentName}\\in(${first},${second})`
      : `${symbol}(${context.argumentName})${relation},\\quad ${context.argumentName}\\in[${first},${second}]`;
  return {
    id: template.id,
    topic,
    text: variant.text.replaceAll("[x]", String(position)).replaceAll("[a,b]", `[${first}, ${second}]`),
    correct: evaluateStatement(context.polynomial.coefficients, topic, index, position, interval, negated, assertion),
    calculationLatex,
    calculationNote: template.assertion === "sign-change" ? `${negated ? "Kein " : ""}Vorzeichenwechsel` : undefined,
    position,
    interval,
    negated,
    assertion
  };
}

export function generateStatementPresentation(
  context: StatementContext,
  topic: StatementTopic,
  random: RandomSource = Math.random
): StatementPresentation {
  return {
    kind: "statements",
    topic,
    prompt: "Kreuze die zutreffende(n) Aussage(n) an.",
    choices: STATEMENT_TEMPLATES[topic].map((_, index) => generateStatementChoice(context, topic, index, random))
  };
}

export function generateMixedStatementPresentation(
  context: StatementContext,
  random: RandomSource = Math.random,
  includeCurvature = true
): StatementPresentation {
  const pool = STATEMENT_TOPICS.flatMap((topic) => STATEMENT_TEMPLATES[topic].flatMap((template, index) => (
    (!includeCurvature && (topic === "curvature" || template.id === "A3"))
      || (template.terminologyLevel ?? 1) > (context.terminologyLevel ?? 3)
      || (template.requiresChangeQuestions && !context.includeChangeQuestions)
      || ((template.leftQuantity === "relative" || template.rightQuantity === "relative")
        && !Array.from({ length: 10 }, (_, i) => i - 5).some((value) => evaluatePolynomial(context.polynomial.coefficients, value) !== 0))
      ? [] : [{ topic, index }]
  )));
  const topics = STATEMENT_TOPICS.filter((topic) => pool.some((entry) => entry.topic === topic));
  const selected = topics.map((topic) => randomItem(pool.filter((entry) => entry.topic === topic), random));
  const remaining = pool.filter((entry) => !selected.includes(entry));
  selected.push(...shuffled(remaining, random).slice(0, 5 - selected.length));
  return {
    kind: "statements",
    topic: "mixed",
    prompt: "Kreuze die zutreffende(n) Aussage(n) an.",
    choices: shuffled(selected, random).map(({ topic, index }) => generateStatementChoice(context, topic, index, random))
  };
}
