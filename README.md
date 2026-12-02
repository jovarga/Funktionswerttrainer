# Funktionswerttrainer

Erster Prototyp einer deutschsprachigen Lernanwendung für Funktionswerte,
Ableitungen und Kurvendiskussion. Die Oberfläche läuft als PWA im Browser und
kann mit Tauri als Desktop-Anwendung für Windows, macOS und Linux gebaut werden.

## Projektstand und Agenten

Der aktuelle Implementierungsstand, die Architektur, wichtige Regeln und offene
Arbeiten stehen in [`PROJECT_STATE.md`](PROJECT_STATE.md). Neue Agenten sollen
diese Datei zuerst lesen und gemäß [`AGENTS.md`](AGENTS.md) bei Änderungen aktuell halten.

## Entwicklung

Voraussetzung ist Node.js 20 oder neuer.

```sh
npm ci
npm run dev
```

Tests und Produktions-Build:

```sh
npm test
npm run build
```

Der Fragenkatalog befindet sich in [`questions.md`](questions.md). Alle dort
aufgeführten Fragen werden durch einen automatisierten Test mit den implementierten
Vorlagen abgeglichen.

## Desktop-Pakete

Die Tauri-Konfiguration liegt unter `src-tauri`. Lokale Builds und der vorbereitete
GitHub-Actions-Workflow sind in [`PACKAGING.md`](PACKAGING.md) beschrieben.
