import { LANG } from './i18n.js';
// Gizlilik politikası ve kullanım şartları. Mağaza kayıtlarındaki web sürümleri (privacy.html, terms.html) aynı içerikten üretilir.
const e = s => String(s || '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const contactEn = c => c.contactEmail ? `<a href="mailto:${e(c.contactEmail)}">${e(c.contactEmail)}</a>` : 'the developer contact address shown on the app store page';
const contact = c => c.contactEmail ? `<a href="mailto:${e(c.contactEmail)}">${e(c.contactEmail)}</a>` : 'uygulama mağazasındaki geliştirici iletişim adresi';

export const PRIVACY_TR = c => `
<p>Son güncelleme: 7 Aralık 2026</p>
<p>Kasaba Parkuru'yu oynarken hangi bilgilerin kullanıldığını burada sade bir dille anlatıyoruz.</p>
<h3>Cihazında kalanlar</h3>
<p>Rekorların, hayalet koşuların, seçtiğin karakter ve ayarların yalnızca bu cihazda saklanır. Ayarlar ekranındaki "Verilerimi sil" düğmesiyle hepsini istediğin an silebilirsin.</p>
<h3>Skor tabloları ve online yarış</h3>
<p>Skor tablosuna katıldığında oyun sana rastgele bir oyuncu kimliği verir. Bu kimlikle birlikte süren, mesafen, seçtiğin karakter ve yazdığın oyuncu adı sunucuya gönderilir ve diğer oyunculara gösterilir. Gerçek adını yazmak zorunda değilsin. Bir bölümün en hızlı süresini koşarsan o koşunun hareket kaydı da (karakterinin bölümdeki konumu) rekor hayaleti olarak saklanır ve Premium üyelere gösterilir. Bu bilgiler Google Firebase üzerinde, Avrupa Birliği'nde tutulur.</p>
<h3>Reklamlar</h3>
<p>Ücretsiz sürümde reklam gösterilir. Uygulamada Google AdMob, web sitesinde Google AdSense kullanılır. Bu hizmetler reklam kimliği, cihaz ve yaklaşık konum gibi bilgileri reklam göstermek ve ölçmek için kullanabilir. Avrupa Ekonomik Alanı, Birleşik Krallık ve İsviçre'de ilk açılışta izin sorulur; tercihini Ayarlar → Reklam tercihleri bölümünden değiştirebilirsin. iOS'ta etkinliğinin izlenmesi için ayrıca izin istenir; reddedersen yalnızca kişiselleştirilmemiş reklamlar görürsün.</p>
<h3>Satın alımlar</h3>
<p>"Reklamları kaldır" satın alımı ve Premium üyelik App Store veya Google Play üzerinden yapılır. Ödeme bilgilerini biz görmeyiz. Satın alımların ve aboneliğin durumu RevenueCat hizmetiyle doğrulanır.</p>
<h3>Çocuklar</h3>
<p>Oyun 13 yaş altındaki çocuklardan bilerek kişisel bilgi toplamaz.</p>
<h3>Hakların</h3>
<p>Oyuncu kimliğine bağlı verileri görmek ya da silinmesini istemek senin hakkın. Ayarlar'daki "Verilerimi sil" skor tablosundaki kayıtlarını hemen kaldırır.</p>
<h3>Bize ulaş</h3>
<p>Verilerinin silinmesini istersen ya da bir sorun olursa ${contact(c)} üzerinden yaz.</p>`;

export const TERMS_TR = c => `
<p>Son güncelleme: 13 Aralık 2026</p>
<p>Kasaba Parkuru'yu indirerek ya da oynayarak bu şartları kabul etmiş olursun.</p>
<h3>Oyunu kullanma</h3>
<p>Oyun kişisel ve ticari olmayan kullanım içindir. Hile yapmak, skor tablosunu bozmak ya da diğer oyuncuları rahatsız edecek adlar kullanmak yasaktır. Uygunsuz adlar otomatik olarak gizlenir. Skor tablosunda ya da online lobide bir oyuncuya dokunarak onu bildirebilir veya engelleyebilirsin. Bildirimleri 24 saat içinde inceler, kurala uymayan kayıtları siler ve gerekirse oyuncuyu tablolardan çıkarırız.</p>
<h3>Satın alımlar</h3>
<p>"Reklamları kaldır" tek seferlik bir satın alımdır, abonelik değildir. Aynı mağaza hesabıyla başka cihazda "Satın alımları geri yükle" ile geri alabilirsin. İadeler App Store veya Google Play kurallarına göre yapılır.</p>
<h3>Premium üyelik</h3>
<p>Premium aylık bir aboneliktir. Özel karakterleri ve ışıltı efektlerini açar, reklamları kaldırır. Ödeme, satın almayı onayladığında App Store ya da Google Play hesabından alınır. Abonelik, dönem bitmeden en az 24 saat önce iptal etmediğin sürece her ay aynı fiyattan otomatik olarak yenilenir. Aboneliğini mağaza hesabının ayarlarından yönetebilir ve istediğin zaman iptal edebilirsin; iptal ettiğinde dönem sonuna kadar Premium açık kalır. Fiyat ülkene göre mağazada gösterilir.</p>
<h3>Hizmetin değişmesi</h3>
<p>Oyunu güncelleyebilir, bölümleri değiştirebilir ya da çevrimiçi özellikleri durdurabiliriz. Oyun olduğu gibi sunulur.</p>
<h3>İletişim</h3>
<p>Sorularını ${contact(c)} üzerinden iletebilirsin.</p>`;

export const PRIVACY_EN = c => `
<p>Last updated: December 7, 2026</p>
<p>This page explains, in plain language, what information is used when you play Town Parkour (Kasaba Parkuru in Turkish).</p>
<h3>What stays on your device</h3>
<p>Your best times, ghost runs, chosen character and settings are stored only on this device. You can delete all of it at any time with the "Delete my data" button in Settings.</p>
<h3>Leaderboards and online races</h3>
<p>When you join the leaderboards, the game gives you a random player ID. Along with that ID, your times, distance, chosen character and the player name you type are sent to our server and shown to other players. You never need to use your real name. If you set the fastest time on a level, the movement path of that run (your character's position in the level) is also saved as the record ghost and shown to Premium members. This data is stored with Google Firebase in the European Union.</p>
<h3>Ads</h3>
<p>The free version shows ads: Google AdMob in the app and Google AdSense on the website. These services may use your advertising ID, device information and approximate location to show and measure ads. In the European Economic Area, the United Kingdom and Switzerland you are asked for consent on first launch, and you can change your choice any time in Settings → Ad consent. On iOS you are also asked for tracking permission; if you decline, you only see non-personalized ads.</p>
<h3>Purchases</h3>
<p>The "Remove ads" purchase and Premium membership are handled by the App Store or Google Play. We never see your payment details. Purchase and subscription status is verified through RevenueCat.</p>
<h3>Children</h3>
<p>The game does not knowingly collect personal information from children under 13.</p>
<h3>Your rights</h3>
<p>You can ask to see or delete the data linked to your player ID. "Delete my data" in Settings removes your leaderboard entries right away.</p>
<h3>Contact</h3>
<p>For data requests or any problem, write to ${contactEn(c)}.</p>`;

export const TERMS_EN = c => `
<p>Last updated: December 13, 2026</p>
<p>By downloading or playing Town Parkour you agree to these terms.</p>
<h3>Using the game</h3>
<p>The game is for personal, non-commercial use. Cheating, tampering with the leaderboards or using offensive player names is not allowed. Offensive names are hidden automatically. Tap a player on a leaderboard or in the online lobby to report or block them. We review reports within 24 hours, remove entries that break these rules and, if needed, remove the player from the leaderboards.</p>
<h3>Purchases</h3>
<p>"Remove ads" is a one-time purchase, not a subscription. You can get it back on another device with the same store account using "Restore purchases". Refunds follow App Store or Google Play rules.</p>
<h3>Premium membership</h3>
<p>Premium is a monthly subscription. It unlocks exclusive characters and sparkle effects and removes ads. Payment is charged to your App Store or Google Play account when you confirm the purchase. The subscription renews automatically each month at the same price unless cancelled at least 24 hours before the end of the current period. You can manage or cancel it any time in your store account settings; after cancelling, Premium stays active until the end of the period. The price for your country is shown in the store.</p>
<h3>Changes to the service</h3>
<p>We may update the game, change levels or stop online features. The game is provided as is.</p>
<h3>Contact</h3>
<p>Send any questions to ${contactEn(c)}.</p>`;

export const PRIVACY = c => (LANG === 'en' ? PRIVACY_EN : PRIVACY_TR)(c);
export const TERMS = c => (LANG === 'en' ? TERMS_EN : TERMS_TR)(c);
