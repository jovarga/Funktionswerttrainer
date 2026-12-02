import katex from "katex";
import { Check, X, createElement as createLucideElement } from "lucide";
import {
  ANSWER_TOLERANCE,
  answerSetsMatch,
  formatNumber,
  parseAnswerNumber,
  uniqueSorted
} from "./answers";
import type { AnswerPresentation } from "./multipleChoice";
import type { StatementAnswer } from "./statementQuestions";
import { drawFunctionGraph, type FunctionPlot } from "./graphPlot";
import {
  formatPolynomialAnswer, parsePolynomialAnswer, polynomialAnswerMatches, type PolynomialAnswer
} from "./polynomialAnswers";

export type DisplayQuestion = {
  prompt: string;
  answers: number[];
  formulaAnswer?: PolynomialAnswer;
  answerLabels?: Readonly<Record<number, string>>;
  answerKind?: "set" | "coordinate";
  coordinateLabels?: [string, string];
  partLabel?: string;
  decimalPlaces?: number;
  answerTolerance?: number;
};

export type SubmittedAnswer = {
  displayValue: string;
  correct: boolean;
  multipleChoice?: {
    choices: number[];
    selected: number[];
    labels?: string[];
    graphs?: FunctionPlot[];
    singleChoice?: boolean;
  };
  statements?: {
    prompt: string;
    choices: StatementAnswer[];
    selected: number[];
  };
  noSolutionSelected?: boolean;
};

type QuestionUiOptions<T extends DisplayQuestion> = {
  flow: HTMLElement;
  progress: HTMLElement;
  status: HTMLElement;
  headingId: string;
  answerIdPrefix: string;
  submittedAnswers: SubmittedAnswer[];
  getQuestions: () => readonly T[];
  calculationPath: (question: T) => string;
  calculationNote?: (question: T) => string | undefined;
  showCalculationPaths: () => boolean;
  onRestart: () => void;
  restartLabel?: string;
  answerPresentation?: (question: T) => AnswerPresentation;
  explicitNoSolution?: boolean;
  focusHeadingOnAdvance?: boolean;
};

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

type ChoiceGridOptions = {
  labels?: readonly { text: string; calculationLatex?: string; calculationNote?: string }[];
  statements?: boolean;
  graphs?: readonly FunctionPlot[];
  singleChoice?: boolean;
  observePlot?: (canvas: HTMLCanvasElement, plot: FunctionPlot) => void;
};

function createChoiceGrid(
  values: readonly number[],
  idPrefix: string,
  review?: { selected: readonly number[]; answers: readonly number[]; tolerance: number },
  { labels, statements, graphs, singleChoice, observePlot }: ChoiceGridOptions = {}
): { grid: HTMLDivElement; checkboxes: HTMLInputElement[] } {
  const grid = createElement("div", review ? "answer-choices result__choices" : "answer-choices");
  if (statements) grid.classList.add("answer-choices--statements");
  if (graphs) grid.classList.add("answer-choices--graphs");
  if (review) {
    grid.setAttribute("role", "group");
    grid.setAttribute("aria-label", "Deine Auswahl und richtige Antworten");
  }
  const checkboxes = values.map((value, index) => {
    const choice = createElement("label", "answer-choice");
    const checkbox = createElement("input");
    checkbox.id = `${idPrefix}-${index}`;
    checkbox.type = singleChoice ? "radio" : "checkbox";
    checkbox.name = review ? `${idPrefix}-submitted-choice` : "answer-choice";
    checkbox.value = String(value);
    const choiceText = labels?.[index].text ?? String(value);
    const content = createElement("span", "answer-choice__content", choiceText);
    choice.append(checkbox, content);
    if (graphs) {
      const canvas = createElement("canvas", "answer-choice__graph");
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", `Koordinatendiagramm zu ${choiceText}`);
      checkbox.setAttribute("aria-label", choiceText);
      choice.append(canvas);
      observePlot?.(canvas, graphs[index]);
    }
    if (review) {
      const selected = review.selected.includes(value);
      const correct = review.answers.some((answer) => Math.abs(answer - value) <= review.tolerance);
      choice.classList.add("answer-choice--review");
      choice.classList.toggle("answer-choice--chosen", selected);
      choice.classList.toggle("answer-choice--correct", correct);
      choice.classList.toggle("answer-choice--wrong", selected && !correct);
      checkbox.checked = selected;
      checkbox.disabled = true;
      checkbox.setAttribute("aria-label", `${choiceText}: ${selected ? "ausgewählt" : "nicht ausgewählt"}, ${correct ? "richtige Antwort" : "falsche Antwort"}`);
      const path = labels?.[index].calculationLatex;
      if (path) {
        const reason = createElement("span", "answer-choice__reason", "Rechenweg: ");
        const math = createElement("span");
        katex.render(path, math, { throwOnError: false, output: "htmlAndMathml" });
        reason.append(math);
        const note = labels?.[index].calculationNote;
        if (note) reason.append(createElement("span", "answer-choice__note", note));
        content.append(reason);
      }
      if (correct || selected) {
        const assessment = createElement("span", "answer-choice__assessment");
        assessment.title = correct ? "Richtige Antwort" : "Falsch ausgewählt";
        assessment.setAttribute("aria-hidden", "true");
        assessment.append(createLucideElement(correct ? Check : X, { "aria-hidden": "true", focusable: "false" }));
        choice.append(assessment);
      }
    }
    grid.append(choice);
    return checkbox;
  });
  return { grid, checkboxes };
}

export function formatQuestionAnswer(question: DisplayQuestion, values = question.answers): string {
  if (question.formulaAnswer) return formatPolynomialAnswer(question.formulaAnswer);
  if (question.answerLabels && values.length) return values.map((value) => question.answerLabels![value]).join("; ");
  const formattedValues = values.map((value) => question.decimalPlaces === undefined
    ? formatNumber(value)
    : value.toFixed(question.decimalPlaces).replace(/\.?0+$/, ""));
  return question.answerKind === "coordinate" && values.length === 2
    ? `(${formattedValues.join("|")})`
    : values.length ? formattedValues.join("; ") : "Keine Lösung";
}

function createNoSolutionControl(): { label: HTMLLabelElement; input: HTMLInputElement } {
  const label = createElement("label", "no-solution");
  const input = createElement("input");
  input.type = "checkbox";
  input.name = "no-solution";
  label.append(input, createElement("span", undefined, "Keine Lösung"));
  return { label, input };
}

export function questionAnswersMatch(question: DisplayQuestion, submitted: number[]): boolean {
  const tolerance = question.answerTolerance ?? ANSWER_TOLERANCE;
  return question.answerKind === "coordinate"
    ? submitted.length === 2 && question.answers.every((value, index) => (
      Math.abs(value - submitted[index]) <= tolerance
    ))
    : answerSetsMatch(question.answers, submitted, tolerance);
}

export function createQuestionUi<T extends DisplayQuestion>(options: QuestionUiOptions<T>): {
  render: (shouldFocus?: boolean) => void;
} {
  const { submittedAnswers, flow, progress, status } = options;
  const plots = new WeakMap<HTMLCanvasElement, FunctionPlot>();
  let plotObserver: ResizeObserver | undefined;

  function observePlot(canvas: HTMLCanvasElement, plot: FunctionPlot): void {
    plotObserver ??= new ResizeObserver((entries) => {
      for (const { target } of entries) {
        const element = target as HTMLCanvasElement;
        const model = plots.get(element);
        if (model) drawFunctionGraph(element, model, true);
      }
    });
    plots.set(canvas, plot);
    plotObserver.observe(canvas);
  }

  function renderCompletedQuestion(question: T, submitted: SubmittedAnswer, index: number): HTMLLIElement {
    const item = createElement("li", `result ${submitted.correct ? "result--correct" : "result--wrong"}`);
    const mark = createElement("span", "result__status", submitted.correct ? "✓" : "×");
    mark.setAttribute("aria-hidden", "true");
    const content = createElement("div", "result__content");
    const prompt = submitted.statements?.prompt ?? question.prompt;
    const heading = createElement("p", "result__question", `${index + 1}. ${prompt}`);
    heading.classList.toggle("result__question--multiline", prompt.includes("\n"));
    content.append(heading);
    if (submitted.statements) {
      const statements = submitted.statements;
      const correctIndices = statements.choices.flatMap((choice, choiceIndex) => choice.correct ? [choiceIndex] : []);
      const { grid } = createChoiceGrid(
        statements.choices.map((_, choiceIndex) => choiceIndex),
        `${options.answerIdPrefix}-review-${index}`,
        { selected: statements.selected, answers: correctIndices, tolerance: 0 },
        {
          statements: true,
          labels: statements.choices.map((choice) => ({
            text: choice.text,
            calculationLatex: options.showCalculationPaths() ? choice.calculationLatex : undefined,
            calculationNote: options.showCalculationPaths() ? choice.calculationNote : undefined
          }))
        }
      );
      content.append(grid);
      if (!options.explicitNoSolution && !correctIndices.length) content.append(createElement("p", "result__detail", "Keine der Aussagen ist richtig."));
    } else if (submitted.multipleChoice) {
      const { grid } = createChoiceGrid(
        submitted.multipleChoice.choices,
        `${options.answerIdPrefix}-review-${index}`,
        {
          selected: submitted.multipleChoice.selected,
          answers: question.answers,
          tolerance: question.answerTolerance ?? ANSWER_TOLERANCE
        },
        {
          labels: submitted.multipleChoice.labels?.map((text) => ({ text })),
          graphs: submitted.multipleChoice.graphs,
          singleChoice: submitted.multipleChoice.singleChoice,
          observePlot
        }
      );
      content.append(grid);
      if (!options.explicitNoSolution && !question.answers.length) content.append(createElement("p", "result__detail", "Richtig: Keine Lösung"));
    } else if (question.formulaAnswer) {
      content.append(createElement("p", "result__detail", `Deine Antwort: ${submitted.displayValue}`));
      const correctAnswer = createElement("p", "result__detail", "Richtig: ");
      const math = createElement("span");
      katex.render(formatPolynomialAnswer(question.formulaAnswer, true), math, { output: "htmlAndMathml" });
      correctAnswer.append(math);
      content.append(correctAnswer);
    } else {
      content.append(createElement("p", "result__detail", `Deine Antwort: ${submitted.displayValue} · Richtig: ${formatQuestionAnswer(question)}`));
    }
    if (submitted.noSolutionSelected !== undefined) {
      const { label, input } = createNoSolutionControl();
      const correct = submitted.statements
        ? !submitted.statements.choices.some((choice) => choice.correct)
        : !question.answers.length;
      input.checked = submitted.noSolutionSelected;
      input.disabled = true;
      label.classList.add("no-solution--review");
      label.classList.toggle("no-solution--correct", correct);
      label.classList.toggle("no-solution--wrong", input.checked && !correct);
      input.setAttribute("aria-label", `Keine Lösung: ${correct ? "richtig" : "falsch"}`);
      content.append(label);
    }
    if (options.showCalculationPaths() && !submitted.statements) {
      const calculation = createElement("p", "result__calculation");
      calculation.append(createElement("span", "result__calculation-label", "Rechenweg: "));
      const math = createElement("span", "result__calculation-math");
      katex.render(options.calculationPath(question), math, { throwOnError: false, output: "htmlAndMathml" });
      calculation.append(math);
      const note = options.calculationNote?.(question);
      if (note) calculation.append(createElement("span", "answer-choice__note", note));
      content.append(calculation);
    }
    const accessibleStatus = createElement("span", "visually-hidden", submitted.correct
      ? "Richtig beantwortet."
      : "Falsch beantwortet.");
    item.append(mark, content, accessibleStatus);
    return item;
  }

  function renderCurrentQuestion(question: T, index: number): HTMLElement {
    const coordinate = question.answerKind === "coordinate";
    const coordinateLabels = question.coordinateLabels ?? ["x", "y"];
    const article = createElement("article", "current-question");
    const heading = createElement("h1", undefined, question.prompt);
    heading.id = options.headingId;
    const form = createElement("form", "answer-form");
    form.noValidate = true;
    article.append(createElement("p", "question-number", question.partLabel ?? `Frage ${index + 1}`), heading, form);

    if (question.formulaAnswer) {
      const answer = question.formulaAnswer;
      const label = createElement("label", undefined, "Deine Stammfunktion");
      const inputs = createElement("div", "answer-inputs");
      const row = createElement("div", "answer-row");
      const input = createElement("input");
      input.id = `${options.answerIdPrefix}-0`;
      input.type = "text";
      input.autocomplete = "off";
      input.spellcheck = false;
      input.maxLength = 256;
      label.htmlFor = input.id;
      const variable = answer.argumentName;
      const hint = createElement("p", "answer-form__hint", `Eingabe z. B. ${variable}^3/3 + 2${variable} - 1`);
      hint.id = `${options.answerIdPrefix}-formula-hint`;
      input.setAttribute("aria-describedby", hint.id);
      row.append(input);
      inputs.append(row, hint);
      const submit = createElement("button", "submit-answer", "Antwort prüfen");
      submit.type = "submit";
      form.append(label, inputs, submit);
      input.addEventListener("input", () => input.setCustomValidity(""));
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const coefficients = parsePolynomialAnswer(input.value, variable);
        if (!coefficients) {
          input.setCustomValidity(`Bitte gib ein Polynom in ${variable} ein.`);
          input.reportValidity();
          return;
        }
        submittedAnswers.push({
          displayValue: input.value.trim(),
          correct: polynomialAnswerMatches(answer, coefficients)
        });
        render(true);
      });
      return article;
    }

    function submitValues(values: number[], multipleChoice?: SubmittedAnswer["multipleChoice"], noSolutionSelected?: boolean): void {
      submittedAnswers.push({
        displayValue: formatQuestionAnswer(question, values),
        correct: questionAnswersMatch(question, values),
        multipleChoice,
        noSolutionSelected
      });
      render(true);
    }

    const presentation = options.answerPresentation?.(question);
    if (presentation?.kind === "multiple-choice" || presentation?.kind === "statements") {
      const statements = presentation.kind === "statements" ? presentation : undefined;
      if (statements) {
        heading.textContent = statements.prompt;
        article.classList.add("current-question--statements");
      }
      const fieldset = createElement("fieldset", "multiple-choice-group");
      fieldset.append(createElement("legend", undefined, "Deine Antwort"));
      const values = presentation.kind === "statements" ? presentation.choices.map((_, choiceIndex) => choiceIndex)
        : presentation.choices;
      const choicePresentation = presentation.kind === "multiple-choice" ? presentation : undefined;
      const { labels, graphs, singleChoice } = choicePresentation ?? {};
      const { grid, checkboxes } = createChoiceGrid(values, options.answerIdPrefix, undefined, {
        labels: statements?.choices ?? labels?.map((text) => ({ text })),
        statements: Boolean(statements), graphs, singleChoice, observePlot
      });
      fieldset.append(grid);
      const noSolution = options.explicitNoSolution ? createNoSolutionControl() : undefined;
      if (noSolution) {
        noSolution.label.classList.add("no-solution--choice");
        fieldset.append(noSolution.label);
        noSolution.input.addEventListener("change", () => {
          noSolution.input.setCustomValidity("");
          checkboxes.forEach((checkbox) => {
            checkbox.disabled = noSolution.input.checked;
            if (checkbox.disabled) checkbox.checked = false;
          });
        });
        fieldset.addEventListener("change", () => noSolution.input.setCustomValidity(""));
      }
      const submit = createElement("button", "submit-answer", "Antwort prüfen");
      submit.type = "submit";
      form.append(fieldset, submit);
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const selected = checkboxes.flatMap((checkbox, choiceIndex) => (
          checkbox.checked ? [values[choiceIndex]] : []
        ));
        if (noSolution && !noSolution.input.checked && !selected.length) {
          noSolution.input.setCustomValidity("Wähle mindestens eine Antwort oder Keine Lösung.");
          noSolution.input.reportValidity();
          return;
        }
        if (statements) {
          const expected = statements.choices.flatMap((choice, choiceIndex) => choice.correct ? [choiceIndex] : []);
          submittedAnswers.push({
            displayValue: selected.length ? selected.map((choiceIndex) => statements.choices[choiceIndex].id).join("; ") : "Keine Aussage",
            correct: answerSetsMatch(expected, selected, 0),
            statements: { prompt: statements.prompt, choices: statements.choices, selected },
            noSolutionSelected: noSolution?.input.checked
          });
          render(true);
        } else submitValues(selected, { choices: [...values], selected, labels, graphs, singleChoice }, noSolution?.input.checked);
      });
      return article;
    }

    const label = createElement("label", undefined, "Deine Antwort");
    label.htmlFor = `${options.answerIdPrefix}-0`;
    const inputs = createElement("div", coordinate ? "answer-inputs answer-inputs--coordinate" : "answer-inputs");
    const rows: Array<{ row: HTMLDivElement; input: HTMLInputElement; remove: HTMLButtonElement }> = [];
    const tools = createElement("div", "answer-tools");
    tools.hidden = coordinate;
    const add = createElement("button", "icon-button add-answer", "+");
    add.type = "button";
    add.title = "Weiteres Eingabefeld hinzufügen";
    add.setAttribute("aria-label", add.title);
    const { label: noSolutionLabel, input: noSolution } = createNoSolutionControl();
    tools.append(add, noSolutionLabel);

    function updateRows(): void {
      const disabled = noSolution.checked;
      inputs.classList.toggle("answer-inputs--disabled", disabled);
      add.disabled = disabled;
      rows.forEach(({ input, remove, row }, rowIndex) => {
        input.id = `${options.answerIdPrefix}-${rowIndex}`;
        input.disabled = disabled;
        input.required = !disabled;
        input.setAttribute("aria-label", coordinate ? coordinateLabels[rowIndex] : `Antwort ${rowIndex + 1}`);
        remove.hidden = coordinate || rows.length === 1;
        remove.disabled = disabled;
        row.classList.toggle("answer-row--removable", !coordinate && rows.length > 1);
      });
    }

    function addInput(): void {
      const row = createElement("div", "answer-row");
      const input = createElement("input");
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
        const rowIndex = rows.findIndex((entry) => entry.row === row);
        if (rowIndex < 0 || rows.length === 1 || coordinate) return;
        rows.splice(rowIndex, 1);
        row.remove();
        updateRows();
        rows[Math.min(rowIndex, rows.length - 1)].input.focus();
      });
      if (coordinate) {
        const coordinateLabel = createElement("label", "answer-row__label");
        katex.render(coordinateLabels[rows.length], coordinateLabel, {
          throwOnError: false,
          output: "htmlAndMathml"
        });
        coordinateLabel.htmlFor = `${options.answerIdPrefix}-${rows.length}`;
        row.append(coordinateLabel);
      }
      row.append(input, remove);
      rows.push({ row, input, remove });
      inputs.append(row);
      updateRows();
      if (rows.length > 1 && !coordinate) input.focus();
    }

    add.addEventListener("click", addInput);
    noSolution.addEventListener("change", () => {
      updateRows();
      if (!noSolution.checked) rows[0].input.focus();
    });
    addInput();
    if (coordinate) addInput();
    const submit = createElement("button", "submit-answer", "Antwort prüfen");
    submit.type = "submit";
    form.append(label, inputs, tools, submit);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      let values: number[] = [];
      if (!noSolution.checked) {
        for (const { input } of rows) {
          const parsed = parseAnswerNumber(input.value);
          if (parsed === null) {
            input.setCustomValidity("Bitte gib eine Zahl mit Dezimalpunkt ein.");
            input.reportValidity();
            return;
          }
          input.setCustomValidity("");
          values.push(parsed);
        }
        if (!coordinate) values = uniqueSorted(values);
      }
      submitValues(values);
    });
    return article;
  }

  function render(shouldFocus = false): void {
    const questions = options.getQuestions();
    plotObserver?.disconnect();
    flow.replaceChildren();
    const results = createElement("ol", "results");
    submittedAnswers.forEach((answer, index) => results.append(renderCompletedQuestion(questions[index], answer, index)));
    if (submittedAnswers.length) flow.append(results);

    if (submittedAnswers.length < questions.length) {
      flow.append(renderCurrentQuestion(questions[submittedAnswers.length], submittedAnswers.length));
      progress.textContent = `${submittedAnswers.length + 1} von ${questions.length}`;
      if (submittedAnswers.length) {
        const latest = submittedAnswers.at(-1);
        status.textContent = latest?.statements
          ? `${latest.correct ? "Richtig." : "Nicht richtig."} Die nächste Frage ist bereit.`
          : `${latest?.correct ? "Richtig." : "Nicht richtig."} Richtig ist: ${formatQuestionAnswer(questions[submittedAnswers.length - 1])}. Die nächste Frage ist bereit.`;
      } else status.textContent = "";
    } else {
      const completion = createElement("div", "completion");
      const heading = createElement("h1", undefined, "Geschafft.");
      heading.id = options.headingId;
      const restart = createElement("button", "button--secondary", options.restartLabel ?? "Nächste Funktion");
      restart.type = "button";
      restart.addEventListener("click", options.onRestart);
      completion.append(
        createElement("p", "question-number", "Abgeschlossen"),
        heading,
        createElement("p", "completion__summary", `${submittedAnswers.filter((answer) => answer.correct).length} von ${questions.length} Antworten richtig.`),
        restart
      );
      flow.append(completion);
      progress.textContent = `${questions.length} von ${questions.length}`;
      status.textContent = "Alle Fragen sind beantwortet.";
    }
    if (shouldFocus) requestAnimationFrame(() => {
      if (options.focusHeadingOnAdvance && submittedAnswers.length < questions.length) {
        const heading = flow.querySelector<HTMLElement>(".current-question h1");
        if (heading) {
          heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
          if (submittedAnswers.length) heading.parentElement?.scrollIntoView({ block: "start" });
          else flow.closest(".answer-panel")?.scrollTo({ top: 0 });
        }
        return;
      }
      flow.querySelector<HTMLElement>(`#${options.answerIdPrefix}-0, .button--secondary`)?.focus();
    });
  }

  return { render };
}
