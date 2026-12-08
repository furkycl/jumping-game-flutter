# İlerleme

Durum: **Faz 4: satılabilir arayüz ve platform hizmetleri** devam ediyor.

## Yapıldı
- [x] Oyun motoru: 30 bölüm, 11 uzun parkur, Günün Parkuru, Sonsuz Koşu, online yarış (claude.ai sürümünde)
- [x] Repo bağlandı, playbook kopyalandı, CI kuruldu
- [x] Ana menü, bölüm seçimi, ayarlar (ses, titreşim, kalite, ad, veri silme), ilk açılış tanıtımı, mağaza ekranı, gizlilik ve şartlar
- [x] Reklam noktaları: bölüm arası geçiş, ödüllü ek can, ödüllü bölüm atlama, menü banner'ı (web: AdSense H5 Games)
- [x] Flutter kabuğu: yerel sunucu, WebView, köprü, geri tuşu
- [x] AdMob (UMP izin formu, ATT, geçiş, ödüllü, banner) ve RevenueCat reklamsız satın alma
- [x] Firebase: anonim giriş, Firestore skor tabloları ve kuralları, Realtime Database yarış odası
- [x] Uygulama simgesi (iOS, Android, web), koyu açılış ekranı, web manifest ve paylaşım etiketleri
- [x] İmzalı Android AAB iş akışı (elle başlatılır)
- [x] Türkçe ve İngilizce: oyun, yasal metinler, uygulama adı, iOS izin metni; CI eksik çeviriyi yakalar
- [x] Firebase projesi `kasaba-parkuru` (Firestore eur3, Realtime Database europe-west1, anonim giriş, kurallar yayında)
- [x] AdMob: Android ve iOS uygulamaları, 6 reklam birimi; AdSense yayıncı kimliği
- [x] Mağaza metinleri iki dilde (`store/`, fastlane biçimi)
- [x] Web sitesi çıktısı (oyun, gizlilik, şartlar, ads.txt) ve elle başlatılan yayın iş akışı

## Sıradaki
- [x] android/ ve ios/ klasörlerini CI üzerinden üret, paket kimliğini ayarla (`com.furkycl.kasabaparkuru`)
- [ ] iOS imzalama ve TestFlight (Mac'te Xcode gerekir)
- [ ] Mağaza ekran görüntüleri (metinler hazır: `store/`)
- [ ] App Store Connect ve Play Console uygulama kayıtları
- [ ] Web sürümünü Firebase Hosting'e yayınla

## Senin yapman gerekenler (sırası geldikçe tek tek anlatılacak)
- [x] Apple Developer hesabı var
- [ ] Google Play Console ($25): yeni hesapta 14 gün / 12 testçi kapalı test şartı var
- [ ] Cloud Shell yetkisi (web yayını için anahtarsız bağlantı)
- [ ] Alan adı ve destek e-postası yönlendirmesi (AdSense ve app-ads.txt için gerekli)
- [ ] RevenueCat: ürünleri, entitlement'ları (premium, no_ads) ve offering'i bağla
- [ ] App Store Connect: abonelik ve ürün için görünen ad/açıklama (TR/EN), inceleme ekran görüntüsü
