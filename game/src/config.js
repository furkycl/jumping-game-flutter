// Yayına özel ayarlar. Hepsi herkese açık değerlerdir (gizli anahtar buraya yazılmaz).
export const CONFIG = {
  version: '2.1.0',
  // Google AdSense yayıncı kimliği (ca-pub-...). Boşsa web sürümünde reklam gösterilmez.
  adsenseClient: 'ca-pub-4152822010790019',
  adsenseTest: false,
  // Destek e-postası ve web adresi: mağaza kayıtlarında ve yasal metinlerde kullanılır.
  contactEmail: 'townparkour.support@gmail.com',
  siteUrl: 'https://kasaba-parkuru.web.app',
  // Firebase web yapılandırması (Firebase konsolu → Proje ayarları → Web uygulaması). Boşsa çevrimiçi özellikler kapalı.
  firebase: {
    apiKey: 'AIzaSyD5IcdAYnUtvOwgtCI9p-Tb2jL5zjiiVoY',
    authDomain: 'kasaba-parkuru.firebaseapp.com',
    databaseURL: 'https://kasaba-parkuru-default-rtdb.europe-west1.firebasedatabase.app',
    projectId: 'kasaba-parkuru',
    storageBucket: 'kasaba-parkuru.firebasestorage.app',
    messagingSenderId: '136400621635',
    appId: '1:136400621635:web:34966da18a7d358a0f84f6',
  },
};
