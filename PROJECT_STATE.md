# Project State: Funktionswerttrainer

Last reviewed: 2026-12-02.
Application baseline inspected: commit `3a055e4` (Extend exercise topics and
multiple-choice formats). This document and `AGENTS.md` were added afterwards.

## Start Here

German-language mathematics practice app for students preparing for the Austrian
Matura. The objective is to infer the required calculation from natural-language
questions, rather than receiving calculator notation as an input hint.

The app is a working local-first prototype: a responsive PWA and a Tauri desktop
wrapper for Windows, macOS and Linux, targeting x86-64. There is no backend,
account system or database. Settings persist in localStorage; exercise progress
is in memory and survives tab switches, not a page reload.

Read `AGENTS.md` for the obligation to maintain this handoff. Source and tests
take precedence over historical notes if they disagree.

## Development and Verification

Node.js 20+; dependencies and scripts are in `package.json` / `package-lock.json`.

```sh
npm ci
npm run dev
npm test
npm run build
```

- Vite serves at `http://localhost:5173` with live updates. `strictPort: true`
  makes an occupied port an error; use `npm run dev -- --port 5174` if necessary.
  Tauri development expects port 5173 unless its configuration is also changed.
- `npm test` runs Vitest once. `npm run build` runs TypeScript checking, then
  builds the web app into ignored `dist/`.
- The 500-round exercise-generation test and the 200-round numeric
  multiple-choice test each have a 30-second timeout for slower CI runners.
- After the timeout change, **72 tests in 12 files pass** locally on
  2026-12-02. The production PWA build and Chromium checks at 1440×900,
  390×700 and 320×568 passed earlier that day. The macOS workflow has yet
  to run with the new timeouts.
- There is no checked-in browser E2E suite. `tests/questionUi.test.ts` checks
  coordinate-answer helpers, not full browser interaction.

## Architecture Map

| File | Responsibility |
| --- | --- |
| `index.html` | Static shell, topic panels, sidebar, settings dialog |
| `src/main.ts` | App state, tab switching, settings, rendering and trainer wiring |
| `src/styles.css` | Responsive layout, formula sizing, controls and feedback |
| `src/polynomial.ts` | Random helpers, polynomial arithmetic, real-root solving and formula formatting |
| `src/exercise.ts` | Classical function questions, scheduling, inverse targets and regeneration |
| `src/questionTemplates.ts` | Thirteen classical exercise types, wording and terminology levels |
| `src/graphExercise.ts` | Graph-friendly polynomials, readable questions and graph round scheduling |
| `src/graphRelations.ts` | Qualitative inference from plotted derivatives and graph-based feedback |
| `src/graphMatching.ts` | Derivative and antiderivative graph choices, distractors and shared scale |
| `src/graphPlot.ts` | Responsive canvas plots with labelled ticks and gridlines |
| `src/integralQuestions.ts` | Definite integrals, area decomposition, missing endpoints and antiderivatives through points |
| `src/polynomialAnswers.ts` | Formula syntax validation, Nerdamer polynomial arithmetic and coefficient extraction, grading and exact feedback |
| `src/multipleChoice.ts` | Answer-format scheduling and numeric distractors |
| `src/statementQuestions.ts` | Five-checkbox statement templates, truth evaluation and selection |
| `src/questionUi.ts` | Shared sequential question UI, submission and saved feedback |
| `src/answers.ts` | Numeric parsing, unordered solution sets, tolerance and formatting |
| `src/resultFormatting.ts` | Classical calculation paths in text and LaTeX |
| `src/economics.ts` | Constrained cost/price function generation |
| `src/economicsExercise.ts` | Economics question selection, solving and calculation paths |
| `src/economicsQuestionTemplates.ts` | Economics wording, topics and units |
| `src/advancedExercises.ts` | Thermal-expansion text exercise |
| `src-tauri/` | Tauri 2 Rust shell, icons and desktop configuration |
| `vite.config.ts` | Vite and PWA configuration; PWA plugin disabled for Tauri builds |

This is plain TypeScript and DOM code, not React/Vue. KaTeX renders formulae and
superscript primes, Lucide supplies icons, and flo-poly provides root solving.
Polynomial coefficient arrays are in descending power order. Random generators
generally accept an injectable `RandomSource`; tests use seeded randomness.

## UI and Topic Status

The right-hand icon rail expands on hover and collapses when the pointer leaves;
keyboard navigation is supported. It spans each topic's header and content.
Each topic retains its DOM and in-memory state when inactive. The page footer
is intentionally empty and retained for future use.

| Tab | Status |
| --- | --- |
| Funktionen und Ableitungen | Implemented: eight questions, configurable terminology and answer formats |
| Funktionsgraphen | Implemented: eight graph-based questions with a shared settings dialog and independent progress |
| Kosten- und Preistheorie | Implemented: generated K/p pair and eleven questions |
| Bewegungsaufgaben | Placeholder panel only |
| Gemischte Kontexte | Placeholder panel only |
| Erweiterte Aufgaben | One implemented two-part thermal-expansion exercise |
| Prüfungssimulation | Placeholder panel only |

Implemented trainers show given formulae, text or graphs on the left and sequential
questions on the right, with saved correctness feedback. Only the question pane
scrolls, including its feedback and skip/new-round controls. The given material,
header, topic rail and footer remain visible. At narrow widths the given
material sits above the question pane in a compact panel. The function
trainer's settings close with the X, Escape or an outside
click. Settings are shared by the function and graph trainers. Economics and advanced exercises
currently always show their calculation paths and use text/coordinate inputs.

## Classical Function Trainer

### Function Generation and Scheduling

- Uniform degree 2, 3 or 4; distinct integer roots selected from [-4, 4], then
  multiplied out into a monic polynomial. Roots/extrema/inflections make the
  vicinity of [-5, 5] useful, but classical solving is over all real numbers.
- Symbols: 75% common path, uniformly choosing f(x), g(x), h(x), f(t), N(t).
  The remaining 25% draws independently and uniformly from function symbols
  f/g/h/N/S/P/p/K/E/G and arguments x/z/t/s. Always say x-Achse in questions.
- Twelve numeric exercise types include direct/inverse for f, f', f'', three
  change types, direct/inverse definite integrals and direct area. A thirteenth
  type asks for an antiderivative formula through a given point. Given
  arguments are integers from [-4, 4]; two-point tasks use the same distinct,
  ordered endpoints for the prompt, grading and calculation feedback.
- Eight slots per fresh round. With integrals disabled, nonquadratics start with the six core
  types and add two random core types, or exactly two randomly chosen change
  types when changes are enabled. Quadratics use a direction-based schedule
  with three core direct and three core inverse slots and at most one
  second-derivative question; this question is not mandatory.
- Inverse function and derivative targets: classify integers [-10, 10] by solution count, choose
  none/one/multiple with weights 20/40/40, rescaling unavailable categories, then
  uniformly select an integer in the category. No noninteger fallback.
- Exclude infinitely many solutions. At most two empty-answer numeric questions
  per generated round. Quadratic Wendestellen questions can have no solution.
- Deduplicate wording and calculation paths, so alternative formulations of the
  same numeric calculation are not asked twice within a generated round.
- With integrals enabled, reserve one slot for each of the four integration
  types and reduce the core slots by four. Fresh rounds still reserve both change slots when
  enabled. During a settings change, preserve completed questions and fill the
  remaining slots with missing integral types before allocating change slots.
- Direct integral questions use the signed difference of primitive values.
  Area questions sum absolute differences across subintervals split at the
  interior polynomial roots. Feedback shows that sum of integrals and places
  absolute value bars around each whole negative integral. The endpoint
  wording for integrals and areas names the current argument at both bounds.
  Inverse integral questions ask for either endpoint with an
  integer target. The prompt asks for all possible values on its own line, with the endpoint
  order implied by the given bounds. Grading requires every real endpoint on
  the indicated side of the known boundary. Attainable targets are generated
  from nearby interval values, rounded to integers and solved again. Some
  targets are outside the attainable range, subject to the empty-answer cap.
- The antiderivative point has integer coordinates in [-4, 4] and [-10, 10].
  The prompt names the given function and writes the point as `(x|y)`.
  Its coordinates fix the integration constant. Grading compares polynomial
  coefficients after simplification, with an absolute tolerance of 0.2 per
  power, including the constant. Absent terms count as zero. Feedback displays
  the correct formula as exact fractions.
- Nerdamer performs exact rational polynomial arithmetic and extracts dense
  coefficients. The trainer validates its input syntax and rejects each
  division unless its denominator simplifies to a nonzero constant before
  that division. Input length is capped at 256 characters, intermediate
  polynomial degree at 12 and rational coefficient components at 512 digits.

### Settings and Answer Formats

Defaults: Level 3, change and integral questions off, calculation paths on, text inputs.
Settings key: `funktionswerttrainer-settings`.

- Levels are cumulative. Level 1 uses Höhe/Funktionswert/Steigung/
  Tangentensteigung/Krümmung; Level 2 adds Wert, Wert der zweiten Ableitung,
  momentane Änderungsrate and Differentialquotient; Level 3 adds named special
  positions such as Nullstellen/Extremstellen/Wendestellen.
- The selected level is dark; included lower levels are light blue.
- The change checkbox enables difference quotient, absolute and relative change.
  The exact-two change-task quota belongs to numeric question scheduling;
  statement presentations are generated separately from those numeric slots.
- Level/change/integral settings regenerate unanswered numeric questions, keeping the
  function and completed answers. Changing calculation-path visibility keeps
  questions and updates already answered feedback too.
- Dropdown: `Nur Eingabefelder`, `Multiple Choice`, `Gemischt (50/50)`.
  A full multiple-choice round has four numeric grids and four statement sets;
  a mixed round has four text inputs, two numeric grids and two statement sets.
  Integral/area questions use text or numeric choice and are protected from
  statement replacement. The antiderivative formula always uses a text field.
  With the integral option enabled, a full multiple-choice round has three
  numeric grids, four statement sets and the formula field. Remaining questions are balanced when formats change
  mid-round, with fewer statement sets if too few eligible slots remain. Legacy
  stored `statements` mode migrates to the combined multiple-choice mode.
- Numeric multiple choice has six options in a 2-row, 3-column grid, including
  all solutions; distractors are outside the 0.2 acceptance tolerance. No
  selection represents no solution.
- Feedback preserves the original grid/statements and selections, highlighting
  correct options green and incorrect selected options red.

### Five-Checkbox Statements

Heading: `Kreuze die zutreffende(n) Aussage(n) an.` Each set mixes five distinct
statement types with independently generated positions/intervals. Any number
of statements, including zero, can be true. They are graded from statement
truth values, NOT from the numeric question whose presentation slot they replace.

Topics: height, monotonicity, curvature and changes/rates. Point positions are
integers [-5, 5]; interval endpoints are integers with -5 <= a < b <= 5.
Interval sign analysis partitions at polynomial roots, not just endpoint checks.
Strict monotonicity allows isolated zero derivatives; sign changes must occur
inside the interval, not merely touch zero or occur at its boundary.

- A1-A4: instantaneous rates, Level 2+; includes Differentialquotient variants.
- A5: average rates, Level 1+; includes Differenzenquotient/Sekantensteigung.
- A6: average versus instantaneous rate, Level 2+.
- A7/A8: signed absolute/relative change, Level 1+.
- A9/A10: absolute/relative change versus instantaneous rate, Level 2+.
- A11/A12/A13: absolute versus average, relative versus average, absolute versus
  relative change, Level 1+.
- A5-A13 additionally require the change checkbox. Relative change is a ratio,
  not a percentage; intervals starting at f(a)=0 are excluded. Absolute change
  means f(b)-f(a), not its magnitude.
- Comparisons have greater-than and less-than variants. Interval quantities use
  the same interval; instantaneous quantities use a separately drawn position.
- `multipleChoice.ts` limits entirely false sets along with empty numeric
  answers to two per generated batch. Curvature sets and A3 (monotonicity of
  the first derivative) count toward the quadratic second-derivative limit.
  These limits are computed during presentation generation; do not assume a
  separate persisted ledger across mid-round format changes.

## Function Graph Trainer

- The second tab cycles through `f′`, `f″`, `F` and `f` on skip or
  restart. It plots a shifted or reflected quadratic or cubic. The caption
  displays both `Gegeben ist` and the symbol at the same large size. A round
  plotting `F` also displays `F′ = f`. The window
  includes the roots of the plotted polynomial and its nonconstant derivatives,
  with integer gridlines and labelled x- and y-ticks.
- Rounds plotting `f` or `F` reuse the numeric wording where a reading can be
  tied to the grid. Direct readings and changes require grid intersections.
  Inverse height questions require all real solutions to be labelled and visible,
  or a height visibly beyond the global extremum of a parabola. Inverse
  derivative questions target zero.
- Use sign-only choices for direct derivative and definite integral questions,
  and slope-direction choices for antiderivatives. Integral sign questions use
  intervals wholly on one side of the axis or with odd symmetry and cancellation.
  Inverse integrals and exact area questions are excluded. See the graph section
  of `questions.md` for the type-by-type rules.
- Every graph round shuffles eight questions across all formats. Rounds
  plotting `f` or `f′` contain four standalone questions, two five-checkbox
  statement sets and two graph matches, one in each direction. Rounds plotting
  `F` or `f″` contain five standalone questions, two statement sets and one
  graph match. The supported functions range from `F` through `f″`.
  The selected text/choice mode governs the standalone numeric questions.
  Mixed mode targets two choice presentations, including mandatory sign
  choices. The change and integral options enable the corresponding standalone
  types when plotting `f` or `F`.
- Rounds plotting a derivative use qualitative choices and statement sets about
  unplotted functions, with visual explanations in feedback. They cover slope,
  curvature, monotonicity and relative height. Level 3 adds named extrema and
  inflection points. Relative height uses one-sided intervals and, with
  integrals enabled, clear exact cancellation by symmetry. A derivative plot
  provides no absolute heights of its primitives without other information.
  Both derivative rounds use qualitative formats in their standalone slots.
  With `f′` given, a standalone question and each statement set explicitly
  ask for the sign of `f″` from the slope.
- Graph matches name the adjacent function in the requested direction and
  show four plots per question on common axes, including in feedback. Each
  vertical window fits the combined curve extrema with a small margin. Axis
  labels use readable steps within that window. Derivative matching uses one correct
  radio option. Antiderivative matching uses checkboxes with one or two correct
  options. A valid pair differs by a vertical translation. Similar wrong pairs
  can occur independently. Distractors use a wrong degree or derivative order,
  a horizontal shift, or an x-axis reflection. The generator verifies each
  option mathematically before presenting the set.
- Every graph question has an explicit `Keine Lösung` checkbox.
- A new graph resets that round only. Settings updates regenerate unanswered
  graph questions on the same plot and retain completed questions and feedback.

## Shared Answers and Feedback

Text questions begin with one field. Plus adds fields; each field gets a remove
button only when at least two exist. `Keine Lösung` disables fields while
preserving their contents. Ordinary solutions are unordered sets, deduplicated
for grading, with absolute tolerance 0.2. Accept signed integers and decimal
points in numeric fields. The formula field accepts polynomial expressions
with rational or decimal coefficients, parentheses and integer powers.

Always show the correct numeric answer, even when the submitted value passed
within tolerance. Default formatting rounds to at most two decimal places,
trimming trailing zeroes. Calculation paths are mathematical expressions rather
than full worked derivations. Preserve distinct superscript prime/double-prime
rendering. Coordinate answers are ordered pairs and displayed as `(x|y)`.

## Economics Trainer

- Fixed symbols K(x) and p(x), displayed together under `Gegeben sind`, with the
  same fitted font size and a compact gap. E(x)=x*p(x), G(x)=E(x)-K(x).
- K has degree 1-3, K(0)>0 and strictly increases for positive x. p has degree
  1-2, p(0)>0, and decreases to its positive root s, drawn from integers [4, 10].
- Fixed costs are bounded so E and K have exactly two intersections in (0,s),
  and K stays strictly above G on [0,s]. See `economics.ts` for construction.
- Displayed domain is [0,b], b=ceil(s*c), where c is drawn in 0.01 increments
  from 1.01 to 1.49. Domain text matches formula size. Economics answer solving
  uses this domain, including endpoint candidates for extrema where appropriate.
- Catalogue: 30 types / 59 formulations in six topics: Kosten, Stückkosten,
  Erlös, Gewinn, Preis, Cournotscher Punkt. Select two distinct types per topic
  except Cournot (one), then one formulation per type: eleven shuffled questions.
  Linear-cost cases exclude unsuitable types. Paths are deduplicated and empty
  answers capped at two during generation.
- Quantity arguments avoid 1 where existing wording would have awkward grammar.
  GE/ME abbreviations are numerical units; otherwise spell out Mengeneinheit.
  Unit/context substitution currently defaults to generic money/quantity units.
- Paths use barred K for unit costs, barred K_v for variable unit costs, capital
  K_v for variable costs, x_opt/x_min for production optima/minima, and first/
  second zeros of G for Gewinnschwelle (Break-Even Point)/Gewinngrenze.
- Cournot uses two ordered answer fields labelled x_C and y_C, with paths
  x_C -> G'(x)=0 and y_C -> p(x_C). Do not label fields Menge or Preis as hints.
- Some extrema paths intentionally show only a derivative equation even when
  domain/boundary checks are needed; the user deferred explanatory domain wording.

## Advanced Trainer

One exercise: L(T)=12*10^-6*(T+273), asking for length at T1, then relative change
to T2. T1 is an integer 20-40; T1 < T2 < 1000. Length feedback uses six decimals
and 1% tolerance; relative-change feedback uses eight decimals and tolerance
min(0.005, 2% of the result). These overrides prevent the default 0.2 tolerance
from accepting meaningless answers for very small values. More text exercises
are not implemented yet.

## Catalogues, Open Work and Historical Notes

- `questions.md`: active placeholder scheme for the thirteen function-trainer types.
- `questions-legacy.md`: earlier numbered catalogue, retained for reference and
  rollback; it is not the active source of generated wording.
- `questions-statements.md`: active numbered statement catalogue (95 variants).
- `questions-economics.md`: active numbered economics catalogue (59 variants).
- Tests enforce active catalogue/template agreement. Update both together.
- `TODO.md` is an older completed checklist, NOT current specification. Its
  symbol pool, axis naming, scheduling and inverse-target rules were superseded.
- `issues.md` and local `todo-260810.md` / `todo-261010.md` contain user notes.
  Some entries are historical or partly implemented; verify before acting.

Open directions, not an instruction to implement without a user request:
motion exercises, mixed contexts, exam simulation/statistics, more advanced text
exercises, economics multiple choice, exponential functions, contextual units,
school-grade settings, easier hand-calculation mode, richer answer syntax,
gamification, and scroll/compactness/settings-access improvements.

There is no persisted learning history or exam scoring system. Browser UI
coverage and cross-platform packaged-app testing remain separate from unit tests.

## Packaging and Repository Hygiene

See `PACKAGING.md` and `.github/workflows/desktop-build.yml`. `npm run desktop`
starts Tauri development; `npm run desktop:build` builds for the local platform
and needs Rust plus native Tauri prerequisites.

The Nerdamer and decimal.js code is compiled into a local asset in both builds.
The PWA precaches it after the first load. Their notices ship in
`public/third-party-licenses.txt`.

GitHub workflow `Desktop builds` supports manual `workflow_dispatch` or pushes
of tags matching `prototype-*`; ordinary branch pushes alone do not trigger it.
It runs tests and native x86-64 builds on Windows, macOS Intel and Linux runners,
uploading three artifacts: Windows `.exe`, macOS `.dmg`, Linux `.AppImage`.
The Windows job builds NSIS too, but uploads the executable, not the installer.
Versions remain 0.1.0; packages are unsigned. Platform webview/runtime/system
dependencies still apply: these are not one universal dependency-free binary.

The user has preferred to commit/push and start/download GitHub builds themselves.
Do not treat local ZIP downloads as proof of the current code's release state.
At this review the workspace contains pre-existing user note edits and untracked
ZIP/PDF/TODO files; leave unrelated files alone and check `git status` before
staging anything. Do not stage build output, downloaded bundles or private notes
incidentally.

## Maintaining This Handoff

Update the relevant sections and review date whenever changing project behavior
or workflow. Preserve the distinction between implemented behavior, intentional
constraints, open ideas and unverified assumptions. Re-run appropriate checks
and record their actual outcomes; never carry forward an old passing result as
if newly verified. Keep detailed wording in the catalogues rather than here.
