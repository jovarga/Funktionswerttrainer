# Fragenkatalog: Kosten- und Preistheorie

Dieser Katalog enthält die vereinbarten 30 Fragetypen und 59 Formulierungen.
Die Kennungen (1a, 1b, ...) bleiben zur Referenz erhalten.

## Platzhalter und Einheiten

- `[x]`: eingesetzter Zahlenwert
- `<ME>`: Mengeneinheit/Mengeneinheiten, grammatisch angepasst; später ein kontextabhängiger Begriff
- Geldeinheit/Geldeinheiten: zunächst einheitlicher Geldbegriff
- `ME` steht nur unmittelbar nach einem Zahlenwert als Einheit, auch in `GE / ME`. Im übrigen Text wird Mengeneinheit/Mengeneinheiten ausgeschrieben.

## Auswahl

Pro Runde werden gleichverteilt zwei unterschiedliche Fragetypen je Thema gewählt.
Beim Cournotschen Punkt wird der einzige Fragetyp gewählt. Danach wird gleichverteilt
eine Formulierung des gewählten Typs gezogen. Die elf Fragen werden zufällig angeordnet.

## Mathematische Konventionen der ersten Implementierung

- Unter den Funktionen wird `mit x ∈ [0, b]` angezeigt. Dabei gilt `b = ceil(Sättigungsmenge * c)`, mit zufälligem `c` aus `{1.01, 1.02, ..., 1.49}`. Die Obergrenze wird auf die nächste ganze Zahl aufgerundet.
- Alle Fragen verwenden den angegebenen Bereich `0 <= x <= b`; Stückkosten und variable Stückkosten schließen `x = 0` aus.
- Bei der Bestimmung von Extremwerten werden die zulässigen Randwerte berücksichtigt.
- Betriebsoptimum und Betriebsminimum fragen nach den Mengen, nicht nach den Kostenwerten.
- Preisuntergrenzen verwenden das Infimum, auch wenn der Wert nur im Grenzübergang erreicht wird.
- Bei linearer Kostenfunktion werden die Typen 6, 10 und 13 nicht gezogen, weil die entsprechenden Funktionen konstant sind und unendlich viele Lösungen entstehen können.
- Existiert kein positives Betriebsoptimum oder Betriebsminimum, ist die Antwort `Keine Lösung`.
- Bei Budgetfragen ist die größte finanzierbare reelle Menge gesucht.
- Der Cournotsche Punkt wird als geordnetes Paar `(Menge, Preis)` eingegeben.
- Numerische Antworten verwenden wie im bisherigen Trainer Dezimalpunkt und eine Toleranz von `0.2`.
- Direkte Zahlenwerte stammen aus ganzen Mengen zwischen 2 und der Sättigungsmenge. Die Menge 1 wird vermieden, damit die Formulierungen im Plural natürlich bleiben. Inverse Zielwerte werden durch Runden des Werts an einer solchen Menge erzeugt und anschließend exakt neu gelöst.
- Ein Fragensatz enthält höchstens zwei Fragen ohne Lösung und keine wiederholten Rechenwege.

## Notation der Rechenwege

- Variable Kosten: `K_v(x) = K(x) - K(0)`
- Stückkosten: `K̄(x) = K(x) / x`
- Variable Stückkosten: `K̄_v(x) = K_v(x) / x`
- Betriebsoptimum: `x_opt`, bestimmt durch `K̄′(x) = 0`
- Langfristige Preisuntergrenze: `K̄(x_opt)`
- Betriebsminimum: `x_min`, bestimmt durch `K̄_v′(x) = 0`
- Kurzfristige Preisuntergrenze: `K̄_v(x_min)`
- Gewinn- und Erlösmaximum: `G′(x) = 0` bzw. `E′(x) = 0`
- Gewinngrenze: `G(x) = 0`, zweite Nullstelle im wirtschaftlichen Intervall
- Gewinnschwelle / Break-Even Point: `G(x) = 0`, erste Nullstelle im wirtschaftlichen Intervall
- Cournotscher Punkt: `x_C → G′(x) = 0`, `y_C → p(x_C)`

Die Rechenwege verwenden die vereinbarte Kurznotation. Die oben beschriebenen
Definitionsbereiche und die Behandlung nicht angenommener Minima gelten weiterhin
für die Berechnung und Auswertung.

## Kosten

1a. Welche Gesamtkosten entstehen bei der Herstellung von [x] ME?

1b. Bestimmen Sie die Kosten für die Produktion von [x] ME.

2a. Wie viele `<ME>` können mit einem Budget von [x] GE höchstens produziert werden?

2b. Bestimmen Sie die größte Produktionsmenge, deren Gesamtkosten [x] GE nicht überschreiten.

3a. Welche variablen Kosten entstehen bei der Produktion von [x] ME?

3b. Berechnen Sie die variablen Kosten für [x] ME.

4a. Für welche Produktionsmengen entstehen variable Kosten von [x] GE?

4b. Bestimmen Sie die Produktionsmengen, bei denen die variablen Kosten [x] GE betragen.

5a. Welche Grenzkosten entstehen bei einer Produktionsmenge von [x] ME?

5b. Berechnen Sie die Grenzkosten bei der Herstellung von [x] ME.

6a. Für welche Produktionsmengen betragen die Grenzkosten [x] GE / ME?

6b. Bestimmen Sie die Produktionsmengen mit Grenzkosten von [x] GE / ME.

## Stückkosten

7a. Wie hoch sind die Stückkosten bei einer Produktion von [x] ME?

7b. Berechnen Sie die Stückkosten bei einer Produktionsmenge von [x] ME.

8a. Für welche Produktionsmengen betragen die Stückkosten [x] GE / ME?

8b. Bestimmen Sie die Produktionsmengen mit Stückkosten von [x] GE / ME.

9a. Wie hoch sind die variablen Stückkosten bei einer Produktion von [x] ME?

9b. Berechnen Sie die variablen Stückkosten bei einer Produktionsmenge von [x] ME.

10a. Für welche Produktionsmengen betragen die variablen Stückkosten [x] GE / ME?

10b. Bestimmen Sie die Produktionsmengen mit variablen Stückkosten von [x] GE / ME.

11a. Bei welchen Produktionsmengen sind die Stückkosten am niedrigsten?

11b. Bestimmen Sie das Betriebsoptimum der Produktion.

12a. Wie hoch sind die niedrigsten erreichbaren Stückkosten?

12b. Berechnen Sie die langfristige Preisuntergrenze.

13a. Bei welchen Produktionsmengen sind die variablen Stückkosten am niedrigsten?

13b. Bestimmen Sie das Betriebsminimum.

14a. Wie hoch sind die niedrigsten erreichbaren variablen Stückkosten?

14b. Berechnen Sie die kurzfristige Preisuntergrenze der Produktion.

## Erlös

19a. Welche Einnahmen entstehen beim Verkauf von [x] ME?

19b. Berechnen Sie den Erlös bei [x] verkauften `<ME>`.

20a. Welcher Grenzerlös ergibt sich bei [x] verkauften `<ME>`?

20b. Berechnen Sie den Grenzerlös beim Verkauf von [x] ME.

21a. Bei wie vielen verkauften `<ME>` beträgt der Grenzerlös [x] GE / ME?

21b. Bestimmen Sie die Anzahl der verkauften `<ME>`, bei der der Grenzerlös [x] GE / ME beträgt.

27a. Bei wie vielen verkauften `<ME>` ist der Erlös am höchsten?

27b. Bestimmen Sie die Anzahl der verkauften `<ME>`, bei der der Erlös maximal ist.

## Gewinn

22a. Welcher Gewinn entsteht beim Verkauf von [x] ME?

22b. Berechnen Sie den Gewinn bei [x] verkauften `<ME>`.

23a. Bei wie vielen verkauften `<ME>` beträgt der Gewinn [x] GE?

23b. Bestimmen Sie die Anzahl der verkauften `<ME>`, mit der ein Gewinn von [x] GE erzielt wird.

24a. Welcher Grenzgewinn ergibt sich bei [x] verkauften `<ME>`?

24b. Berechnen Sie den Grenzgewinn beim Verkauf von [x] ME.

25a. Bei wie vielen verkauften `<ME>` beträgt der Grenzgewinn [x] GE / ME?

25b. Bestimmen Sie die Anzahl der verkauften `<ME>`, bei der der Grenzgewinn [x] GE / ME beträgt.

26a. Bei wie vielen verkauften `<ME>` ist der Gewinn am höchsten?

26b. Bestimmen Sie die Anzahl der verkauften `<ME>`, bei der der Gewinn maximal ist.

28a. Bei wie vielen verkauften `<ME>` liegt die obere Grenze des Gewinnbereichs?

28b. Bestimmen Sie die Gewinngrenze.

30a. Bestimmen Sie die Gewinnschwelle.

30b. Bestimmen Sie den Break-Even Point.

## Preis

15a. Welcher Preis ermöglicht den Verkauf von [x] ME?

15b. Bestimmen Sie den Verkaufspreis bei [x] verkauften `<ME>`.

16a. Wie viele `<ME>` lassen sich zu einem Preis von [x] GE / ME verkaufen?

16b. Bestimmen Sie die Anzahl der verkauften `<ME>` bei einem Verkaufspreis von [x] GE / ME.

17a. Wie hoch ist der Höchstpreis des Produkts?

17b. Bestimmen Sie den Preis, bei dem die Nachfrage auf 0 fällt.

18a. Wie viele `<ME>` werden bei einem Preis von 0 GE / ME verkauft?

18b. Bestimmen Sie die Sättigungsmenge der Produktion.

## Cournotscher Punkt

29a. Bestimmen Sie den Cournotschen Punkt. Geben Sie ihn in der Form (x,y) an.
