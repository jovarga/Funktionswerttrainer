# Aktives Schema für die Fragengenerierung

## Antwortformate

In den Einstellungen kann zwischen Eingabefeldern, Multiple Choice
und einem gemischten Format gewählt werden. Multiple Choice kombiniert Zahlen- und
Aussagen-Auswahl zu gleichen Teilen (bei acht Fragen jeweils vier).
Bei der Zahlen-Auswahl gibt es sechs numerische
Auswahlmöglichkeiten; keine, eine oder mehrere können richtig sein. Ohne Auswahl
wird `Keine Lösung` angegeben. Alle Lösungen sind enthalten, falsche Auswahlwerte
liegen außerhalb der Antworttoleranz von `0.2`.
Die Auswahlmöglichkeiten sind in zwei Zeilen mit je drei Spalten angeordnet.
Nach der Abgabe bleibt das Raster in derselben Reihenfolge sichtbar. Die Checkboxen
zeigen die eigene Auswahl, grün markierte Felder mit Häkchen die richtigen Antworten
und rot markierte Felder mit Kreuz die falsch gewählten Antworten.

Die Aussagen-Auswahl enthält fünf Aussagen zu Monotonie, Krümmung, Höhe oder Änderungsraten pro Frage;
der Katalog steht in [questions-statements.md](questions-statements.md).
Momentane Änderungsrate und Differentialquotient sind ab Level 2 verfügbar.
Mittlere Änderungsrate, Differenzenquotient, Sekantensteigung, absolute und relative Änderung sind ab Level 1
bei aktivierter Option für die Zweipunkttypen verfügbar. Vergleiche zwischen
Intervallgrößen und momentaner Änderungsrate erfordern zusätzlich Level 2.
Vergleiche zwischen den Intervallgrößen sind schon ab Level 1 verfügbar.

Gemischte Runden mit acht Fragen enthalten vier Texteingaben, zwei Zahlen-Auswahlen
und zwei Aussagen-Auswahlen, zufällig angeordnet. Wird das Format während einer Runde geändert, werden nur die verbleibenden
Antwortformate angepasst; bei einer ungeraden Anzahl unterscheiden sich die beiden
Formatanzahlen um eins. Die Funktion bleibt erhalten; die Aussagen werden zur
aktuellen Funktion erzeugt.

Fragen zu bestimmten Integralen und Flächen verwenden Eingabefelder oder
die numerische Auswahl. Die Stammfunktion wird in jedem Modus als Formel
eingegeben. Bei aktivierter Integraloption enthält eine neue Multiple-Choice-Runde
drei Zahlen-Auswahlen, vier Aussagen-Auswahlen und ein Formelfeld.
Stehen beim Formatwechsel zu wenige andere Aufgaben zur Verfügung, kann sich
der Anteil der Aussagen-Aufgaben verringern.

Die Fragen werden aus den folgenden Bausteinen erzeugt. Grammatik und Satzstellung
werden erst beim Zusammensetzen angewendet. Der frühere, vollständig ausgeschriebene
Katalog mit 123 Fragen bleibt in [`questions-legacy.md`](questions-legacy.md) erhalten.

## Platzhalter

- `<F>`: Funktionsname, zum Beispiel `f`, `N` oder `p`
- `<v>`: Argumentname, zum Beispiel `x` oder `t`
- `<a>`: konkreter Wert des Arguments
- `<y>`: vorgegebener Funktions- oder Ableitungswert
- `<B>`: Frageform, `Bestimmen Sie`, `Ermitteln Sie` oder `Berechnen Sie`
- `<O>`: eine der drei Ortsangaben

## Befehle und Orte

Die Frageform wird passend zum grammatischen Geschlecht der Größe als `Welche ...?`
oder `Welchen ...?` gebildet. Die drei Befehlsformen verwenden den passenden Artikel.

`<O>` wird gleichverteilt aus diesen Formulierungen gezogen:

- `an der Stelle <a>`
- `bei <v> = <a>`
- `an der Stelle <v> = <a>`

## Terminologiestufen

Die Stufen sind kumulativ. Eine höhere Stufe enthält alle Formulierungen der
niedrigeren Stufen.

- **Level 1:** Höhe, Funktionswert, Steigung, Tangentensteigung und Krümmung
- **Level 2:** zusätzlich Wert, Wert der zweiten Ableitung, momentane Änderungsrate und Differenzialquotient
- **Level 3:** zusätzlich Nullstellen, Wendestellen und Extremstellen samt ihren gleichwertigen Sonderformulierungen

Die drei Zweipunkttypen Differenzenquotient, absolute Änderung und relative Änderung
werden unabhängig von der Terminologiestufe gemeinsam ein- oder ausgeschaltet. Sind
sie aktiv, stammen bei einer neuen Runde genau zwei der acht numerischen
Aufgabenplätze aus diesen drei Typen. Aussagen-Aufgaben können diese Plätze
in Multiple Choice oder im gemischten Format ersetzen.

Die separate, standardmäßig deaktivierte Option **Integral und Flächeninhalt**
fügt bei jeder Terminologiestufe je einen der Typen 10–13 hinzu. Die Runde
enthält weiterhin acht Aufgaben. Bereits beantwortete Aufgaben bleiben bei
Änderungen in den Einstellungen erhalten.

## 1. Funktionswert direkt: `<a> -> <F>(<a>)`

Schema: `<B> <Funktionsgröße> <O>`

| Funktionsgröße | Frageform | Objekt der Befehlsform |
| --- | --- | --- |
| Höhe | `Welche Höhe hat die Funktion` | `die Höhe der Funktion` |
| Funktionswert | `Welchen Funktionswert hat die Funktion` | `den Funktionswert` |
| Wert | `Welchen Wert hat <F>` | `den Wert von <F>` |

Anzahl: 3 Größen x 3 Orte x 4 Befehlsformen = **36**.

## 2. Funktionswert invers: `<F>(<v>) = <y> -> <v>`

Frageform: `Für welche Werte von <v> <Prädikat>?`

Befehlsform: `<B> alle Werte von <v>, für die <Relativprädikat>.`

| Größe | Prädikat | Relativprädikat |
| --- | --- | --- |
| Höhe | `hat die Funktion die Höhe <y>` | `die Funktion die Höhe <y> hat` |
| Funktionswert | `hat die Funktion den Funktionswert <y>` | `die Funktion den Funktionswert <y> hat` |
| Wert | `hat <F> den Wert <y>` | `<F> den Wert <y> hat` |

Für `<y> = 0` kommen die sieben bisherigen Sonderformulierungen mit `Nullstellen`
und den Schnittstellen mit der `x-Achse` hinzu.

Anzahl: 3 Größen x 4 Befehlsformen + 7 Sonderformulierungen = **19**.

## 3. Erste Ableitung direkt: `<a> -> <F>'(<a>)`

Schema: `<B> <Ableitungsgröße> <O>`

| Ableitungsgröße | Frageform | Objekt der Befehlsform |
| --- | --- | --- |
| Steigung | `Welche Steigung hat die Funktion` | `die Steigung der Funktion` |
| momentane Änderungsrate | `Welche momentane Änderungsrate hat die Funktion` | `die momentane Änderungsrate der Funktion` |
| Differenzialquotient | `Welchen Differenzialquotienten hat die Funktion` | `den Differenzialquotienten der Funktion` |
| Tangentensteigung | `Welche Tangentensteigung hat die Funktion` | `die Tangentensteigung` |
| Wert | `Welchen Wert hat <F>'` | `den Wert von <F>'` |

Anzahl: 5 Größen x 3 Orte x 4 Befehlsformen = **60**.

## 4. Erste Ableitung invers: `<F>'(<v>) = <y> -> <v>`

Es gelten dieselben Frage- und Befehlsformen wie beim inversen Funktionswert.

| Größe | Prädikat | Relativprädikat |
| --- | --- | --- |
| Steigung | `hat die Steigung den Wert <y>` | `die Steigung den Wert <y> hat` |
| momentane Änderungsrate | `hat die momentane Änderungsrate den Wert <y>` | `die momentane Änderungsrate den Wert <y> hat` |
| Differenzialquotient | `hat der Differenzialquotient den Wert <y>` | `der Differenzialquotient den Wert <y> hat` |
| Tangentensteigung | `hat die Funktion eine Tangentensteigung von <y>` | `die Tangentensteigung <y> beträgt` |
| Wert | `hat <F>' den Wert <y>` | `<F>' den Wert <y> hat` |

Für `<y> = 0` kommen die sieben bisherigen Sonderformulierungen mit `Extremstellen`
und Stellen mit waagrechter Tangente hinzu.

Anzahl: 5 Größen x 4 Befehlsformen + 7 Sonderformulierungen = **27**.

## 5. Zweite Ableitung direkt: `<a> -> <F>''(<a>)`

Schema: `<B> <Krümmungsgröße> <O>`

| Krümmungsgröße | Frageform | Objekt der Befehlsform |
| --- | --- | --- |
| Wert der zweiten Ableitung | `Welchen Wert hat die zweite Ableitung` | `den Wert der zweiten Ableitung` |
| Krümmung | `Welche Krümmung hat die Funktion` | `die Krümmung der Funktion` |
| Wert | `Welchen Wert hat <F>''` | `den Wert von <F>''` |

Anzahl: 3 Größen x 3 Orte x 4 Befehlsformen = **36**.

## 6. Zweite Ableitung invers: `<F>''(<v>) = <y> -> <v>`

Es gelten dieselben Frage- und Befehlsformen wie beim inversen Funktionswert.

| Größe | Prädikat | Relativprädikat |
| --- | --- | --- |
| Wert der zweiten Ableitung | `hat die zweite Ableitung den Wert <y>` | `die zweite Ableitung den Wert <y> hat` |
| Krümmung | `hat die Krümmung den Wert <y>` | `die Krümmung den Wert <y> hat` |
| Wert | `hat <F>'' den Wert <y>` | `<F>'' den Wert <y> hat` |

Für `<y> = 0` kommen die vier bisherigen Sonderformulierungen mit `Wendestellen` hinzu.

Anzahl: 3 Größen x 4 Befehlsformen + 4 Sonderformulierungen = **16**.

## 7. Differenzenquotient: `<a>, <b> -> (<F>(<b>) - <F>(<a>)) / (<b> - <a>)`

Dabei gilt immer `<a> < <b>`. Beide Stellen sind verschieden und werden in jeder
Frage ausdrücklich angegeben.

Schema: `<B> <Differenzengröße> <Z>`

`<Z>` wird gleichverteilt aus diesen Formulierungen gezogen:

- `zwischen den Stellen <a> und <b>`
- `zwischen <v> = <a> und <v> = <b>`
- `im Intervall [<a>; <b>]`

| Differenzengröße | Frageform | Objekt der Befehlsform |
| --- | --- | --- |
| Differenzenquotient | `Welchen Differenzenquotienten hat die Funktion` | `den Differenzenquotienten der Funktion` |
| mittlere Änderungsrate | `Welche mittlere Änderungsrate hat die Funktion` | `die mittlere Änderungsrate der Funktion` |
| mittlere Änderung | `Welche mittlere Änderung hat die Funktion` | `die mittlere Änderung der Funktion` |
| Sekantensteigung | `Welche Sekantensteigung hat die Funktion` | `die Sekantensteigung der Funktion` |

Anzahl: 4 Größen x 3 Zweipunktangaben x 4 Befehlsformen = **48**.

## 8. Absolute Änderung: `<a>, <b> -> <F>(<b>) - <F>(<a>)`

Dabei gilt immer `<a> < <b>`. Die Richtung der Änderung wird durch die
Von-bis-Formulierung eindeutig festgelegt.

Schema: `<B> absolute Änderung <Z>`

`<Z>` wird gleichverteilt aus diesen Formulierungen gezogen:

- `von der Stelle <a> bis zur Stelle <b>`
- `von <v> = <a> bis <v> = <b>`
- `im Intervall [<a>; <b>]`

Frageform: `Wie groß ist die absolute Änderung der Funktion <Z>?`

Befehlsform: `<B> die absolute Änderung der Funktion <Z>.`

Anzahl: 3 Zweipunktangaben x 4 Befehlsformen = **12**.

## 9. Relative Änderung: `<a>, <b> -> (<F>(<b>) - <F>(<a>)) / <F>(<a>)`

Es gelten dieselben drei Von-bis-Formulierungen wie bei der absoluten Änderung.
Stellen mit `<F>(<a>) = 0` werden ausgeschlossen. Das Ergebnis wird als Dezimalzahl
und nicht automatisch als Prozentwert interpretiert.

Frageform: `Wie groß ist die relative Änderung der Funktion <Z>?`

Befehlsform: `<B> die relative Änderung der Funktion <Z>.`

Anzahl: 3 Zweipunktangaben x 4 Befehlsformen = **12**.

## 10. Bestimmtes Integral direkt

```text
Berechnen Sie den Wert des bestimmten Integrals der Funktion von <v> = <a> bis <v> = <b>.
Berechnen Sie den Wert des bestimmten Integrals der Funktion im Intervall [<a>; <b>].
```

Es gilt `<a> < <b>`. Gesucht ist der vorzeichenbehaftete Integralwert.

## 11. Bestimmtes Integral invers

Eine Grenze und der ganzzahlige Integralwert `<I>` sind gegeben. Die Beispiele
zeigen eine fehlende obere Grenze `b`. Bei fehlender unterer Grenze werden
`a` und die bekannte obere Grenze eingesetzt.

```text
Das bestimmte Integral der Funktion von <v> = <a> bis <v> = b hat den Wert <I>.
Bestimmen Sie alle möglichen Werte der fehlenden Integrationsgrenze.

Das bestimmte Integral der Funktion von <v> = <a> bis <v> = b hat den Wert <I>.
Bestimmen Sie alle möglichen Werte von b.

Das bestimmte Integral der Funktion im Intervall [<a>; b] hat den Wert <I>.
Bestimmen Sie alle möglichen Werte der fehlenden Integrationsgrenze.

Das bestimmte Integral der Funktion im Intervall [<a>; b] hat den Wert <I>.
Bestimmen Sie alle möglichen Werte von b.
```

Gesucht sind alle reellen Grenzen auf der angegebenen Seite der bekannten Grenze.
Die bekannte Grenze selbst ist ausgeschlossen.

## 12. Flächeninhalt direkt

```text
Berechnen Sie den Flächeninhalt zwischen dem Graphen der Funktion und der x-Achse von <v> = <a> bis <v> = <b>.
Berechnen Sie den Flächeninhalt zwischen dem Graphen der Funktion und der x-Achse im Intervall [<a>; <b>].
```

Es gilt `<a> < <b>`. Teilflächen unterhalb der x-Achse zählen positiv.
Der Rechenweg teilt das Intervall an den inneren Nullstellen und zeigt die
Summe der Teilintegrale. Bei negativen Teilintegralen steht das gesamte
Teilintegral in Betragsstrichen.

## 13. Stammfunktion durch einen Punkt

```text
Bestimme die Stammfunktion von <F>, die durch den Punkt (<a>|<I>) geht.
```

Der Punkt legt die Integrationskonstante fest. Eingabe als Polynom in der
Variablen der gegebenen Funktion, zum Beispiel `x^3/3 + 2x - 1`. Brüche,
Dezimalzahlen, Klammern und äquivalente Termumformungen werden erkannt.
Jeder Nenner muss sich zu einer von null verschiedenen Konstanten vereinfachen.
Nach dem Zusammenfassen gilt für jeden Koeffizienten einschließlich des
konstanten Terms eine absolute Toleranz von 0,2. Fehlende Terme haben den
Koeffizienten 0.

## Umfang und Eindeutigkeit

Das aktive Schema umfasst insgesamt **275 Formulierungen** für numerische Fragen und die Stammfunktion.
Die vier inversen Integralformulierungen sind jeweils für beide gesuchten Grenzen
einsetzbar. Numerische Fragen mit gleichem Rechenweg werden in einer Runde nur
einmal erzeugt.

## Funktionsgraphen

Der Trainer wechselt zwischen den Graphen von `f′`, `f″`, `F` und `f`.
Die Beschriftung nennt die dargestellte Funktion und zeigt bei `F` den
Zusammenhang `F′ = f`. Die acht Aufgaben jeder Runde erscheinen in
zufälliger Reihenfolge.

| Dargestellt | Einzelfragen | Aufgaben mit je fünf Aussagen | Graphische Zuordnung |
| --- | --- | --- | --- |
| `F` | 5 | 2 | Ableitung `f` |
| `f` | 4 | 2 | Ableitung `f′` und Stammfunktion `F` |
| `f′` | 4 | 2 | Ableitung `f″` und Stammfunktion `f` |
| `f″` | 5 | 2 | Stammfunktion `f′` |

Wenn der Graph von `f` oder `F` gegeben ist, nutzt der Trainer die direkt
ablesbaren Varianten aus diesem Katalog. Bei `F` entfällt Typ 13. Das
Vorzeichen von `f(x)` lässt sich aus der Steigung von `F` ablesen.

| Typ | Auswahl im Graphentrainer |
| --- | --- |
| 1 | Stelle und Funktionswert liegen auf beschrifteten Ticks. |
| 2 | Der Zielwert und alle reellen Schnittstellen sind ablesbar. Bei Parabeln sind sichtbar unerreichbare Zielwerte möglich. |
| 3 | Nur das Vorzeichen der Steigung an einem x-Tick, als Auswahlfrage. |
| 4 | Alle Stellen mit waagrechter Tangente an beschrifteten x-Ticks. |
| 5 | Nur das Vorzeichen der Krümmung oder zweiten Ableitung an einem x-Tick, als Auswahlfrage. |
| 6 | Alle Wendestellen an beschrifteten x-Ticks. Bei Parabeln ist die Lösung leer. |
| 7–9 | Beide Endpunkte liegen auf Rasterkreuzungen. Für relative Änderung gilt zusätzlich ein von null verschiedener Anfangswert. |
| 10 | Nur das Vorzeichen des bestimmten Integrals, als Auswahlfrage. Der Graph liegt im Intervall einseitig zur Achse oder zeigt erkennbare symmetrische Aufhebung. |
| 11–12 | Entfallen im Graphentrainer. |
| 13 | Nur die Steigungsrichtung der Stammfunktion an einem x-Tick, als Auswahlfrage. |

Die Auswahlfragen 3, 5 und 10 bieten `Negativ`, `Null` und `Positiv`.
Bei Typ 13 lauten die Antworten `Fällt`, `Waagrechte Tangente` und `Steigt`.

```text
Welches Vorzeichen hat die Steigung des Graphen bei x = <a>?
Welches Vorzeichen hat die Krümmung des Graphen bei x = <a>?
Welches Vorzeichen hat die zweite Ableitung bei x = <a>?
Welches Vorzeichen hat das bestimmte Integral im Intervall [<a>; <b>]?
Steigt oder fällt eine Stammfunktion von <F> bei x = <a>, oder hat sie dort eine waagrechte Tangente?
```

Aussagen-Aufgaben verwenden sichtbare x-Ticks. Aussagen über Änderungen
verwenden Rasterkreuzungen an beiden Endpunkten. Vergleiche mit dem exakten
Wert einer momentanen Änderungsrate entfallen. `Keine Lösung` ist auch bei
Auswahl- und Aussagen-Aufgaben als eigene Checkbox verfügbar.

### Ableitungsgraphen

| Dargestellt | Rückschlüsse |
| --- | --- |
| `f′` | Die Höhe zeigt die Steigung von `f`. Die Steigung des gezeigten Graphen zeigt das Vorzeichen von `f″` und damit die Krümmung von `f`. Ein Vorzeichenwechsel von `f′` zeigt eine Extremstelle von `f`. Ein Vorzeichenwechsel der Steigung von `f′` zeigt eine Wendestelle von `f`. |
| `f″` | Die Höhe zeigt die Krümmung von `f` und die Steigung von `f′`. Ein Vorzeichenwechsel von `f″` zeigt eine Wendestelle von `f` und eine Extremstelle von `f′`. |

Die Fragen betreffen auch Monotonie und den Vergleich zweier Höhen der
jeweils niedrigeren Ableitungsordnung. Steigt zum Beispiel `f` im gesamten
Intervall, ist sein Wert am rechten Ende größer. Mit aktivierter Integraloption
kann eine klare Symmetrie zeigen, dass beide Höhen gleich sind. Absolute
Höhen der zugehörigen Stammfunktion erfordern einen zusätzlichen Punkt.

Wenn `f′` dargestellt ist, kommt das Vorzeichen von `f″` in einer
Einzelfrage und in beiden Aussagensätzen vor. Beispiele:

```text
Wie ist der Graph von <F> bei x = <a> gekrümmt?
Welches Vorzeichen hat f″(<a>)?
Es gilt f″(<a>) = 0.
Wie liegt der Graph von <F> bei x = <b> im Vergleich zu x = <a>?
Die Funktion <F> ist im Intervall [<a>; <b>] streng monoton steigend.
Hat <F> bei x = <a> eine Wendestelle?
```

Diese Runden verwenden qualitative Auswahlfragen und Fünfer-Aussagensätze.
Hoch-, Tief- und Wendestellen stehen ab Terminologiestufe 3 zur Verfügung.

### Ableitungs- und Stammfunktionsgraphen zuordnen

Die Zuordnungsaufgaben zeigen jeweils vier Graphen mit gemeinsamer
Skalierung. Der sichtbare y-Bereich umfasst die Kurven mit einem kleinen Rand.
Die Frage nennt die gesuchte Funktion passend zur gegebenen. Ist
`Gegeben ist f′(x)` beschriftet, ergeben sich zum Beispiel:

```text
Welcher Graph zeigt f″(x)?
Welche Graphen können f(x) darstellen? Wähle alle passenden aus.
```

Zur Ableitung passt genau ein Graph. Zur Stammfunktion passen ein oder zwei
Graphen. Ein richtiges Paar unterscheidet sich um eine vertikale Verschiebung.
Auch falsche Kandidaten können ein solches Paar bilden. Weitere Ablenkungen
verwenden einen falschen Grad, eine andere Ableitungsordnung, eine horizontale
Verschiebung oder eine Spiegelung an der x-Achse.
