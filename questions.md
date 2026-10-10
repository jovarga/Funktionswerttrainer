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
sie aktiv, stammen genau zwei der acht Fragen aus diesen drei Typen.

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

## Umfang und Eindeutigkeit

Das aktive Schema erzeugt insgesamt **266 Formulierungen**. Innerhalb einer Funktion
darf jeder angezeigte Rechenweg nur einmal vorkommen. Dadurch können mathematisch
gleichwertige Formulierungen nicht gemeinsam in einem Fragensatz erscheinen.
