const fs = require('fs'), vm = require('vm');
const root = process.argv[2];
global.window = global; global.document = {};
const files = ['js/core/boot.js', 'js/data/world.js', 'js/data/text_core.js', 'js/data/text_dialogue.js', 'js/data/text_dialogue2.js', 'js/data/text_news.js', 'js/data/text_social.js'];
for (const f of files) { try { vm.runInThisContext(fs.readFileSync(root + '/' + f, 'utf8'), { filename: f }); } catch (e) { console.log('LOAD FAIL', f, e.message); process.exit(1); } }
const D = HC.data; let total = 0, problems = 0;
const N = D.names; console.log('names f/m/n/last/nick', N.first.f.length, N.first.m.length, N.first.n.length, N.last.length, D.nicknames.length, 'traits', D.traits.length);
for (const [k, a] of [['f', N.first.f], ['m', N.first.m], ['n', N.first.n], ['last', N.last], ['nick', D.nicknames]]) { const s = new Set(a); if (s.size !== a.length) { problems++; console.log('DUP names', k, a.filter((x, i) => a.indexOf(x) !== i)); } total += a.length; }
const known = new Set(Object.keys(HC.text.defaults));
for (const [nm, src] of [['dialogue', D.dialogue], ['news', D.newsText], ['social', D.socialText], ['msg', D.msgText]]) {
  let n = 0, pools = 0;
  for (const k in src) {
    const p = src[k]; pools++;
    if (!Array.isArray(p) || !p.length) { problems++; console.log('EMPTY', nm, k); continue; }
    const lines = p.map((x) => (typeof x === 'string' ? x : x.head + ' | ' + x.body));
    if (new Set(lines).size !== lines.length) { problems++; console.log('DUP in', nm, k); }
    for (const l of lines) {
      for (const m of l.matchAll(/\{(\w+)\}/g)) if (!known.has(m[1])) { problems++; console.log('UNKNOWN VAR', nm, k, m[1]); }
      if (/[{}]/.test(HC.text.fill(l, {}))) { problems++; console.log('BRACE LEFT', nm, k, l); }
    }
    n += lines.length;
  }
  console.log(nm, 'pools', pools, 'lines', n); total += n;
}
const r = HC.RNG(7); console.log('pick:', HC.text.pick('greet.friend', { player: 'Sam' }, r), '|', JSON.stringify(HC.text.pick('news.biz_open', { biz: 'Test Cafe', owner: 'A. Osei' }, r)).slice(0, 90), '|', HC.text.handle('Marisol Vega', r), '|', HC.text.name(r).full);
console.log('TOTAL entries', total, 'problems', problems);
