# Kararlar

Her kararın nedeni burada. Değiştirmek istediğin satırı söylemen yeterli.

| Tarih | Karar | Neden |
|---|---|---|
| 2026-12-06 | Mimari: Flutter kabuğu + WebView içinde WebGL (Three.js) oyun motoru | Oyun motoru tarayıcıda olgunlaştı ve test edildi; aynı kod web, iOS ve Android'de çalışır. Flutter tarafı menü, mağaza, reklam ve ayarları yönetir. |
| 2026-12-06 | Web sürümü Flutter web değil, motorun kendisi | `webview_flutter` web platformunu desteklemez; motor zaten tam bir web oyunu. |
| 2026-12-06 | Marka: "Kasaba Parkuru" (geçici) | Mevcut ad. Mağaza başlığı "Kasaba Parkuru: 3D Parkur". Uluslararası satış için daha kısa, telaffuzu kolay bir marka önerilecek; karar kullanıcıda. |
| 2026-12-06 | Paket kimliği: `com.furkycl.kasabaparkuru` (iOS ve Android) | Hesap adından türetildi; mağazaya yüklendikten sonra değiştirilemez, ilk yüklemeden önce onay gerekir. |
| 2026-12-06 | Diller: Türkçe ve İngilizce ile başla | Oyun metinleri şu an Türkçe; İngilizce, mağaza erişimini en çok büyüten ilk dil. Diğer diller sonraki adım. |
| 2026-12-06 | Gelir: ücretsiz + reklam + tek seferlik "Reklamsız" satın alma | Parkur oyunlarında abonelik dönüşümü düşük; reklam + reklam kaldırma kategoride standart. |
| 2026-12-06 | Reklam sıklığı: geçiş reklamı en fazla her 3 bölüm sonunda ve en az 2 dakika arayla; oyun sırasında asla | Oyuncuyu kaçırmadan gelir. Ödüllü reklam her zaman oyuncunun seçimi. |
| 2026-12-06 | Hesap: Firebase anonim giriş, oyuncu adı serbest | Giriş duvarı yok; Sign in with Apple zorunluluğu doğmaz. "Verilerimi sil" ayarı yine de var. |
| 2026-12-06 | Satın alma altyapısı: RevenueCat (`purchases_flutter`) | Playbook önerisi; iOS ve Android'de tek entitlement (`no_ads`). |
| 2026-12-06 | Git akışı: her iş ayrı dalda, PR açılır, CI yeşilse main'e birleştirilir | Kullanıcı isteği; bozuk kod main'e girmez. |
| 2026-12-07 | CI'da `flutter analyze --no-fatal-infos` | Flutter 3.50'de `material.dart` içe aktarması `material_ui` paketine taşınıyor (yalnız bilgi notu). Hatalar ve uyarılar yine CI'ı kırar; taşıma ayrı bir PR'da yapılacak. |
| 2026-12-07 | Tek arayüz: menüler, ayarlar, tanıtım, mağaza ve yasal metinler HTML oyunun içinde; Flutter ince kabuk | Web, iOS ve Android aynı ekranları gösterir, her değişiklik tek yerde yapılır. Kabuk yalnızca yerel hizmetleri (AdMob, satın alma, titreşim, paylaşım, geri tuşu) `KPHost` köprüsüyle sağlar. |
| 2026-12-07 | Oyun uygulamada `127.0.0.1:47123` üzerindeki yerel sunucudan yüklenir | `file://` kökeninde localStorage ve bazı web API'leri güvenilir değil; sabit port rekorların kalıcı olmasını sağlar. Şifresiz bağlantı yalnız bu adres için açık (Android network security config, iOS NSAllowsLocalNetworking). |
| 2026-12-07 | Reklam ve satın alma kabukta soyut hizmet olarak (`AdsService`, `PurchasesService`) | Köprü ve testler SDK'dan bağımsız; gerçek AdMob ve RevenueCat ayrı PR'da bağlanır. |
| 2026-12-07 | Ödüllü reklam: Sonsuz Koşu'da bir kez ek can, 8+ düşüşten sonra bölüm atlama | Oyuncunun seçimi; zorunlu reklam yok. Atlanan bölüm bitirilince normal rekor gibi kaydedilir. |
| 2026-12-07 | Reklam kimlikleri derleme anında verilir (`--dart-define`, `ADMOB_APP_ID`); varsayılan Google test kimlikleri | Yanlışlıkla gerçek reklama tıklama riskini ortadan kaldırır; kimlikler gizli olmasa da tek yerden yönetilir. |
| 2026-12-07 | İzin sırası: önce UMP formu, sonra iOS ATT, sonra AdMob başlatma | Google'ın önerdiği sıra; izin yoksa SDK hiç başlatılmaz. |
| 2026-12-07 | Çevrimiçi altyapı: Firebase (anonim giriş, Firestore skor tabloları, Realtime Database yarış odası) | `game/src/backend.js` aynı arayüzü sunar; oyun claude.ai'de Claude altyapısıyla, web sitesinde ve uygulamada Firebase ile çalışır. |
| 2026-12-07 | Firebase SDK ayrı dosya (`kpfb.js`, ~700 KB) ve yalnız gerektiğinde yüklenir | Oyunun ilk açılışı hızlı kalır; çevrimdışı oynanış SDK'yı hiç indirmez. |
| 2026-12-07 | Web yayını yalnız elle başlatılan iş akışıyla (`deploy-web.yml`) | Yayına çıkmak dışa dönük ve geri alınması zor bir adım; her yayın bilinçli yapılır. |
| 2026-12-07 | Diller: Türkçe ve İngilizce. Türkçe cihazda Türkçe, diğer tüm dillerde İngilizce; Ayarlar'dan değiştirilebilir | Oyun tüm ülkelerde yayınlanacak. Kaynak metin Türkçe, `_t()` ile sarılı; İngilizce karşılıklar `game/src/i18n_en.js`. CI her metnin çevirisi olduğunu denetler. |
| 2026-12-07 | Mağaza adı: Türkçe "Kasaba Parkuru", İngilizce "Town Parkour" | Kullanıcı kararı. Uygulama simgesi altındaki ad da cihaz diline göre değişir (Android values-tr, iOS tr.lproj). |
| 2026-12-07 | Firestore konumu eur3 (Avrupa), Realtime Database europe-west1 | Ana kitle Türkiye ve Avrupa; GDPR açısından veriler AB'de kalır. Konum sonradan değiştirilemez. |
| 2026-12-07 | Google Analytics ve Gemini Firebase projesinde kapalı | Gizlilik metni sade kalsın; şu an ihtiyaç yok. |
| 2026-12-07 | Premium: aylık abonelik, ABD fiyatı 9,99 $; diğer ülkelerde mağazanın yerel fiyatı | Kullanıcı kararı. İçerik: 6 özel karakter (3'ü kız oyunculara, 3'ü erkek oyunculara yönelik tasarım, herkes kullanabilir), 6 ışıltı efekti (online yarışta rakipler de görür), reklamsız oyun. RevenueCat entitlement `premium`, offering içinde `monthly` paket. |
| 2026-12-07 | "Reklamları kaldır" tek seferlik ürünü kalıyor | Abonelik istemeyen ama reklam görmek istemeyen oyuncu için. Premium zaten reklamsız. |
| 2026-12-07 | Premium yalnız uygulamada satın alınır; web'de satın alma yok | Web'de ödeme altyapısı yok. claude.ai önizlemesinde denemek için Premium açık. |
| 2026-12-07 | Premium karakterler ilk açılışı yavaşlatmasın diye yalnız seçilince kurulur (`roster.js`) | 10 karakterin hepsini açılışta kurmak menüyü geciktirirdi. |
| 2026-12-07 | Yayın: tüm ülkeler. Çin anakarası hariç | Çin App Store'unda oyunlar için devlet oyun lisansı (ISBN) gerekir ve Firebase/AdMob orada erişilemez. Diğer tüm ülkelerde mağaza, reklam ve çevrimiçi altyapı çalışır. |
| 2026-12-08 | App Store: paket kimliği `com.furkycl.kasabaparkuru`, uygulama "Town Parkour" (Apple ID 6844447408), ana dil İngilizce (ABD) | Kullanıcı onayı. Paket kimliği artık değiştirilemez. |
| 2026-12-08 | Ürünler: `premium_monthly` (aylık, ABD 9,99 $) ve `remove_ads` (tek seferlik, ABD 2,99 $); diğer ülkelerde Apple'ın hesapladığı yerel fiyatlar | Kullanıcı kararı. RevenueCat projesi "Kasaba Parkuru"; iOS SDK anahtarı herkese açık olduğu için kodda. |
