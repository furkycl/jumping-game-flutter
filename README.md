# Kasaba Parkuru (Flutter)

30 bölümlük, üç dünyalı 3B parkur oyunu. Menüler, bölüm seçimi, sonuç ekranı, ayarlar ve skor tablosu Flutter ile yazıldı. 3B oyun motoru (Three.js / WebGL) `assets/game/index.html` dosyasında. Bu dosya internet gerektirmez ve uygulamanın içinde tam ekran bir WebView'da çalışır.

## Ne var?

- **11 uzun parkur:** Hızlı Tur'dan 406 metrelik Gece Maratonu'na kadar; gece ve okyanus dünyaları dahil. Hepsi en baştan açık. (Günün Parkuru ve Sonsuz Koşu modları şimdilik yalnız web sürümünde.)
- **30 bölüm, 3 dünya:** Yeşil Vadi, Kızıl Kanyon ve Buz Kalesi. Zorluk adım adım artıyor. "Zekâ" etiketli bölümlerde bulmaca çözmek gerekiyor: renk blokları, Simon dizisi, portal labirenti, görünmez yol, hafıza karoları ve gölge ipucu.
- **Mekanikler:** hareketli, çöken ve kaybolan platformlar; yaylar ve hız pedleri; dönen diskler; süpürgeler ve sarkaç baltalar; zamanlı dikenler ve lazerler; rüzgâr ve hava akımı; buz; portallar; yükselen lav ve su.
- **Karakterler:** gerçek oranlı dört karakter (Şövalye, Android, Parkurcu, Büyücü). Dirsek, diz, omurga ve boyun eklemleri var. Koşu, zıplama, düşme, iniş sönümü, savrulma, buzda kayma, rüzgâra eğilme ve sevinç animasyonları prosedürel.
- **Rekabet:** süre ve madalyalar (altın, gümüş, bronz), en iyi koşunun hayaleti, cihaz içi çok oyunculu skor tablosu ve sonucu kopyalayıp paylaşma.

## Online yarış hakkında

Online yarış modu (bekleme alanı, eşzamanlı başlangıç, ilk bitirenin kazandığı yarışlar ve galibiyet sıralaması) şimdilik yalnızca claude.ai'deki web sürümünde çalışıyor. Bu mod Claude'un canlı oda altyapısını kullanıyor; o altyapı Flutter uygulamasının içinde yok. Uygulamada online yarış istersen kendi sunucun gerekir. Firebase Realtime Database ya da bir WebSocket sunucusu kullanılabilir. Oyun tarafındaki mantık `game/src/main.js` dosyasının "Online yarış" bölümünde. Oradaki `room` çağrılarını kendi sunucuna bağlayan küçük bir katman yazman yeterli.

## Çalıştırma

Gerekenler: Flutter 3.24 veya üstü.

```bash
flutter create --org com.kasaba --platforms android,ios .   # android/ ve ios/ klasörlerini üretir; lib/ ve pubspec.yaml'a dokunmaz
flutter pub get
flutter run
```

- **Android:** En az Android 5.0 (API 21) ve WebGL destekli bir WebView gerekir. Güncel Android cihazlarda WebGL zaten var.
- **iOS:** Ek ayar gerekmez.
- Eski telefonlarda takılma olursa Ayarlar'dan **Grafik kalitesi: Düşük** seç.

> Her PR'da GitHub Actions oyunu derler, `flutter analyze` ve `flutter test` çalıştırır. Bölümlerin bitirilebilirliği otomatik bir oyuncuyla (bot) test edilir.

Belgeler: [SPEC.md](SPEC.md) ürün özeti, [DECISIONS.md](DECISIONS.md) kararlar, [PROGRESS.md](PROGRESS.md) ilerleme, [playbook.md](playbook.md) yayın rehberi.

## Klasör yapısı

```
lib/
  main.dart                    tema, uygulama durumu (AppScope)
  app_state.dart               oyuncular, rekorlar, hayaletler, ayarlar (shared_preferences)
  levels_meta.dart             bölüm adları ve madalya süreleri (oyundan otomatik üretilir)
  services/leaderboard_service.dart   skor tablosu arayüzü + cihaz içi uygulama
  screens/                     ana ekran, bölüm seçimi, oyun, skor tablosu, ayarlar
assets/game/index.html         derlenmiş 3B oyun (tek dosya, çevrimdışı)
game/                      oyun motorunun kaynak kodu
```

## Flutter ↔ oyun köprüsü

- **Oyundan Flutter'a:** `KPHost` JavaScript kanalı üzerinden JSON mesajlar gelir:
  - `{type:'ready'}`
  - `{type:'finish', level, time, deaths, medal, pb, ghost}`
  - `{type:'pause'}`
  - `{type:'death', n}`
- **Flutter'dan oyuna:** `window.KP.start({level, char, quality, best, ghost})`, ayrıca `KP.pause()`, `KP.resume()`, `KP.restart()`.
- Oyun, `KPHost` kanalını görünce kendi HTML menülerini gizler. Menüleri Flutter yönetir.

## Oyunu değiştirmek

```bash
cd game
npm ci
npm run build   # dist/index.html üretir, assets/game/ içine kopyalar, lib/levels_meta.dart'ı yeniler
```

Bölümler `game/src/levels.js` dosyasında. Koordinatlar metre gibi düşünülebilir: ileri −z yönü, y yukarı. Her platformun **üst yüzey** yüksekliği verilir.

Değişiklikten sonra bölümlerin hâlâ bitirilebildiğini botla kontrol edebilirsin:

```bash
python3 -m http.server 8766 &
python3 test/runbot.py
```

Bunun için Playwright gerekir.

## Çevrim içi skor tablosu eklemek

`LeaderboardService` arayüzünü uygulayan bir sınıf yaz; örneğin Firebase Firestore'da `scores/{oyuncuId}` belgelerine yazan bir sınıf. Sonra `GameScreen` içinde `recordFinish`'ten sonra `submit` çağır, `LeaderboardScreen`'de de `LocalLeaderboard` yerine bu sınıfı kullan. Hile koruması için süreleri sunucu tarafında makul sınırlarla (en iyi bot süresinin altı) doğrulaman önerilir.
