# Fence Planner Pro

> **Diller:** [English](../../README.md) | [Español](README.es.md) | [Português (Brasil)](README.pt-BR.md) | [Français](README.fr.md) | [Deutsch](README.de.md) | [Italiano](README.it.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | [简体中文](README.zh-CN.md) | [हिन्दी](README.hi.md) | [Bahasa Indonesia](README.id.md) | **Türkçe** | [العربية](README.ar.md)

Yükleniciler ve bireysel kullanıcılar için çit metraj hesaplayıcı: beş çit türü için metrik ve emperyal birimlerde direk aralığı, çukur, beton, malzeme ve maliyet hesabı (50 eyalet don derinliği verisiyle).

Hesaplama yapmak için abonelik, satın alma veya hesap gerekmez — hesap yalnızca projelerinizi ve fiyat listenizi cihazlar arasında eşitlemek içindir.

- Web uygulaması: https://fence-planner.web.app
- Android: paket `app.fenceplanner.pro`

## Özellikler

- **Direk aralığı ve sayımı:** Ara, uç, köşe ve kapı direkleri; rüzgar, yükseklik ve malzemeye göre otomatik aralık düşürme.
- **Çukurlar:** Don sınırına ve çakıl drenaj tabanına göre çap ve gömme derinliği.
- **Beton:** Hacim, alınacak torba sayısı ve fire payı.
- **Malzemeler:** Gerçek işlenmiş ölçülere göre tahtalar, raylar, paneller, tel örgü ve hırdavat.
- **PDF Teklif & CSV Alışveriş Listesi:** Doğrudan telefondan paylaşılabilir çıktılar.
- **Özel fiyat listesi:** Kendi tedarikçi fiyatlarınızı ve montaj işçiliği oranınızı kullanın.
- **Karşılaştırma & Senaryolar:** 2–4 projeyi yan yana kıyaslayın, farklı aralık ve yükseklikleri deneyin.
- **Fotoğraftan ölç:** Cihaz içinde direk sayımı (Play sürümünde isteğe bağlı bulut YZ desteği).
- **Çevrimdışı çalışır:** İki bulut YZ özelliği dışında her şey internet olmadan çalışır.

## Derleme ve Testler

```bash
npm install
npm test
npm run typecheck
npm run lint
node tools/sync-android-flavors.mjs
cd android && ./gradlew lintFossDebug testFossDebugUnitTest testPlayDebugUnitTest
```
