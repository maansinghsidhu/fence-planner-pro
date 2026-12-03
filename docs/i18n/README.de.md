# Fence Planner Pro

> **Sprachen:** [English](../../README.md) | [Español](README.es.md) | [Português (Brasil)](README.pt-BR.md) | [Français](README.fr.md) | **Deutsch** | [Italiano](README.it.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | [简体中文](README.zh-CN.md) | [हिन्दी](README.hi.md) | [Bahasa Indonesia](README.id.md) | [Türkçe](README.tr.md) | [العربية](README.ar.md)

Ein Zaun-Aufmaßrechner für Handwerker und Heimwerker: Pfostenabstand, Bohrlöcher, Beton, Materialien und Kosten für fünf Zauntypen, metrisch und imperial, inklusive Frosttiefen für 50 Bundesstaaten.

Für die Kalkulation ist weder ein Abo noch ein Konto erforderlich — ein Konto synchronisiert lediglich Projekte und eigene Preislisten zwischen Geräten.

- Web-App: https://fence-planner.web.app
- Android: Paket `app.fenceplanner.pro`

## Funktionsumfang

Die Berechnungs-Engine ermittelt für jede Zaunanlage:

- **Pfostenabstand und Stückzahl.** Zwischen-, End-, Eck- und Torpfosten mit automatischer Reduzierung bei Windlast, Höhe oder Materialgrenzen.
- **Fundamente.** Durchmesser, Einbindetiefe und Gesamttiefe je Pfostentyp inklusive Frostgrenze und Schotterdrainage.
- **Beton.** Volumen, benötigte Sackzahl und Verschnittzuschlag.
- **Materialien.** Bretter, Riegel, Paneele, Geflecht und Beschläge mit realen Istmaßen statt Nennmaßen.
- **Kosten.** Preisspanne pro Position mit Quelle und Stand.

Fünf Zauntypen: Sichtschutz Holz, Staketenzaun, Maschendraht, PVC-Sichtschutz und Koppelzaun.

Weitere Werkzeuge:

- **PDF-Angebot.** Komplettes Aufmaß mit Bohrloch- und Materialliste direkt teilbar.
- **Eigene Preisliste.** Eigene Händlerpreise und Montagesätze.
- **Projektvergleich.** Zwei bis vier Projekte nebeneinander vergleichen.
- **Was-wäre-wenn.** Auswirkungen anderer Abstände, Höhen oder Montagekosten.
- **Einkaufsliste.** Export als CSV für den Baustoffhandel.
- **Per Foto messen.** Lokale Pfostenzählung direkt auf dem Smartphone (optional Cloud-KI in der Play-Edition).
- **KI-Berater.** Zweitmeinung zu Hanglage, Wind und Baustellenfragen (Play-Edition).
- **Ohne Netz nutzbar.** Alles außer den beiden Cloud-KI-Funktionen läuft vollständig offline.

## Entwicklung & Tests

```bash
npm install
npm test
npm run typecheck
npm run lint
node tools/sync-android-flavors.mjs
cd android && ./gradlew lintFossDebug testFossDebugUnitTest testPlayDebugUnitTest
```
