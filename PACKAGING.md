# Desktop-Pakete

Der erste Prototyp wird mit Tauri 2 für x86-64 gebaut. Die drei Zielartefakte sind:

- Windows: `funktionswerttrainer.exe`
- macOS: `Funktionswerttrainer_0.1.0_x64.dmg`
- Linux: `Funktionswerttrainer_0.1.0_amd64.AppImage`

## Automatischer Build

Der Workflow `.github/workflows/desktop-build.yml` baut jedes Ziel auf einem nativen
GitHub-Runner. Er kann unter **Actions > Desktop builds > Run workflow** gestartet
werden. Alternativ startet ein Tag mit dem Präfix `prototype-` den Build.

Nach dem Lauf stehen die drei Pakete als Workflow-Artefakte zum Download bereit.

## Lokaler Build

Die Webtests und der Desktop-Build werden mit folgenden Befehlen ausgeführt:

```sh
npm test
npm run desktop:build
```

Für den Linux-Build müssen vorher die Tauri-Systempakete installiert sein:

```sh
sudo apt-get install libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev patchelf
```

Die Pakete des ersten Prototyps sind nicht signiert. Windows SmartScreen und macOS
Gatekeeper können deshalb beim ersten Start eine Sicherheitswarnung anzeigen.
