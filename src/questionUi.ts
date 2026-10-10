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
import type { StatementChoice } from "./statementQuestions";

export type DisplayQuestion = {
  prompt: string;
  answers: number[];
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
  };
  statements?: {
    prompt: string;
    choices: StatementChoice[];
    selected: number[];
  };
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
  showCalculationPaths: () => boolean;
  onRestart: () => void;
  restartLabel?: string;
  answerPresentation?: (question: T) => AnswerPresentation;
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

function createChoiceGrid(
  values: readonly number[],
  idPrefix: string,
  review?: { selected: readonly number[]; answers: readonly number[]; tolerance: number },
  labels?: readonly { text: string; calculationLatex?: string; calculationNote?: string }[]
): { grid: HTMLDivElement; checkboxes: HTMLInputElement[] } {
  const grid = createElement("div", review ? "answer-choices result__choices" : "answer-choices");
  if (labels) grid.classList.add("answer-choices--statements");
  if (review) {
    grid.setAttribute("role", "group");
    grid.setAttribute("aria-label", "Deine Auswahl und richtige Antworten");
  }
  const checkboxes = values.map((value, index) => {
    const choice = createElement("label", "answer-choice");
    const checkbox = createElement("input");
    checkbox.id = `${idPrefix}-${index}`;
    checkbox.type = "checkbox";
    checkbox.name = review ? "submitted-choice" : "answer-choice";
    checkbox.value = String(value);
    const choiceText = labels?.[index].text ?? String(value);
    const content = createElement("span", "answer-choice__content", choiceText);
    choice.append(checkbox, content);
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
  const formattedValues = values.map((value) => question.decimalPlaces === undefined
    ? formatNumber(value)
    : value.toFixed(question.decimalPlaces).replace(/\.?0+$/, ""));
  return question.answerKind === "coordinate" && values.length === 2
    ? `(${formattedValues.join(", ")})`
    : values.length ? formattedValues.join("; ") : "Keine Lösung";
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

  function renderCompletedQuestion(question: T, submitted: SubmittedAnswer, index: number): HTMLLIElement {
    const item = createElement("li", `result ${submitted.correct ? "result--correct" : "result--wrong"}`);
    const mark = createElement("span", "result__status", submitted.correct ? "✓" : "×");
    mark.setAttribute("aria-hidden", "true");
    const content = createElement("div", "result__content");
    content.append(createElement("p", "result__question", `${index + 1}. ${submitted.statements?.prompt ?? question.prompt}`));
    if (submitted.statements) {
      const statements = submitted.statements;
      const correctIndices = statements.choices.flatMap((choice, choiceIndex) => choice.correct ? [choiceIndex] : []);
      const { grid } = createChoiceGrid(
        statements.choices.map((_, choiceIndex) => choiceIndex),
        `${options.answerIdPrefix}-review-${index}`,
        { selected: statements.selected, answers: correctIndices, tolerance: 0 },
        statements.choices.map((choice) => ({
          text: choice.text,
          calculationLatex: options.showCalculationPaths() ? choice.calculationLatex : undefined,
          calculationNote: options.showCalculationPaths() ? choice.calculationNote : undefined
        }))
      );
      content.append(grid);
      if (!correctIndices.length) content.append(createElement("p", "result__detail", "Keine der Aussagen ist richtig."));
    } else if (submitted.multipleChoice) {
      const { grid } = createChoiceGrid(
        submitted.multipleChoice.choices,
        `${options.answerIdPrefix}-review-${index}`,
        {
          selected: submitted.multipleChoice.selected,
          answers: question.answers,
          tolerance: question.answerTolerance ?? ANSWER_TOLERANCE
        }
      );
      content.append(grid);
      if (!question.answers.length) content.append(createElement("p", "result__detail", "Richtig: Keine Lösung"));
    } else {
      content.append(createElement("p", "result__detail", `Deine Antwort: ${submitted.displayValue} · Richtig: ${formatQuestionAnswer(question)}`));
    }
    if (options.showCalculationPaths() && !submitted.statements) {
      const calculation = createElement("p", "result__calculation");
      calculation.append(createElement("span", "result__calculation-label", "Rechenweg: "));
      const math = createElement("span", "result__calculation-math");
      katex.render(options.calculationPath(question), math, { throwOnError: false, output: "htmlAndMathml" });
      calculation.append(math);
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

    function submitValues(values: number[], multipleChoice?: SubmittedAnswer["multipleChoice"]): void {
      submittedAnswers.push({
        displayValue: formatQuestionAnswer(question, values),
        correct: questionAnswersMatch(question, values),
        multipleChoice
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
      const { grid, checkboxes } = createChoiceGrid(values, options.answerIdPrefix, undefined, statements?.choices);
      fieldset.append(grid);
      const submit = createElement("button", "submit-answer", "Antwort prüfen");
      submit.type = "submit";
      form.append(fieldset, submit);
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const selected = checkboxes.flatMap((checkbox, choiceIndex) => (
          checkbox.checked ? [values[choiceIndex]] : []
        ));
        if (statements) {
          const expected = statements.choices.flatMap((choice, choiceIndex) => choice.correct ? [choiceIndex] : []);
          submittedAnswers.push({
            displayValue: selected.length ? selected.map((choiceIndex) => statements.choices[choiceIndex].id).join("; ") : "Keine Aussage",
            correct: answerSetsMatch(expected, selected, 0),
            statements: { prompt: statements.prompt, choices: statements.choices, selected }
          });
          render(true);
        } else submitValues(selected, { choices: [...values], selected });
      });
      article.append(createElement("p", "question-number", question.partLabel ?? `Frage ${index + 1}`), heading, form);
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
    const noSolutionLabel = createElement("label", "no-solution");
    const noSolution = createElement("input");
    noSolution.type = "checkbox";
    noSolution.name = "no-solution";
    noSolutionLabel.append(noSolution, createElement("span", undefined, "Keine Lösung"));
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
    article.append(createElement("p", "question-number", question.partLabel ?? `Frage ${index + 1}`), heading, form);
    return article;
  }

  function render(shouldFocus = false): void {
    const questions = options.getQuestions();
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
      flow.querySelector<HTMLElement>(`#${options.answerIdPrefix}-0, .button--secondary`)?.focus();
    });
  }

  return { render };
}
