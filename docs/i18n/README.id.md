# Fence Planner Pro

> **Bahasa:** [English](../../README.md) | [Español](README.es.md) | [Português (Brasil)](README.pt-BR.md) | [Français](README.fr.md) | [Deutsch](README.de.md) | [Italiano](README.it.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | [简体中文](README.zh-CN.md) | [हिन्दी](README.hi.md) | **Bahasa Indonesia** | [Türkçe](README.tr.md) | [العربية](README.ar.md)

Kalkulator estimasi pagar untuk kontraktor dan DIY: jarak tiang, lubang pondasi, beton, material, dan biaya untuk lima jenis pagar dalam satuan metrik dan imperial, lengkap dengan kedalaman beku 50 negara bagian.

Tidak perlu langganan, pembelian, atau akun untuk berhitung — akun hanya dipakai untuk menyinkronkan proyek dan daftar harga antar perangkat.

- Aplikasi web: https://fence-planner.web.app
- Android: paket `app.fenceplanner.pro`

## Fitur Utama

- **Jarak dan jumlah tiang:** Tiang jalur, ujung, sudut, dan gerbang dengan penyesuaian otomatis terhadap angin, tinggi, dan material.
- **Lubang pondasi:** Diameter, kedalaman tanam, dan total kedalaman dengan lapisan drainase kerikil.
- **Beton:** Volume, jumlah sak yang dibeli, serta cadangan sisa.
- **Material:** Papan, palang, panel, jaring kawat, dan perangkat keras dihitung dengan ukuran aktual.
- **Kutipan PDF & Daftar Belanja CSV:** Ekspor profesional langsung dari ponsel.
- **Buku harga pribadi:** Ganti harga panduan dengan harga pemasok dan tarif tukang Anda sendiri.
- **Bandingkan & Simulasi What-If:** Bandingkan 2–4 proyek dan uji variasi jarak atau tinggi pagar.
- **Ukur dari foto:** Penghitung tiang lokal di ponsel (dengan opsi AI cloud di edisi Play).
- **Berfungsi tanpa sinyal:** Semua fitur selain dua fitur AI cloud berjalan 100% offline.

## Build & Pengujian

```bash
npm install
npm test
npm run typecheck
npm run lint
node tools/sync-android-flavors.mjs
cd android && ./gradlew lintFossDebug testFossDebugUnitTest testPlayDebugUnitTest
```
