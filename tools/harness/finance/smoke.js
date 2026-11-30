const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto('file://' + __dirname + '/h.html');
  const out = await p.evaluate(() => {
    const B = HC.bank, M = HC.market, r = {};
    const tot = () => { const s = HC.state; let t = s.player.cash; for (const a of s.bank.accounts) t += a.bal; for (const c of s.bank.cards) if (c.type === 'credit') t -= c.bal; return Math.round(t * 100) / 100; };
    let sum = 0; HC.bus.on('money', (tx) => { if (tx.src === 'cash' || /^(acct|card):/.test(tx.src)) sum += tx.amt; });
    const t0 = tot();
    r.open = B.openAccount('tcu', 'checking', 200, 'cash').ok; r.sav = B.openAccount('tcu', 'savings', 100, 'cash').ok;
    r.earn = B.earn(640, { desc: 'Wages', cat: 'wages', to: 'bank' }).src;
    r.pay = B.pay(35.5, { desc: 'Groceries', cat: 'food' }); r.bill = B.bill(120, { desc: 'Rent', cat: 'housing' });
    for (let w = 0; w < 6; w++) { B.earn(640, { desc: 'Wages', cat: 'wages', to: 'bank' }); HC.time.skip(1440 * 7); }
    r.card = B.applyCard('tcu'); r.cardPay = B.pay(150, { method: 'credit', desc: 'Shoes' }).ok;
    r.quotes = B.quotes('personal', 2000, 16).map(q => q.bank + ':' + q.ok + ':' + (q.apr * 100).toFixed(1) + ':' + q.reason);
    const q = B.quotes('personal', 2000, 16).find(x => x.ok); r.loan = q ? !!B.borrow(q, {}) : false;
    M.openAccount(); r.dep = M.deposit(500, 'acct:' + B.primary().id).ok;
    r.order = M.order({ tk: 'BUNB', side: 'buy', qty: 2, type: 'market' });
    HC.time.skip(1440 * 21);
    r.sell = M.order({ tk: 'BUNB', side: 'sell', qty: 2, type: 'limit', limit: 1 });
    HC.time.skip(1440 * 3);
    r.conserved = Math.abs((tot() - t0) - sum) < 0.01; r.delta = [tot() - t0, sum];
    r.score = B.score(); r.nw = B.netWorth(); r.equity = M.equity(); r.trades = M.trades().length; r.orders = M.orders().length;
    const j = JSON.stringify(HC.state); r.nan = /NaN|null,null/.test(j) && j.indexOf('NaN') >= 0;
    const q1 = M.quote('PNGO'); HC.loadState(JSON.parse(j)); const q2 = M.quote('PNGO'); r.roundtrip = JSON.stringify(q1) === JSON.stringify(q2);
    HC.phone.open('bank');
    return r;
  });
  console.log(JSON.stringify(out)); await p.waitForTimeout(400); await p.screenshot({ path: 'bank.png' }); console.log('ERRORS', errs);
  await b.close();
})();
