import katex from "katex";
import "katex/dist/katex.min.css";
import "./styles.css";
import {
  answerSetsMatch,
  formatAnswerSet,
  parseAnswerNumber,
  uniqueSorted
} from "./answers";
import {
  DEFAULT_EXERCISE_SETTINGS,
  generateExercise,
  regenerateRemainingQuestions,
  type ExerciseSettings,
  type FunctionQuestion
} from "./exercise";
import { formatPolynomialLatex, formatPolynomialText } from "./polynomial";
import { formatCalculationPathLatex } from "./resultFormatting";

const formula = document.querySelector<HTMLElement>("#formula");
const questionFlow = document.querySelector<HTMLElement>("#question-flow");
const progress = document.querySelector<HTMLElement>("#progress");
const answerStatus = document.querySelector<HTMLElement>("#answer-status");
const newFunction = document.querySelector<HTMLButtonElement>("#new-function");
const settingsButton = document.querySelector<HTMLButtonElement>("#settings-button");
const settingsDialog = document.querySelector<HTMLDialogElement>("#settings-dialog");
const settingsClose = document.querySelector<HTMLButtonElement>("#settings-close");
const terminologyInputs = document.querySelectorAll<HTMLInputElement>("input[name='terminology-level']");
const levelControl = document.querySelector<HTMLElement>("#level-control");
const showCalculationPaths = document.querySelector<HTMLInputElement>("#show-calculation-paths");
const includeChangeQuestions = document.querySelector<HTMLInputElement>("#include-change-questions");
const SETTINGS_STORAGE_KEY = "funktionswerttrainer-settings";
let formulaFitFrame = 0;

type AppSettings = ExerciseSettings & {
  showCalculationPaths: boolean;
};

const DEFAULT_APP_SETTINGS: AppSettings = {
  ...DEFAULT_EXERCISE_SETTINGS,
  showCalculationPaths: true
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
      showCalculationPaths: typeof stored?.showCalculationPaths === "boolean"
        ? stored.showCalculationPaths
        : DEFAULT_APP_SETTINGS.showCalculationPaths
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

function updateLevelControl(): void {
  if (levelControl) levelControl.dataset.level = String(settings.terminologyLevel);
}

type SubmittedAnswer = {
  displayValue: string;
  correct: boolean;
};

const submittedAnswers: SubmittedAnswer[] = [];

function startNewExercise(shouldFocus = true): void {
  const previousPolynomial = exercise.polynomial;
  submittedAnswers.splice(0);
  exercise = generateExercise(Math.random, previousPolynomial, settings);
  if (answerStatus) answerStatus.textContent = "";
  renderFormula();
  renderQuestions(shouldFocus);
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

function fitFormulaToPanel(): void {
  if (!formula) return;

  cancelAnimationFrame(formulaFitFrame);
  formula.style.removeProperty("font-size");
  formulaFitFrame = requestAnimationFrame(() => {
    const renderedFormula = formula.querySelector<HTMLElement>(".katex");
    if (!renderedFormula) return;

    const renderedWidth = renderedFormula.getBoundingClientRect().width;
    if (renderedWidth <= formula.clientWidth) return;

    const baseSize = Number.parseFloat(getComputedStyle(formula).fontSize);
    const fittedSize = baseSize * (formula.clientWidth / renderedWidth) * 0.97;
    formula.style.fontSize = `${Math.max(14, fittedSize)}px`;
  });
}

function createElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function renderCompletedQuestion(
  question: FunctionQuestion,
  submittedAnswer: SubmittedAnswer,
  index: number
): HTMLLIElement {
  const item = createElement(
    "li",
    `result ${submittedAnswer.correct ? "result--correct" : "result--wrong"}`
  );
  const status = createElement("span", "result__status", submittedAnswer.correct ? "✓" : "×");
  status.setAttribute("aria-hidden", "true");

  const content = createElement("div", "result__content");
  const prompt = createElement("p", "result__question", `${index + 1}. ${question.prompt}`);
  const detail = createElement(
    "p",
    "result__detail",
    `Deine Antwort: ${submittedAnswer.displayValue} · Richtig: ${formatAnswerSet(question.answers)}`
  );
  const calculation = createElement(
    "p",
    "result__calculation"
  );
  calculation.append(createElement("span", "result__calculation-label", "Rechenweg: "));
  const calculationMath = createElement("span", "result__calculation-math");
  katex.render(
    formatCalculationPathLatex(question, exercise.functionName, exercise.argumentName),
    calculationMath,
    { throwOnError: false, output: "htmlAndMathml" }
  );
  calculation.append(calculationMath);
  content.append(prompt, detail);
  if (settings.showCalculationPaths) content.append(calculation);

  const accessibleStatus = createElement(
    "span",
    "visually-hidden",
    submittedAnswer.correct
      ? `Richtig beantwortet. Der richtige Wert ist ${formatAnswerSet(question.answers)}.`
      : `Falsch beantwortet. Richtig ist: ${formatAnswerSet(question.answers)}.`
  );
  item.append(status, content, accessibleStatus);
  return item;
}

function renderCurrentQuestion(question: FunctionQuestion, index: number): HTMLElement {
  const article = createElement("article", "current-question");
  const number = createElement("p", "question-number", `Frage ${index + 1}`);
  const heading = createElement("h1", undefined, question.prompt);
  heading.id = "question-heading";

  const form = createElement("form", "answer-form");
  form.noValidate = true;
  const label = createElement("label", undefined, "Deine Antwort");
  label.htmlFor = "answer-0";
  const inputsContainer = createElement("div", "answer-inputs");
  const inputRows: Array<{ row: HTMLDivElement; input: HTMLInputElement; remove: HTMLButtonElement }> = [];

  const tools = createElement("div", "answer-tools");
  const addButton = createElement("button", "icon-button add-answer", "+");
  addButton.type = "button";
  addButton.title = "Weiteres Eingabefeld hinzufügen";
  addButton.setAttribute("aria-label", addButton.title);

  const noSolutionLabel = createElement("label", "no-solution");
  const noSolution = createElement("input");
  noSolution.type = "checkbox";
  noSolution.name = "no-solution";
  const noSolutionText = createElement("span", undefined, "Keine Lösung");
  noSolutionLabel.append(noSolution, noSolutionText);
  tools.append(addButton, noSolutionLabel);

  function updateInputRows(): void {
    const disabled = noSolution.checked;
    inputsContainer.classList.toggle("answer-inputs--disabled", disabled);
    addButton.disabled = disabled;
    inputRows.forEach(({ input, remove }, rowIndex) => {
      input.disabled = disabled;
      input.required = !disabled;
      input.setAttribute("aria-label", `Antwort ${rowIndex + 1}`);
      remove.hidden = inputRows.length === 1;
      remove.disabled = disabled;
      remove.parentElement?.classList.toggle("answer-row--removable", inputRows.length > 1);
    });
  }

  function addInput(): void {
    const row = createElement("div", "answer-row");
    const input = createElement("input");
    input.id = `answer-${inputRows.length}`;
    input.name = "answer";
    input.type = "text";
    input.inputMode = "decimal";
    input.autocomplete = "off";
    input.addEventListener("input", () => input.setCustomValidity(""));

    const remove = createElement("button", "icon-button remove-answer", "×");
    remove.type = "button";
    remove.title = "Eingabefeld entfernen";
    remove.setAttribute("aria-label", remove.title);
    remove.addEventListener("click", () => {
      const rowIndex = inputRows.findIndex((entry) => entry.row === row);
      if (rowIndex === -1 || inputRows.length === 1) return;
      inputRows.splice(rowIndex, 1);
      row.remove();
      updateInputRows();
      inputRows[Math.min(rowIndex, inputRows.length - 1)].input.focus();
    });

    row.append(input, remove);
    inputRows.push({ row, input, remove });
    inputsContainer.append(row);
    updateInputRows();
    if (inputRows.length > 1) input.focus();
  }

  addButton.addEventListener("click", addInput);
  noSolution.addEventListener("change", () => {
    updateInputRows();
    if (!noSolution.checked) inputRows[0].input.focus();
  });
  addInput();

  const submitButton = createElement("button", "submit-answer", "Antwort prüfen");
  submitButton.type = "submit";
  form.append(label, inputsContainer, tools, submitButton);
  form.addEventListener("submit", (event) => {
    event.preventDefault();

    let submittedValues: number[] = [];
    if (!noSolution.checked) {
      for (const { input } of inputRows) {
        const parsedValue = parseAnswerNumber(input.value);
        if (parsedValue === null) {
          input.setCustomValidity("Bitte gib eine Zahl mit Dezimalpunkt ein.");
          input.reportValidity();
          return;
        }
        input.setCustomValidity("");
        submittedValues.push(parsedValue);
      }
      submittedValues = uniqueSorted(submittedValues);
    }

    const displayValue = noSolution.checked ? "Keine Lösung" : formatAnswerSet(submittedValues);
    submittedAnswers.push({
      displayValue,
      correct: answerSetsMatch(question.answers, submittedValues)
    });
    renderQuestions(true);
  });

  article.append(number, heading, form);
  return article;
}

function renderCompletion(): HTMLElement {
  const correctAnswers = submittedAnswers.filter((answer) => answer.correct).length;
  const completion = createElement("div", "completion");
  const eyebrow = createElement("p", "question-number", "Abgeschlossen");
  const heading = createElement("h1", undefined, "Geschafft.");
  heading.id = "question-heading";
  const summary = createElement(
    "p",
    "completion__summary",
    `${correctAnswers} von ${exercise.questions.length} Antworten richtig.`
  );
  const restart = createElement("button", "button--secondary", "Nächste Funktion");
  restart.type = "button";
  restart.addEventListener("click", () => startNewExercise());
  completion.append(eyebrow, heading, summary, restart);
  return completion;
}

function renderQuestions(shouldFocus = false): void {
  if (!questionFlow || !progress) return;

  questionFlow.replaceChildren();
  const results = createElement("ol", "results");
  submittedAnswers.forEach((answer, index) => {
    results.append(renderCompletedQuestion(exercise.questions[index], answer, index));
  });
  if (submittedAnswers.length) questionFlow.append(results);

  if (submittedAnswers.length < exercise.questions.length) {
    questionFlow.append(
      renderCurrentQuestion(exercise.questions[submittedAnswers.length], submittedAnswers.length)
    );
    progress.textContent = `${submittedAnswers.length + 1} von ${exercise.questions.length}`;
    if (answerStatus && submittedAnswers.length) {
      const latest = submittedAnswers.at(-1);
      const previousQuestion = exercise.questions[submittedAnswers.length - 1];
      answerStatus.textContent = latest?.correct
        ? "Richtig. Die nächste Frage ist bereit."
        : `Nicht richtig. Richtig ist: ${formatAnswerSet(previousQuestion.answers)}. Die nächste Frage ist bereit.`;
    }
  } else {
    questionFlow.append(renderCompletion());
    progress.textContent = `${exercise.questions.length} von ${exercise.questions.length}`;
    if (answerStatus) answerStatus.textContent = "Alle Fragen sind beantwortet.";
  }

  if (shouldFocus) {
    requestAnimationFrame(() => {
      questionFlow.querySelector<HTMLElement>("#answer-0, .button--secondary")?.focus();
    });
  }
}

renderFormula();
renderQuestions();
updateLevelControl();
newFunction?.addEventListener("click", () => startNewExercise());
terminologyInputs.forEach((input) => {
  input.checked = Number(input.value) === settings.terminologyLevel;
  input.addEventListener("change", () => {
    if (!input.checked) return;
    settings = { ...settings, terminologyLevel: Number(input.value) as 1 | 2 | 3 };
    updateLevelControl();
    saveSettings();
    exercise = regenerateRemainingQuestions(exercise, submittedAnswers.length, settings);
    renderQuestions();
  });
});
if (showCalculationPaths) {
  showCalculationPaths.checked = settings.showCalculationPaths;
  showCalculationPaths.addEventListener("change", () => {
    settings = { ...settings, showCalculationPaths: showCalculationPaths.checked };
    saveSettings();
    renderQuestions();
  });
}
if (includeChangeQuestions) {
  includeChangeQuestions.checked = settings.includeChangeQuestions;
  includeChangeQuestions.addEventListener("change", () => {
    settings = { ...settings, includeChangeQuestions: includeChangeQuestions.checked };
    saveSettings();
    exercise = regenerateRemainingQuestions(exercise, submittedAnswers.length, settings);
    renderQuestions();
  });
}
settingsButton?.addEventListener("click", () => settingsDialog?.showModal());
settingsClose?.addEventListener("click", () => settingsDialog?.close());
window.addEventListener("resize", fitFormulaToPanel);
void document.fonts.ready.then(fitFormulaToPanel);
