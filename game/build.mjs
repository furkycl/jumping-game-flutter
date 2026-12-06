import { build } from 'esbuild';
import fs from 'fs';
fs.mkdirSync('dist', { recursive: true });
for (const [name, test] of [['index.html', false], ['test.html', true]]) {
  const r = await build({ entryPoints: ['src/main.js'], bundle: true, format: 'iife', minify: !test, write: false, target: ['es2020'], legalComments: 'none', define: { __TEST__: String(test) } });
  const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const html = fs.readFileSync('template.html', 'utf8').replace('/*BUNDLE*/', () => js);
  fs.writeFileSync('dist/' + name, html); console.log('dist/' + name, (html.length / 1024).toFixed(0) + ' KB');
}
