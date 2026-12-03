# Fence Planner Pro

> **Langues :** [English](../../README.md) | [Español](README.es.md) | [Português (Brasil)](README.pt-BR.md) | **Français** | [Deutsch](README.de.md) | [Italiano](README.it.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | [简体中文](README.zh-CN.md) | [हिन्दी](README.hi.md) | [Bahasa Indonesia](README.id.md) | [Türkçe](README.tr.md) | [العربية](README.ar.md)

Un métré complet de clôture pour professionnels et particuliers : entraxe des poteaux, fondations, béton, matériaux et coûts pour cinq types de clôture, en unités métriques et impériales, avec profondeur hors gel pour 50 États.

Aucun compte ni abonnement n’est requis pour calculer — un compte sert uniquement à synchroniser vos projets et tarifs entre appareils.

- Application web : https://fence-planner.web.app
- Android : paquet `app.fenceplanner.pro`

## Fonctionnalités

Le moteur calcule pour chaque tracé :

- **Entraxe et nombre de poteaux.** Poteaux courants, d’extrémité, d’angle et de portail, avec réduction automatique selon matériau, vent ou hauteur.
- **Fouilles.** Diamètre, ancrage et profondeur par type de poteau, selon la ligne de gel, avec lit drainant en gravier.
- **Béton.** Volume, nombre de sacs à acheter et marge de perte.
- **Matériaux.** Planches, lisses, panneaux, grillage, quincaillerie, attaches — calculés sur la largeur rabotée réelle.
- **Coût.** Fourchette basse-haute par ligne avec source et date.

Cinq types de clôtures : bois occultant, bois à piquets, grillage souple, PVC occultant, poteaux et lisses.

Outils complémentaires :

- **Devis PDF.** Document complet avec tableau des fondations et coûts, partageable sur mobile.
- **Votre propre tarif.** Vos prix fournisseurs et votre taux horaire de pose.
- **Comparer les projets.** De deux à quatre chantiers côte à côte.
- **Simulations (What if).** Impact d’autres entraxes, hauteurs ou de la pose incluse.
- **Liste d’achat.** Export CSV pour le négoce.
- **Mesurer sur photo.** Comptage local sur l’appareil (et secours IA cloud optionnel en version Play).
- **Conseiller IA.** Second avis technique sur le chantier (version Play).
- **Hors ligne natif.** Fonctionne sans réseau sur chantier.

## Compilation et tests

```bash
npm install
npm test
npm run typecheck
npm run lint
node tools/sync-android-flavors.mjs
cd android && ./gradlew lintFossDebug testFossDebugUnitTest testPlayDebugUnitTest
```
