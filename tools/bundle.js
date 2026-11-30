// Build a two-file bundle of the game for publishing as a hosted page:
//   dist/hypercity.js   every script from index.html, in order
//   dist/hypercity.css  every local stylesheet, in order
//   dist/page.html      the page body (no doctype/html/head/body — the host wraps it)
// usage: node tools/bundle.js
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), dist = path.join(root, 'dist');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]);
const styles = [...html.matchAll(/<link rel="stylesheet" href="((?!https:)[^"]+)">/g)].map((m) => m[1]);
const fonts = (html.match(/<link rel="stylesheet" href="(https:\/\/fonts[^"]+)">/) || [])[1];
fs.mkdirSync(dist, { recursive: true });
const js = scripts.map((s) => { const f = path.join(root, s); const src = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''; return src.trim() ? '/* ---- ' + s + ' ---- */\n' + src + '\n' : ''; }).join('');
const css = styles.map((s) => { const f = path.join(root, s); return fs.existsSync(f) ? '/* ---- ' + s + ' ---- */\n' + fs.readFileSync(f, 'utf8') + '\n' : ''; }).join('');
fs.writeFileSync(path.join(dist, 'hypercity.js'), js);
fs.writeFileSync(path.join(dist, 'hypercity.css'), css);
fs.writeFileSync(path.join(dist, 'page.html'), [
  '<title>Hypercity: Port Verity</title>',
  fonts ? '<link rel="stylesheet" href="' + fonts + '">' : '',
  '<link rel="stylesheet" href="hypercity.css">',
  '<canvas id="game"></canvas>',
  '<div id="ui"></div>',
  '<script src="hypercity.js"></script>',
  ''
].join('\n'));
console.log('bundled', scripts.length, 'scripts ->', (js.length / 1024 / 1024).toFixed(2), 'MB js,', (css.length / 1024).toFixed(0), 'KB css');
