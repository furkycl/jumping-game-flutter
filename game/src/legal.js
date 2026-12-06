// Gizlilik politikası ve kullanım şartları. Mağaza kayıtlarındaki web sürümleri (privacy.html, terms.html) aynı içerikten üretilir.
const e = s => String(s || '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const contact = c => c.contactEmail ? `<a href="mailto:${e(c.contactEmail)}">${e(c.contactEmail)}</a>` : 'uygulama mağazasındaki geliştirici iletişim adresi';

export const PRIVACY = c => `
<p>Son güncelleme: 7 Aralık 2026</p>
<p>Kasaba Parkuru'yu oynarken hangi bilgilerin kullanıldığını burada sade bir dille anlatıyoruz.</p>
<h3>Cihazında kalanlar</h3>
<p>Rekorların, hayalet koşuların, seçtiğin karakter ve ayarların yalnızca bu cihazda saklanır. Ayarlar ekranındaki "Verilerimi sil" düğmesiyle hepsini istediğin an silebilirsin.</p>
<h3>Skor tabloları ve online yarış</h3>
<p>Skor tablosuna katıldığında oyun sana rastgele bir oyuncu kimliği verir. Bu kimlikle birlikte süren, mesafen, seçtiğin karakter ve yazdığın oyuncu adı sunucuya gönderilir ve diğer oyunculara gösterilir. Gerçek adını yazmak zorunda değilsin. Bu bilgiler Google Firebase üzerinde tutulur.</p>
<h3>Reklamlar</h3>
<p>Ücretsiz sürümde reklam gösterilir. Uygulamada Google AdMob, web sitesinde Google AdSense kullanılır. Bu hizmetler reklam kimliği, cihaz ve yaklaşık konum gibi bilgileri reklam göstermek ve ölçmek için kullanabilir. Avrupa Ekonomik Alanı ve Birleşik Krallık'ta ilk açılışta izin sorulur; tercihini Ayarlar → Reklam izinleri bölümünden değiştirebilirsin. iOS'ta seni izleme izni ayrıca sorulur ve reddedersen yalnızca kişiselleştirilmemiş reklamlar görürsün.</p>
<h3>Satın alımlar</h3>
<p>Reklamları kaldırma satın alımı App Store veya Google Play üzerinden yapılır. Ödeme bilgilerini biz görmeyiz. Satın alımın durumu RevenueCat hizmetiyle doğrulanır.</p>
<h3>Çocuklar</h3>
<p>Oyun 13 yaş altındaki çocuklardan bilerek kişisel bilgi toplamaz.</p>
<h3>Bize ulaş</h3>
<p>Verilerinin silinmesini istersen ya da bir sorun olursa ${contact(c)} üzerinden yaz.</p>`;

export const TERMS = c => `
<p>Son güncelleme: 7 Aralık 2026</p>
<p>Kasaba Parkuru'yu indirerek ya da oynayarak bu şartları kabul etmiş olursun.</p>
<h3>Oyunu kullanma</h3>
<p>Oyun kişisel ve ticari olmayan kullanım içindir. Hile yapmak, skor tablosunu bozmak ya da diğer oyuncuları rahatsız edecek adlar kullanmak yasaktır. Bu durumda kayıtların silinebilir.</p>
<h3>Satın alımlar</h3>
<p>"Reklamları kaldır" tek seferlik bir satın alımdır, abonelik değildir. Aynı mağaza hesabıyla başka cihazda "Satın alımları geri yükle" ile geri alabilirsin. İadeler App Store veya Google Play kurallarına göre yapılır.</p>
<h3>Hizmetin değişmesi</h3>
<p>Oyunu güncelleyebilir, bölümleri değiştirebilir ya da çevrimiçi özellikleri durdurabiliriz. Oyun olduğu gibi sunulur.</p>
<h3>İletişim</h3>
<p>Sorularını ${contact(c)} üzerinden iletebilirsin.</p>`;
