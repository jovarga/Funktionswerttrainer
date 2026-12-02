import type { FunctionGraph, GraphQuestion, GraphSettings } from "./graphExercise";
import { integrateInterval } from "./integralQuestions";
import { derivativeOfOrder, evaluatePolynomial, randomItem, shuffled, solvePolynomialForTarget, type RandomSource } from "./polynomial";
import type { StatementAnswer, StatementTopic } from "./statementQuestions";

type RelatedOrder = 1 | 2;
type RelationOption = { label: string; statement: string };
type Relation = {
  key: string;
  kind: "direction" | "curvature" | "second-derivative" | "tangent" | "extremum" | "inflection" | "monotonicity" | "height";
  topic: StatementTopic;
  prompt: string;
  options: RelationOption[];
  correct: number;
  calculationLatex: string;
  note: string;
};

const STATEMENT_PROMPT = "Kreuze die zutreffende(n) Aussage(n) an.";

function signRelation(value: number): "<" | "=" | ">" {
  return value < 0 ? "<" : value > 0 ? ">" : "=";
}

function positionRelations(graph: FunctionGraph, order: RelatedOrder, level: GraphSettings["terminologyLevel"]): Relation[] {
  const { functionName: f, polynomial, xTicks } = graph;
  const plotted = order === 1 ? `${f}′` : `${f}″`;
  const plottedLatex = `${f}^{${"\\prime".repeat(order)}}`;
  const related = order === 1 ? f : `${f}′`;
  const height = (x: number) => evaluatePolynomial(polynomial.coefficients, x);
  const slopeCoefficients = derivativeOfOrder(polynomial.coefficients, 1);
  const curvature = (x: number) => order === 1 ? evaluatePolynomial(slopeCoefficients, x) : height(x);
  const relations: Relation[] = [];

  for (const x of xTicks) {
    const place = `bei x = ${x}`;
    const value = height(x);
    const bend = curvature(x);
    const readHeight = `${plottedLatex}(${x})${signRelation(value)}0`;
    const readCurvature = `${f}^{\\prime\\prime}(${x})${signRelation(bend)}0`;
    const heightNote = `Lies die Höhe des Graphen von ${plotted} ab. Sie ist die Steigung von ${related}.`;
    const curvatureNote = order === 1
      ? `Lies das Vorzeichen der Steigung des Graphen von ${plotted} ab.`
      : `Lies das Vorzeichen der Höhe des Graphen von ${plotted} ab.`;
    relations.push({
      key: `direction:${x}`, kind: "direction", topic: "monotonicity",
      prompt: `Wie verläuft der Graph von ${related} ${place}?`,
      options: [
        { label: "Fällt", statement: `Die Funktion ${related} fällt ${place}.` },
        { label: "Waagrechte Tangente", statement: `Der Graph von ${related} hat ${place} eine waagrechte Tangente.` },
        { label: "Steigt", statement: `Die Funktion ${related} steigt ${place}.` }
      ],
      correct: Math.sign(value) + 1, calculationLatex: readHeight, note: heightNote
    }, {
      key: `curvature:${x}`, kind: "curvature", topic: "curvature",
      prompt: `Wie ist der Graph von ${f} ${place} gekrümmt?`,
      options: [
        { label: "Rechtsgekrümmt", statement: `Der Graph von ${f} ist ${place} rechtsgekrümmt.` },
        { label: "Krümmung null", statement: `Die Krümmung von ${f} ist ${place} gleich null.` },
        { label: "Linksgekrümmt", statement: `Der Graph von ${f} ist ${place} linksgekrümmt.` }
      ],
      correct: Math.sign(bend) + 1, calculationLatex: readCurvature, note: curvatureNote
    }, {
      key: `tangent:${x}`, kind: "tangent", topic: "monotonicity",
      prompt: `Hat der Graph von ${related} ${place} eine waagrechte Tangente?`,
      options: [
        { label: "Ja", statement: `Die Tangente an den Graphen von ${related} ist ${place} waagrecht.` },
        { label: "Nein", statement: `Die Tangente an den Graphen von ${related} ist ${place} nicht waagrecht.` }
      ],
      correct: value === 0 ? 0 : 1, calculationLatex: readHeight, note: heightNote
    });

    if (order === 1) {
      const second = `${f}″(${x})`;
      relations.push({
        key: `second-derivative:${x}`, kind: "second-derivative", topic: "curvature",
        prompt: `Welches Vorzeichen hat ${second}?`,
        options: [
          { label: "Negativ", statement: `Es gilt ${second} < 0.` },
          { label: "Null", statement: `Es gilt ${second} = 0.` },
          { label: "Positiv", statement: `Es gilt ${second} > 0.` }
        ],
        correct: Math.sign(bend) + 1, calculationLatex: readCurvature, note: curvatureNote
      });
    }

    if (level !== 3) continue;
    if (value === 0) {
      const before = Math.sign(height(x - 0.25));
      const after = Math.sign(height(x + 0.25));
      relations.push({
        key: `extremum:${x}`, kind: "extremum", topic: "monotonicity",
        prompt: `Liegt ${place} eine Hoch- oder Tiefstelle von ${related} vor?`,
        options: [
          { label: "Hochstelle", statement: `Die Funktion ${related} hat ${place} eine Hochstelle.` },
          { label: "Tiefstelle", statement: `Die Funktion ${related} hat ${place} eine Tiefstelle.` },
          { label: "Keine Extremstelle", statement: `Die Funktion ${related} hat ${place} keine Extremstelle.` }
        ],
        correct: before === after ? 2 : before > after ? 0 : 1,
        calculationLatex: `\\text{Links: } ${plottedLatex}(x)${signRelation(before)}0,\\quad \\text{rechts: } ${plottedLatex}(x)${signRelation(after)}0`,
        note: `Vergleiche das Vorzeichen von ${plotted} links und rechts der Stelle.`
      });
    }
    if (bend === 0) {
      const changesSign = Math.sign(curvature(x - 0.25)) !== Math.sign(curvature(x + 0.25));
      const signChange = changesSign ? "Vorzeichenwechsel" : "Kein Vorzeichenwechsel";
      relations.push({
        key: `inflection:${x}`, kind: "inflection", topic: "curvature",
        prompt: `Hat ${f} ${place} eine Wendestelle?`,
        options: [
          { label: "Ja", statement: `Die Funktion ${f} hat ${place} eine Wendestelle.` },
          { label: "Nein", statement: `Die Funktion ${f} hat ${place} keine Wendestelle.` }
        ],
        correct: changesSign ? 0 : 1,
        calculationLatex: `\\text{${signChange} von } ${f}^{\\prime\\prime}`,
        note: order === 1
          ? `Achte darauf, ob der Graph von ${plotted} von steigend zu fallend wechselt oder umgekehrt.`
          : `Achte darauf, ob der Graph von ${plotted} die x-Achse kreuzt.`
      });
    }
  }
  return relations;
}

function intervalRelations(graph: FunctionGraph, order: RelatedOrder, includeIntegrals: boolean): Relation[] {
  const { polynomial, xTicks, functionName: f } = graph;
  const plottedLatex = `${f}^{${"\\prime".repeat(order)}}`;
  const related = order === 1 ? f : `${f}′`;
  const relatedLatex = order === 1 ? f : `${f}^{\\prime}`;
  const height = (x: number) => evaluatePolynomial(polynomial.coefficients, x);
  const critical = solvePolynomialForTarget(derivativeOfOrder(polynomial.coefficients, 1), 0);
  const turningPoints = critical.kind === "finite" ? critical.values : [];
  const center = -polynomial.coefficients[1] / (polynomial.degree * polynomial.coefficients[0]);
  const relations: Relation[] = [];

  xTicks.forEach((a, index) => {
    for (const b of xTicks.slice(index + 1)) {
      const interval = `[${a}; ${b}]`;
      const heights = [a, b, ...turningPoints.filter((x) => a < x && x < b)].map(height);
      const above = heights.every((y) => y >= 0);
      const below = heights.every((y) => y <= 0);
      const symmetric = includeIntegrals && polynomial.degree === 3 && a + b === 2 * center && height(center) === 0;
      relations.push({
        key: `monotonicity:${a}:${b}`, kind: "monotonicity", topic: "monotonicity",
        prompt: `Wie verläuft ${related} im Intervall ${interval}?`,
        options: [
          { label: "Streng monoton fallend", statement: `Die Funktion ${related} ist im Intervall ${interval} streng monoton fallend.` },
          { label: "Weder steigend noch fallend", statement: `Die Funktion ${related} ist im Intervall ${interval} weder streng monoton steigend noch streng monoton fallend.` },
          { label: "Streng monoton steigend", statement: `Die Funktion ${related} ist im Intervall ${interval} streng monoton steigend.` }
        ],
        correct: above ? 2 : below ? 0 : 1,
        calculationLatex: above || below
          ? `${plottedLatex}(x)${above ? "\\geq" : "\\leq"}0,\\quad x\\in${interval}`
          : `\\min ${plottedLatex}<0<\\max ${plottedLatex}`,
        note: above || below
          ? "Einzelne waagrechte Tangenten ändern die strenge Monotonie hier nicht."
          : "Der gezeigte Graph liegt im Intervall teils oberhalb und teils unterhalb der x-Achse."
      });
      if (!above && !below && !symmetric) continue;
      const change = integrateInterval(polynomial, a, b);
      relations.push({
        key: `height:${a}:${b}`, kind: "height", topic: "height",
        prompt: `Wie liegt der Graph von ${related} bei x = ${b} im Vergleich zu x = ${a}?`,
        options: [
          { label: "Tiefer", statement: `Es gilt ${related}(${b}) < ${related}(${a}).` },
          { label: "Gleich hoch", statement: `Es gilt ${related}(${b}) = ${related}(${a}).` },
          { label: "Höher", statement: `Es gilt ${related}(${b}) > ${related}(${a}).` }
        ],
        correct: Math.sign(change) + 1,
        calculationLatex: includeIntegrals
          ? `${relatedLatex}(${b})-${relatedLatex}(${a})=\\int_{${a}}^{${b}}${plottedLatex}(x)\\,dx${signRelation(change)}0`
          : `${relatedLatex}(${b})${signRelation(change)}${relatedLatex}(${a})`,
        note: above ? `Der Graph von ${related} steigt in diesem Intervall.`
          : below ? `Der Graph von ${related} fällt in diesem Intervall.`
          : "Die Flächen oberhalb und unterhalb der Achse heben sich durch Symmetrie auf."
      });
    }
  });
  return relations;
}

export function generateGraphRelationQuestions(
  graph: FunctionGraph, order: RelatedOrder, settings: GraphSettings, random: RandomSource,
  completed: readonly GraphQuestion[], standaloneCount: number, statementCount: number
): GraphQuestion[] {
  const pool = shuffled([
    ...positionRelations(graph, order, settings.terminologyLevel),
    ...intervalRelations(graph, order, settings.includeIntegralQuestions === true)
  ], random);
  const used = new Set(completed.flatMap((question) => question.relationKeys ?? []));
  const fresh = (group: Relation["kind"]): Relation | undefined =>
    pool.find((relation) => relation.kind === group && !used.has(relation.key));
  const groups = [...new Set(pool.map(({ kind }) => kind))];
  const questions: GraphQuestion[] = [];
  const preferred: Relation["kind"][] = order === 1
    ? ["second-derivative", "curvature", "height", "direction"]
    : ["curvature", "height", "direction"];
  const priority = preferred.filter((group) => !completed.some((question) => question.type === "graph-relation"
    && question.relationKeys?.some((key) => key.startsWith(`${group}:`))));
  const standaloneGroups = [...priority, ...shuffled(groups.filter((group) => !priority.includes(group)), random)];
  for (let index = 0; index < standaloneCount; index += 1) {
    const group = standaloneGroups[index % standaloneGroups.length];
    const relation = fresh(group) ?? pool.find(({ key }) => !used.has(key))!;
    used.add(relation.key);
    const labels = relation.options.map((option) => option.label);
    questions.push({
      type: "graph-relation", prompt: relation.prompt, answers: [relation.correct], answerTolerance: 0,
      answerLabels: labels, calculationLatex: relation.calculationLatex, calculationNote: relation.note,
      relationKeys: [relation.key],
      presentation: { kind: "multiple-choice", choices: labels.map((_, option) => option), labels }
    });
  }

  const statements: GraphQuestion[] = [];
  for (let index = 0; index < statementCount; index += 1) {
    const second = order === 1 ? fresh("second-derivative") : undefined;
    const selected = [
      ...(second ? [second] : []),
      ...shuffled(groups.filter((group) => group !== second?.kind), random).flatMap((group) => fresh(group) ?? [])
    ].slice(0, 5);
    if (selected.length < 5) {
      const selectedKeys = new Set(selected.map(({ key }) => key));
      selected.push(...pool.filter(({ key }) => !used.has(key) && !selectedKeys.has(key)).slice(0, 5 - selected.length));
    }
    const choices: StatementAnswer[] = shuffled(selected, random).map((relation) => {
      used.add(relation.key);
      const option = random() < 0.5
        ? relation.correct
        : randomItem(relation.options.map((_, optionIndex) => optionIndex)
          .filter((optionIndex) => optionIndex !== relation.correct), random);
      return {
        id: relation.key, topic: relation.topic, text: relation.options[option].statement,
        correct: option === relation.correct, calculationLatex: relation.calculationLatex, calculationNote: relation.note
      };
    });
    statements.push({
      type: "statements", prompt: STATEMENT_PROMPT, answers: [], calculationLatex: "",
      relationKeys: selected.map((relation) => relation.key),
      presentation: { kind: "statements", topic: "mixed", prompt: STATEMENT_PROMPT, choices }
    });
  }

  return [...questions, ...statements];
}
