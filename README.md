# Kasaba Parkuru

Gerçekçi ışıklandırmalı 3B parkur oyunu. 30 bölüm, 11 uzun parkur, Günün Parkuru, Sonsuz Koşu ve online yarış. Aynı oyun web'de (alan adı üzerinden), iOS'ta ve Android'de çalışır.

## Mimari

- **Oyun ve tüm arayüz** (`game/`): Three.js ile yazılmış, tek HTML dosyasına derlenen oyun. Menüler, ayarlar, tanıtım, mağaza ve yasal metinler de burada; web ve mobil aynı ekranları gösterir.
- **Flutter kabuğu** (`lib/`): oyunu uygulamanın içindeki yerel sunucudan (`127.0.0.1:47123`) WebView'da açar ve yerel hizmetleri sağlar: AdMob reklamları, RevenueCat satın alma, titreşim, paylaşım, Android geri tuşu.
- **Köprü:** oyun `KPHost.postMessage` ile istek gönderir (`interstitial`, `rewarded`, `banner`, `buyNoAds`, `restore`, `privacyOptions`, `haptic`, `share`, `exit`, `deleteData`); kabuk `window.KPNative.resolve(id, sonuç)` ve `window.KPNative.state({...})` ile yanıt verir. Ayrıntılar `lib/bridge.dart` ve `game/src/platform.js` içinde.

## Gelir modeli

- Ücretsiz oyun, reklamlı.
- Geçiş reklamı en fazla 3 bölümde bir ve en az 2 dakika arayla, yalnız "Sonraki bölüm"e basınca. Oyun sırasında hiç reklam yok.
- Ödüllü reklam her zaman oyuncunun seçimi: Sonsuz Koşu'da bir can daha, çok zorlanılan bölümü atlama.
- Ana menüde alt banner (yalnız uygulamada).
- "Reklamları kaldır": tek seferlik satın alma (RevenueCat entitlement `no_ads`).
- Web: AdSense H5 Games (`adBreak`). `game/src/config.js` içindeki `adsenseClient` doluysa açılır.

## Geliştirme

```bash
cd game && npm ci && npm run build   # oyunu derler, assets/game/index.html'i günceller
flutter pub get
flutter run
```

Varsayılan olarak Google'ın **test reklam kimlikleri** kullanılır ve satın alma kapalıdır.

### Kimlikler

| Ne | Nerede |
|---|---|
| Firebase (web yapılandırması) | `game/src/config.js` → `firebase` (proje: `kasaba-parkuru`) |
| AdMob uygulama kimlikleri | Android: `android/app/build.gradle.kts` (release), iOS: `ios/Flutter/Release.xcconfig` |
| AdMob reklam birimleri | `lib/services/ad_ids.dart`. Yayın derlemesi gerçek, debug derlemesi Google test kimliklerini kullanır |
| RevenueCat SDK anahtarları | `--dart-define=RC_KEY_ANDROID=goog_… --dart-define=RC_KEY_IOS=appl_…` |
| AdSense (web) | `game/src/config.js` → `adsenseClient` |

Android imza anahtarı `android/key.properties` dosyasından okunur; bu dosya ve `.jks` repoya girmez.

> Her PR'da GitHub Actions oyunu derler, `flutter analyze` ve `flutter test` çalıştırır ve debug APK üretir. Bölümlerin bitirilebilirliği otomatik bir oyuncuyla (bot) test edilir.

Belgeler: [SPEC.md](SPEC.md) ürün özeti, [DECISIONS.md](DECISIONS.md) kararlar, [PROGRESS.md](PROGRESS.md) ilerleme, [playbook.md](playbook.md) yayın rehberi.

## Klasör yapısı

```
game/src/          oyun motoru ve arayüz (main.js, engine.js, platform.js, legal.js, config.js …)
assets/game/       derlenmiş oyun (tek dosya)
lib/main.dart      kabuk: WebView, banner, geri tuşu
lib/bridge.dart    oyun ↔ yerel hizmet köprüsü
lib/local_server.dart              oyunu 127.0.0.1'den sunar
lib/services/      AdMob, RevenueCat ve boş (test) uygulamaları
```
