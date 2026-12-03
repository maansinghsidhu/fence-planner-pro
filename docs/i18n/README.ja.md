# Fence Planner Pro

> **言語:** [English](../../README.md) | [Español](README.es.md) | [Português (Brasil)](README.pt-BR.md) | [Français](README.fr.md) | [Deutsch](README.de.md) | [Italiano](README.it.md) | **日本語** | [한국어](README.ko.md) | [简体中文](README.zh-CN.md) | [हिन्दी](README.hi.md) | [Bahasa Indonesia](README.id.md) | [Türkçe](README.tr.md) | [العربية](README.ar.md)

施工業者・DIY向けのフェンス拾い出し計算アプリです。5種類のフェンスに対応し、支柱ピッチ、基礎穴、コンクリート袋数、資材数量、概算費用をメートル法・ヤードポンド法の両方で算出します（全50州の凍結深度データ内蔵）。

計算やPDF出力にサブスクリプションやアカウント登録は一切不要です。アカウントは端末間での案件・単価表同期のみに使用します。

- Webアプリ: https://fence-planner.web.app
- Android: パッケージ `app.fenceplanner.pro`

## 主な機能

- **支柱ピッチと本数計算:** 中間・端末・コーナー・門柱の本数を算出し、風荷重や高さに応じたピッチ制限を自動説明。
- **基礎穴仕様:** 凍結深度と砕石水抜き層を考慮した掘削径・根入れ・総深さ。
- **コンクリート計算:** 必要体積、購入袋数、施工ロス分を一括算出。
- **実寸資材リスト:** 呼び寸ではなく実際の仕上がり幅で板材・横桟・金網・金物を拾い出し。
- **PDF見積書・CSV出力:** 基礎穴仕様表と見積書をPDF共有、買出リストをCSV出力。
- **独自単価表:** 仕入値や施工単価を自由に上書き可能。
- **案件比較 & What-If試算:** 最大4案件の比較、ピッチ・高さ変更時の試算表。
- **写真から計測:** 端末上で支柱本数をカウント（Play版では任意のクラウドAI補助も利用可能）。
- **完全オフライン対応:** 2つのクラウドAI機能を除き、電波のない現場でもすべてオフライン動作します。

## ビルドとテスト

```bash
npm install
npm test
npm run typecheck
npm run lint
node tools/sync-android-flavors.mjs
cd android && ./gradlew lintFossDebug testFossDebugUnitTest testPlayDebugUnitTest
```
