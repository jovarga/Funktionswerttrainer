import katex from "katex";
import {
  ChartSpline,
  ChartLine,
  TrendingUp,
  Gauge,
  Shuffle,
  ClipboardCheck,
  Layers,
  createElement as createLucideElement
} from "lucide";
import "katex/dist/katex.min.css";
import "./styles.css";
import {
  DEFAULT_EXERCISE_SETTINGS,
  generateExercise,
  regenerateRemainingQuestions,
  type ExerciseSettings,
  type FunctionQuestion
} from "./exercise";
import { formatPolynomialLatex, formatPolynomialText } from "./polynomial";
import { formatCalculationPathLatex } from "./resultFormatting";
import { generateEconomicsFunctions } from "./economics";
import { generateEconomicsQuestions } from "./economicsExercise";
import { createQuestionUi, type SubmittedAnswer } from "./questionUi";
import { generateThermalExpansionExercise } from "./advancedExercises";
import { formatNumber } from "./answers";
import { generateFunctionGraph, generateGraphQuestions, nextGraphDerivativeOrder } from "./graphExercise";
import { drawFunctionGraph, graphSymbol } from "./graphPlot";
import {
  createAnswerPresentations,
  type AnswerInputMode,
  type AnswerPresentation
} from "./multipleChoice";

const formula = document.querySelector<HTMLElement>("#formula");
const questionFlow = document.querySelector<HTMLElement>("#question-flow");
const progress = document.querySelector<HTMLElement>("#progress");
const answerStatus = document.querySelector<HTMLElement>("#answer-status");
const newFunction = document.querySelector<HTMLButtonElement>("#new-function");
const newGraph = document.querySelector<HTMLButtonElement>("#new-graph");
const graphCanvas = document.querySelector<HTMLCanvasElement>("#function-graph")!;
const graphLabelSymbol = document.querySelector<HTMLElement>("#graph-symbol")!;
const graphReference = document.querySelector<HTMLElement>("#graph-reference")!;
const newEconomicsFunctions = document.querySelector<HTMLButtonElement>("#new-economics-functions");
const newAdvancedExercise = document.querySelector<HTMLButtonElement>("#new-advanced-exercise");
const settingsButton = document.querySelector<HTMLButtonElement>("#settings-button");
const graphSettingsButton = document.querySelector<HTMLButtonElement>("#graph-settings-button");
const settingsDialog = document.querySelector<HTMLDialogElement>("#settings-dialog");
const settingsClose = document.querySelector<HTMLButtonElement>("#settings-close");
const terminologyInputs = document.querySelectorAll<HTMLInputElement>("input[name='terminology-level']");
const levelControl = document.querySelector<HTMLElement>("#level-control");
const showCalculationPaths = document.querySelector<HTMLInputElement>("#show-calculation-paths");
const includeChangeQuestions = document.querySelector<HTMLInputElement>("#include-change-questions");
const includeIntegralQuestions = document.querySelector<HTMLInputElement>("#include-integral-questions");
const integralQuestionsLabel = document.querySelector<HTMLElement>("#integral-questions-label");
const answerInputMode = document.querySelector<HTMLSelectElement>("#answer-input-mode");
const answerInputModeLabel = document.querySelector<HTMLElement>("#answer-input-mode-label");
const SETTINGS_STORAGE_KEY = "funktionswerttrainer-settings";
const exerciseTabs = document.querySelectorAll<HTMLButtonElement>(".exercise-tab");
let formulaFitFrame = 0;

function selectExerciseTab(selectedTab: HTMLButtonElement): void {
  exerciseTabs.forEach((tab) => {
    const selected = tab === selectedTab;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    const panelId = tab.getAttribute("aria-controls");
    const panel = panelId ? document.getElementById(panelId) : null;
    if (panel) panel.hidden = !selected;
  });
  fitFormulaToPanel();
}

type AppSettings = ExerciseSettings & {
  showCalculationPaths: boolean;
  answerInputMode: AnswerInputMode;
};

const DEFAULT_APP_SETTINGS: AppSettings = {
  ...DEFAULT_EXERCISE_SETTINGS,
  showCalculationPaths: true,
  answerInputMode: "text"
};

function loadSettings(): AppSettings {
  try {
    const stored = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) ?? "null") as Partial<AppSettings> | null;
    const terminologyLevel = stored?.terminologyLevel;
    return {
      terminologyLevel: terminologyLevel === 1 || terminologyLevel === 2 || terminologyLevel === 3
        ? terminologyLevel
        : DEFAULT_APP_SETTINGS.terminologyLevel,
      includeChangeQuestions: typeof stored?.includeChangeQuestions === "boolean"
        ? stored.includeChangeQuestions
        : DEFAULT_APP_SETTINGS.includeChangeQuestions,
      includeIntegralQuestions: stored?.includeIntegralQuestions === true,
      showCalculationPaths: typeof stored?.showCalculationPaths === "boolean"
        ? stored.showCalculationPaths
        : DEFAULT_APP_SETTINGS.showCalculationPaths,
      answerInputMode: (stored as { answerInputMode?: string } | null)?.answerInputMode === "statements"
        ? "multiple-choice"
        : stored?.answerInputMode === "multiple-choice" || stored?.answerInputMode === "mixed"
        ? stored.answerInputMode
        : "text"
    };
  } catch {
    return { ...DEFAULT_APP_SETTINGS };
  }
}

function saveSettings(): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // The app remains usable when browser storage is unavailable.
  }
}

let settings = loadSettings();
let exercise = generateExercise(Math.random, undefined, settings);
let functionGraph = generateFunctionGraph();
let graphQuestions = generateGraphQuestions(functionGraph, settings);
let economicsFunctions = generateEconomicsFunctions();
let economicsQuestions = generateEconomicsQuestions(economicsFunctions);
let advancedExercise = generateThermalExpansionExercise();

function updateLevelControl(): void {
  if (levelControl) levelControl.dataset.level = String(settings.terminologyLevel);
}

const submittedAnswers: SubmittedAnswer[] = [];
const graphSubmittedAnswers: SubmittedAnswer[] = [];
const economicsSubmittedAnswers: SubmittedAnswer[] = [];
const advancedSubmittedAnswers: SubmittedAnswer[] = [];
let functionPresentations = new WeakMap<FunctionQuestion, AnswerPresentation>();

function prepareFunctionPresentations(): void {
  const remaining = exercise.questions.slice(submittedAnswers.length);
  const presentations = createAnswerPresentations(remaining, settings.answerInputMode, Math.random, { ...exercise, ...settings });
  remaining.forEach((question, index) => functionPresentations.set(question, presentations[index]));
}

function renderAdvancedStatement(): void {
  const element = document.getElementById("thermal-formula");
  if (element) katex.render(advancedExercise.formulaLatex, element, {
    throwOnError: false,
    output: "htmlAndMathml"
  });
}

function startNewAdvancedExercise(): void {
  advancedExercise = generateThermalExpansionExercise(Math.random, advancedExercise);
  advancedSubmittedAnswers.splice(0);
  renderAdvancedStatement();
  advancedQuestionUi.render(true);
}

function startNewEconomicsExercise(): void {
  economicsFunctions = generateEconomicsFunctions(Math.random, economicsFunctions);
  economicsQuestions = generateEconomicsQuestions(economicsFunctions);
  economicsSubmittedAnswers.splice(0);
  renderEconomicsFormulas();
  economicsQuestionUi.render(true);
}

function startNewExercise(shouldFocus = true): void {
  const previousPolynomial = exercise.polynomial;
  submittedAnswers.splice(0);
  exercise = generateExercise(Math.random, previousPolynomial, settings);
  if (answerStatus) answerStatus.textContent = "";
  renderFormula();
  renderQuestions(shouldFocus);
}

function renderGraph(): void {
  const { functionName, derivativeOrder } = functionGraph;
  const symbol = `${graphSymbol(functionName, derivativeOrder)}(x)`;
  katex.render(`${graphSymbol(functionName, derivativeOrder, true)}(x)`, graphLabelSymbol, { output: "htmlAndMathml" });
  graphReference.hidden = derivativeOrder !== -1;
  if (!graphReference.hidden) {
    katex.render(`\\text{Dabei gilt } ${graphSymbol(functionName, -1)}^{\\prime}=${functionName}`,
      graphReference, { output: "htmlAndMathml" });
  }
  graphCanvas.setAttribute("aria-label", `Graph von ${symbol} mit beschrifteter x- und y-Achse`);
  drawFunctionGraph(graphCanvas, functionGraph);
}

function refreshGraphQuestions(shouldFocus = false): void {
  graphQuestions = generateGraphQuestions(functionGraph, settings, Math.random,
    graphQuestions.slice(0, graphSubmittedAnswers.length));
  graphQuestionUi.render(shouldFocus);
}

function startNewGraph(): void {
  functionGraph = generateFunctionGraph(Math.random, functionGraph, nextGraphDerivativeOrder(functionGraph.derivativeOrder));
  graphSubmittedAnswers.splice(0);
  renderGraph();
  refreshGraphQuestions(true);
}

function renderFormula(): void {
  if (!formula) return;

  formula.style.removeProperty("font-size");
  const { polynomial, functionName, argumentName } = exercise;
  const polynomialLatex = formatPolynomialLatex(polynomial.coefficients, argumentName);
  katex.render(`${functionName}(${argumentName}) = ${polynomialLatex}`, formula, {
    throwOnError: false,
    output: "htmlAndMathml"
  });
  formula.setAttribute(
    "aria-label",
    `${functionName} von ${argumentName} ist gleich ${formatPolynomialText(polynomial.coefficients, argumentName)}`
  );
  fitFormulaToPanel();
}

function renderEconomicsFormulas(): void {
  const formulas = [
    { id: "cost-formula", symbol: "K", coefficients: economicsFunctions.costCoefficients },
    { id: "price-formula", symbol: "p", coefficients: economicsFunctions.priceCoefficients }
  ];
  formulas.forEach(({ id, symbol, coefficients }) => {
    const element = document.getElementById(id);
    if (!element) return;
    katex.render(`${symbol}(x) = ${formatPolynomialLatex(coefficients)}`, element, {
      throwOnError: false,
      output: "htmlAndMathml"
    });
    element.setAttribute("aria-label", `${symbol} von x ist gleich ${formatPolynomialText(coefficients)}`);
  });
  const domain = document.getElementById("economics-domain");
  if (domain) katex.render(`\\text{mit }x\\in[0,${formatNumber(economicsFunctions.domainUpperBound)}]`, domain, {
    throwOnError: false,
    output: "htmlAndMathml"
  });
  fitFormulaToPanel();
}

function fitFormulaToPanel(): void {
  cancelAnimationFrame(formulaFitFrame);
  const formulas = document.querySelectorAll<HTMLElement>(".formula");
  formulas.forEach((element) => {
    element.style.removeProperty("font-size");
    element.style.removeProperty("white-space");
  });
  formulaFitFrame = requestAnimationFrame(() => {
    formulas.forEach((element) => {
      const renderedFormula = element.querySelector<HTMLElement>(".katex");
      if (!renderedFormula || element.clientWidth === 0) return;

      const renderedWidth = renderedFormula.getBoundingClientRect().width;
      if (renderedWidth <= element.clientWidth) return;

      const baseSize = Number.parseFloat(getComputedStyle(element).fontSize);
      const fittedSize = baseSize * (element.clientWidth / renderedWidth) * 0.97;
      element.style.fontSize = `${Math.max(14, fittedSize)}px`;
      if (fittedSize < 14) element.style.whiteSpace = "normal";
    });
    document.querySelectorAll<HTMLElement>(".economics-functions").forEach((group) => {
      const pairedFormulas = [...group.querySelectorAll<HTMLElement>(".formula")];
      if (group.clientWidth === 0 || !pairedFormulas.length) return;
      const sharedSize = Math.min(...pairedFormulas.map((element) => (
        Number.parseFloat(getComputedStyle(element).fontSize)
      )));
      pairedFormulas.forEach((element) => {
        element.style.fontSize = `${sharedSize}px`;
      });
    });
  });
}

const functionQuestionUi = createQuestionUi({
  flow: questionFlow!,
  progress: progress!,
  status: answerStatus!,
  headingId: "question-heading",
  answerIdPrefix: "answer",
  submittedAnswers,
  getQuestions: () => exercise.questions,
  calculationPath: (question) => formatCalculationPathLatex(question, exercise.functionName, exercise.argumentName),
  showCalculationPaths: () => settings.showCalculationPaths,
  onRestart: () => startNewExercise(),
  answerPresentation: (question) => functionPresentations.get(question) ?? { kind: "text" }
});

const graphQuestionUi = createQuestionUi({
  flow: document.querySelector<HTMLElement>("#graph-question-flow")!,
  progress: document.querySelector<HTMLElement>("#graph-progress")!,
  status: document.querySelector<HTMLElement>("#graph-answer-status")!,
  headingId: "graph-question-heading",
  answerIdPrefix: "graph-answer",
  submittedAnswers: graphSubmittedAnswers,
  getQuestions: () => graphQuestions,
  calculationPath: (question) => question.calculationLatex,
  calculationNote: (question) => question.calculationNote,
  showCalculationPaths: () => settings.showCalculationPaths,
  onRestart: startNewGraph,
  restartLabel: "Nächster Graph",
  answerPresentation: (question) => question.presentation,
  explicitNoSolution: true,
  focusHeadingOnAdvance: true
});

const economicsQuestionUi = createQuestionUi({
  flow: document.querySelector<HTMLElement>("#economics-question-flow")!,
  progress: document.querySelector<HTMLElement>("#economics-progress")!,
  status: document.querySelector<HTMLElement>("#economics-answer-status")!,
  headingId: "economics-question-heading",
  answerIdPrefix: "economics-answer",
  submittedAnswers: economicsSubmittedAnswers,
  getQuestions: () => economicsQuestions,
  calculationPath: (question) => question.calculationLatex,
  showCalculationPaths: () => true,
  onRestart: startNewEconomicsExercise
});

const advancedQuestionUi = createQuestionUi({
  flow: document.querySelector<HTMLElement>("#advanced-question-flow")!,
  progress: document.querySelector<HTMLElement>("#advanced-progress")!,
  status: document.querySelector<HTMLElement>("#advanced-answer-status")!,
  headingId: "advanced-question-heading",
  answerIdPrefix: "advanced-answer",
  submittedAnswers: advancedSubmittedAnswers,
  getQuestions: () => advancedExercise.questions,
  calculationPath: (question) => question.calculationLatex,
  showCalculationPaths: () => true,
  onRestart: startNewAdvancedExercise,
  restartLabel: "Nächste Aufgabe"
});

function renderQuestions(shouldFocus = false): void {
  if (exercise.questions.slice(submittedAnswers.length).some((question) => !functionPresentations.has(question))) {
    prepareFunctionPresentations();
  }
  functionQuestionUi.render(shouldFocus);
}

function refreshFunctionRounds(): void {
  exercise = regenerateRemainingQuestions(exercise, submittedAnswers.length, settings);
  renderQuestions();
  refreshGraphQuestions();
}

renderEconomicsFormulas();
renderFormula();
renderQuestions();
renderGraph();
graphQuestionUi.render();
new ResizeObserver(() => drawFunctionGraph(graphCanvas, functionGraph)).observe(graphCanvas);
economicsQuestionUi.render();
renderAdvancedStatement();
advancedQuestionUi.render();
updateLevelControl();
const exerciseIcons = {
  functions: ChartSpline,
  graphs: ChartLine,
  economics: TrendingUp,
  motion: Gauge,
  mixed: Shuffle,
  advanced: Layers,
  exam: ClipboardCheck
};
document.querySelectorAll<HTMLElement>("[data-exercise-icon]").forEach((container) => {
  const icon = exerciseIcons[container.dataset.exerciseIcon as keyof typeof exerciseIcons];
  container.append(createLucideElement(icon, { "aria-hidden": "true", focusable: "false" }));
});
newFunction?.addEventListener("click", () => startNewExercise());
newGraph?.addEventListener("click", startNewGraph);
newEconomicsFunctions?.addEventListener("click", startNewEconomicsExercise);
newAdvancedExercise?.addEventListener("click", startNewAdvancedExercise);
exerciseTabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectExerciseTab(tab));
  tab.addEventListener("keydown", (event) => {
    let nextIndex: number;
    if (event.key === "ArrowDown") nextIndex = (index + 1) % exerciseTabs.length;
    else if (event.key === "ArrowUp") nextIndex = (index - 1 + exerciseTabs.length) % exerciseTabs.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = exerciseTabs.length - 1;
    else return;
    event.preventDefault();
    const nextTab = exerciseTabs[nextIndex];
    selectExerciseTab(nextTab);
    nextTab.focus();
  });
});
terminologyInputs.forEach((input) => {
  input.checked = Number(input.value) === settings.terminologyLevel;
  input.addEventListener("change", () => {
    if (!input.checked) return;
    settings = { ...settings, terminologyLevel: Number(input.value) as 1 | 2 | 3 };
    updateLevelControl();
    saveSettings();
    refreshFunctionRounds();
  });
});
if (showCalculationPaths) {
  showCalculationPaths.checked = settings.showCalculationPaths;
  showCalculationPaths.addEventListener("change", () => {
    settings = { ...settings, showCalculationPaths: showCalculationPaths.checked };
    saveSettings();
    renderQuestions();
    graphQuestionUi.render();
  });
}
if (includeChangeQuestions) {
  includeChangeQuestions.checked = settings.includeChangeQuestions;
  includeChangeQuestions.addEventListener("change", () => {
    settings = { ...settings, includeChangeQuestions: includeChangeQuestions.checked };
    saveSettings();
    refreshFunctionRounds();
  });
}
if (includeIntegralQuestions) {
  includeIntegralQuestions.checked = settings.includeIntegralQuestions === true;
  includeIntegralQuestions.addEventListener("change", () => {
    settings = { ...settings, includeIntegralQuestions: includeIntegralQuestions.checked };
    saveSettings();
    refreshFunctionRounds();
  });
}
if (answerInputMode) {
  answerInputMode.value = settings.answerInputMode;
  answerInputMode.addEventListener("change", () => {
    const value = answerInputMode.value;
    if (value !== "text" && value !== "multiple-choice" && value !== "mixed") return;
    settings = { ...settings, answerInputMode: value };
    saveSettings();
    functionPresentations = new WeakMap();
    renderQuestions();
    refreshGraphQuestions();
  });
}
function openSettings(graphMode: boolean): void {
  if (answerInputModeLabel) {
    answerInputModeLabel.textContent = graphMode ? "Antwortformat der Einzelfragen" : "Antwortformat";
  }
  if (integralQuestionsLabel) integralQuestionsLabel.textContent = graphMode
    ? "Bestimmtes Integral und Stammfunktion" : "Integral und Flächeninhalt";
  if (answerInputMode) {
    answerInputMode.options[0].text = graphMode ? "Eingabefelder, wo möglich" : "Nur Eingabefelder";
    answerInputMode.options[2].text = graphMode ? "Gemischt" : "Gemischt (50/50)";
  }
  settingsDialog?.showModal();
}
settingsButton?.addEventListener("click", () => openSettings(false));
graphSettingsButton?.addEventListener("click", () => openSettings(true));
settingsClose?.addEventListener("click", () => settingsDialog?.close());
settingsDialog?.addEventListener("click", (event) => {
  if (event.target !== settingsDialog) return;
  const bounds = settingsDialog.getBoundingClientRect();
  if (
    event.clientX < bounds.left || event.clientX > bounds.right ||
    event.clientY < bounds.top || event.clientY > bounds.bottom
  ) {
    settingsDialog.close();
  }
});
window.addEventListener("resize", fitFormulaToPanel);
void document.fonts.ready.then(fitFormulaToPanel);
