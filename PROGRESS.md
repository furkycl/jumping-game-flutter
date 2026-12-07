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
- [x] Web sitesi çıktısı (oyun, gizlilik, şartlar, ads.txt) ve elle başlatılan yayın iş akışı

## Sıradaki
- [x] android/ ve ios/ klasörlerini CI üzerinden üret, paket kimliğini ayarla (`com.furkycl.kasabaparkuru`)
- [ ] Türkçe/İngilizce yerelleştirme (Flutter + oyun metinleri)
- [ ] iOS imzalama ve TestFlight (Mac'te Xcode gerekir)
- [ ] Mağaza metinleri ve ekran görüntüleri

## Senin yapman gerekenler (sırası geldikçe tek tek anlatılacak)
- [ ] Apple Developer Program ($99/yıl), en uzun bekleyen adım, şimdiden başlatılabilir
- [ ] Google Play Console ($25): yeni hesapta 14 gün / 12 testçi kapalı test şartı var
- [ ] Firebase projesi ve faturalandırma hesabı
- [ ] AdMob ve AdSense hesapları
- [ ] Alan adı (isteğe bağlı)
