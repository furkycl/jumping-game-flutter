import { build } from 'esbuild';
import fs from 'fs';
fs.mkdirSync('dist/web', { recursive: true });

// 1) Oyun: tek HTML dosyası (üretim ve test sürümü)
for (const [name, test] of [['index.html', false], ['test.html', true]]) {
  const r = await build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify: !test, write: false, target: ['es2020'], legalComments: 'none', define: { __TEST__: String(test) } });
  const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const html = fs.readFileSync('template.html', 'utf8').replace('/*BUNDLE*/', () => js);
  fs.writeFileSync('dist/' + name, html); console.log('dist/' + name, (html.length / 1024).toFixed(0) + ' KB');
}

// 2) Firebase SDK: ayrı dosya, yalnız çevrimiçi özellikler açıkken indirilir
await build({ entryPoints: ['src/fb_entry.js'], bundle: true, format: 'iife', minify: true, outfile: 'dist/kpfb.js', target: ['es2020'], legalComments: 'none' });
console.log('dist/kpfb.js', (fs.statSync('dist/kpfb.js').size / 1024).toFixed(0) + ' KB');

// 3) Web sitesi (Firebase Hosting): oyun, SDK, yasal sayfalar, ads.txt
const { CONFIG } = await import('./src/config.js');
globalThis.__TEST__ = false; globalThis.localStorage = { getItem: () => '"tr"' };
const { PRIVACY_TR, PRIVACY_EN, TERMS_TR, TERMS_EN } = await import('./src/legal.js');
const page = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Town Parkour / Kasaba Parkuru</title>
<style>body{font:16px/1.6 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:720px;margin:40px auto;padding:0 20px;color:#1f2937}h1{font-size:28px}h3{margin-top:24px}a{color:#c2410c}</style></head>
<body><p><a href="/">← Play</a> · <a href="#tr">Türkçe</a></p>${body}</body></html>`;
const both = (en, enT, tr, trT) => `<h1>${enT}</h1>${en(CONFIG)}<hr id="tr"><h1 lang="tr">${trT}</h1><div lang="tr">${tr(CONFIG)}</div>`;
const SEO = `<meta name="description" content="Gerçekçi 3B parkur oyunu: 30 bölüm, uzun parkurlar, Günün Parkuru, Sonsuz Koşu ve online yarış. Tarayıcıda ücretsiz oyna.">
<meta name="theme-color" content="#0B0F16"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:title" content="Kasaba Parkuru"><meta property="og:description" content="Koş, zıpla, yarış. Tarayıcıda ücretsiz 3B parkur oyunu."><meta property="og:image" content="/icon-512.png">`;
fs.writeFileSync('dist/web/index.html', fs.readFileSync('dist/index.html', 'utf8').replace('</title>', () => '</title>\n' + SEO));
for (const f of fs.readdirSync('public')) fs.copyFileSync('public/' + f, 'dist/web/' + f);
fs.writeFileSync('dist/web/manifest.webmanifest', JSON.stringify({
  name: 'Kasaba Parkuru', short_name: 'Parkur', start_url: '/', display: 'fullscreen', background_color: '#0B0F16', theme_color: '#0B0F16', lang: 'tr',
  icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }],
}, null, 2));
fs.copyFileSync('dist/kpfb.js', 'dist/web/kpfb.js');
fs.writeFileSync('dist/web/privacy.html', page('Privacy policy', both(PRIVACY_EN, 'Privacy policy', PRIVACY_TR, 'Gizlilik politikası')));
fs.writeFileSync('dist/web/terms.html', page('Terms of use', both(TERMS_EN, 'Terms of use', TERMS_TR, 'Kullanım şartları')));
const pub = (CONFIG.adsenseClient || '').replace(/^ca-/, '');
fs.writeFileSync('dist/web/ads.txt', pub ? `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n` : '# AdSense yayıncı kimliği config.js içine girilince burası dolar.\n');
// app-ads.txt: mağazalar ve AdMob, geliştirici web sitesinde bu dosyayı arar
fs.writeFileSync('dist/web/app-ads.txt', pub ? `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n` : '');
fs.writeFileSync('dist/web/robots.txt', 'User-agent: *\nAllow: /\n');
console.log('dist/web hazır');
