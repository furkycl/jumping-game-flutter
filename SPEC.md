# Kasaba Parkuru — Ürün özeti

**Ne:** Gerçekçi grafikli, 3B bir parkur oyunu. Oyuncu dört karakterden birini seçip platformlar arasında koşar, zıplar, tuzaklardan kaçar ve süreye karşı yarışır.

**Kimin için:** Kısa oturumlarla oynayan, rekabeti seven 12+ yaş oyuncular. Telefonda tek elle değil, iki başparmakla oynanır.

**Platformlar:** iOS, Android (Flutter kabuğu + gömülü WebGL oyun motoru) ve tarayıcı (aynı motor, kendi alan adında).

## Oyun içeriği
- 30 bölüm, 3 dünya (Yeşil Vadi, Kızıl Kanyon, Buz Kalesi); zekâ bölümleri dahil
- 11 uzun parkur (Neon Gece ve Okyanus Adaları dünyaları dahil)
- Günün Parkuru: her gün herkese aynı, tohumlu rastgele parkur
- Sonsuz Koşu: 3 canla gidilen en uzun mesafe
- Online yarış: bekleme alanı, eşzamanlı başlangıç, ilk bitiren kazanır
- Madalyalar, hayalet koşu, skor tabloları

## Ekranlar
1. Açılış (splash)
2. Tanıtım (ilk açılışta, 3 sayfa, animasyonlu)
3. Ana menü: oyna, modlar, karakter, skor tablosu, mağaza, ayarlar
4. Bölüm seçimi (dünya sekmeleri)
5. Oyun ekranı (tam ekran 3B, HUD, duraklatma)
6. Sonuç ekranı (süre, madalya, rekor, reklamlı ödül)
7. Skor tablosu (bölüm, toplam, günlük, sonsuz, online)
8. Mağaza / Reklamsız sürüm
9. Ayarlar: ses, grafik kalitesi, hayalet, dil, oyuncu adı, gizlilik, kullanım şartları, verilerimi sil, reklam izinleri

## Gelir modeli
- Ücretsiz oyun
- Mobil: AdMob (menülerde banner, bölüm aralarında sınırlı geçiş reklamı, isteğe bağlı ödüllü reklam: ekstra can, devam et)
- Web: Google AdSense, H5 Games reklam API'si (adBreak) ile geçiş ve ödüllü reklam
- Uygulama içi satın alma: "Reklamsız" (tek seferlik, kalıcı)

## Arka uç
Firebase: Anonymous Auth, Firestore (skor tabloları, günlük ve sonsuz sıralama), Realtime Database (online yarış bekleme alanı ve konumlar), Hosting (web sürümü ve gizlilik/şartlar sayfaları).
