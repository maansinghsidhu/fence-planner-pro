# Fence Planner Pro

> **Lingue:** [English](../../README.md) | [Español](README.es.md) | [Português (Brasil)](README.pt-BR.md) | [Français](README.fr.md) | [Deutsch](README.de.md) | **Italiano** | [日本語](README.ja.md) | [한국어](README.ko.md) | [简体中文](README.zh-CN.md) | [हिन्दी](README.hi.md) | [Bahasa Indonesia](README.id.md) | [Türkçe](README.tr.md) | [العربية](README.ar.md)

Un computo recinzioni per posatori e fai-da-te: interasse pali, plinti, calcestruzzo, materiali e costi per cinque tipi di recinzione, in unità metriche e imperiali, con profondità di gelo per 50 stati.

Non serve alcun abbonamento né account per eseguire i calcoli — l’account serve solo a sincronizzare progetti e listino tra dispositivi.

- Web app: https://fence-planner.web.app
- Android: pacchetto `app.fenceplanner.pro`

## Cosa fa

Il motore calcola per qualsiasi tracciato:

- **Interasse e numero pali.** Pali intermedi, finali, d’angolo e cancello, riducendo l’interasse se vento, altezza o materiale lo richiedono.
- **Fori.** Diametro, infissione e profondità per tipologia di palo rispetto alla linea di gelo, con letto drenante in ghiaia.
- **Calcestruzzo.** Volume, numero di sacchi e margine di sfrido.
- **Materiali.** Tavole, correnti, pannelli, rete, ferramenta e tenditori calcolati sulle dimensioni effettive piallate.
- **Costi.** Fascia min-max per voce con fonte e data.

Cinque tipologie: legno oscurante, steccato, rete metallica, PVC oscurante, staccionata pali e correnti.

Strumenti inclusi:

- **Preventivo PDF.** Documento completo condivisibile dal telefono.
- **Listino personale.** I tuoi prezzi fornitore e la tua tariffa di posa.
- **Confronto progetti.** Da due a quattro progetti affiancati con evidenza delle differenze.
- **Simulazione (What if).** Costi con altri interassi, altezze o con/senza posa.
- **Lista acquisti.** Esportazione CSV per il magazzino edile.
- **Misura da foto.** Conteggio pali locale sul dispositivo (con supporto IA cloud opzionale in Play).
- **Consulente IA.** Secondo parere tecnico su pendenze e cantiere (edizione Play).
- **Funziona senza rete.** Tutto tranne le due funzioni IA cloud lavora offline.

## Compilazione e test

```bash
npm install
npm test
npm run typecheck
npm run lint
node tools/sync-android-flavors.mjs
cd android && ./gradlew lintFossDebug testFossDebugUnitTest testPlayDebugUnitTest
```
