/* HYPERCITY — banking & personal finance. Every dollar the player earns, spends, saves or owes moves through here.

   Money contract (see ARCHITECTURE.md):
     HC.bank.pay(amount, {desc, cat, method})   -> {ok, method:'cash'|'debit'|'credit', src, reason}
     HC.bank.options(amount)                    -> [{id, label, sub, avail, ok, kind}]   (id is a valid `method`)
     HC.bank.earn(amount, {desc, cat, to})      -> {ok, src, fee}   to: 'cash' | 'bank' | 'acct:<id>'
     HC.bank.bill(amount, {desc, cat})          -> {ok, paid, shortfall}   mandatory; unpaid part -> arrears
     HC.bank.liquid() canAfford(n) score() netWorth() quotes(kind, amount, weeks, o) borrow(quote, o)
   Extras:
     accounts() cards() loans() primary() acct(id) card(id) loan(id) hasAccount(bankId) totalDebt() income()
     openAccount(bankId, type, deposit, src) closeAccount(id) deposit(acctId, amt) withdraw(acctId, amt, atmBank)
     transfer(fromId, toId, amt) applyCard(bankId) cardOffer(bankId) payCard(cardId, amt, src) payLoan(loanId, amt, src)
     payArrears(amt, src) setPref(method) setPrimary(acctId) settleSale(type, id, gross, {desc, cat})
     debit(src, amt, desc, cat) credit(src, amt, desc, cat) record({amt, desc, cat, src})   low-level ledger moves
     insolvent() bankrupt() scoreFactors() upcoming()
     branchUI(bankId) atmUI(bankId) checkoutUI({...})
   Sources (`src`): 'cash' | 'acct:<id>' | 'card:<id>' | 'broker' (ledger-only).
   Bus: 'money'(tx) 'loan'(loan) 'loanPaid'(loan) 'repo'({type, id, loan}) 'bankruptcy'({wiped, seized}) 'score'(n)
   A game year is 16 weeks; APRs/APYs are annual and accrue weekly (apr / 16). */
(function () {
  'use strict';
  const HC = window.HC, D = HC.data, h = HC.h;
  const WPY = 16, TX_CAP = 600;
  const r2 = (x) => Math.round(x * 100) / 100;
  const clamp = HC.clamp, $ = HC.money;
  const S = () => HC.state, BK = () => HC.state.bank;
  const rate = () => (HC.econ && HC.state.econ ? HC.econ.rate : 0.04);
  const B = (HC.bank = {});
  const F = (HC.finance = HC.finance || {}); F.assets = F.assets || []; F.debts = F.debts || []; F.recurring = F.recurring || [];

  /* ---------- products ------------------------------------------------------ */
  const P = (D.bankProducts = {
    fvn: {
      branch: true, atmFee: 3, tag: 'Branches everywhere, fees everywhere.',
      checking: { name: 'Everyday Checking', fee: 3, waive: 1500, minOpen: 25, overdraft: 300, odFee: 35, perk: '$300 overdraft cover on bills ($35 a time)' },
      savings: { name: 'Verity Savings', apyK: 0.35, minOpen: 100, perk: 'Dependable, unexciting' },
      credit: { name: 'Verity Rewards Card', minScore: 620, spread: 0.17, incomeX: 6, min: 800, max: 60000, lateFee: 29 },
      loans: {
        personal: { minScore: 600, spread: 0.09, max: 60000, maxWeeks: 32, dti: 0.4 },
        auto: { minScore: 560, spread: 0.045, max: 400000, maxWeeks: 48, ltv: 0.9, dti: 0.42 },
        mortgage: { minScore: 620, spread: 0.022, max: 6e6, maxWeeks: 160, ltv: 0.8, dti: 0.45 },
        student: { minScore: 0, spread: 0.04, max: 80000, maxWeeks: 96, dti: 9 },
        business: { minScore: 660, spread: 0.055, max: 2.5e6, maxWeeks: 80, ltv: 0.7, dti: 0.45 }
      }
    },
    tcu: {
      branch: true, member: true, atmFee: 2, tag: 'Member-owned. Kind to thin wallets.',
      checking: { name: 'Share Draft Checking', fee: 0, waive: 0, minOpen: 5, overdraft: 0, odFee: 0, perk: 'No weekly fee, ever' },
      savings: { name: 'Harbor Share Savings', apyK: 0.6, minOpen: 5, perk: 'Best branch rate in town' },
      credit: { name: 'Tidewater Starter Card', minScore: 540, spread: 0.12, incomeX: 3, min: 300, max: 6000, lateFee: 15 },
      loans: {
        personal: { minScore: 540, spread: 0.07, max: 15000, maxWeeks: 32, dti: 0.45 },
        auto: { minScore: 520, spread: 0.035, max: 90000, maxWeeks: 48, ltv: 0.95, dti: 0.45 },
        mortgage: { minScore: 600, spread: 0.026, max: 700000, maxWeeks: 160, ltv: 0.9, dti: 0.45 },
        student: { minScore: 0, spread: 0.03, max: 60000, maxWeeks: 96, dti: 9 }
      }
    },
    aurum: {
      branch: true, member: true, relationship: 250000, atmFee: 0, tag: 'By minimum balance only.',
      checking: { name: 'Aurum Reserve', fee: 60, waive: 250000, minOpen: 250000, overdraft: 0, odFee: 0, perk: 'Private banker, no ATM fees anywhere' },
      savings: { name: 'Aurum Treasury', apyK: 0.85, minOpen: 50000, perk: 'Institutional-grade yield' },
      credit: { name: 'Aurum Obsidian', minScore: 720, spread: 0.1, incomeX: 12, min: 50000, max: 750000, lateFee: 95 },
      loans: {
        personal: { minScore: 700, spread: 0.05, max: 2e6, maxWeeks: 48, dti: 0.5 },
        auto: { minScore: 680, spread: 0.03, max: 6e6, maxWeeks: 48, ltv: 0.9, dti: 0.5 },
        mortgage: { minScore: 700, spread: 0.012, max: 8e7, maxWeeks: 160, ltv: 0.8, dti: 0.5 },
        business: { minScore: 700, spread: 0.03, max: 5e7, maxWeeks: 96, ltv: 0.75, dti: 0.5 }
      }
    },
    ping: {
      branch: false, member: true, atmFee: 2.5, tag: 'App-only bank. No branches, no small talk.',
      checking: { name: 'Ping Spend', fee: 0, waive: 0, minOpen: 0, overdraft: 0, odFee: 0, perk: 'Opens in a minute from your phone' },
      savings: { name: 'Ping Vault', apyK: 0.75, minOpen: 0, cap: 50000, perk: 'High yield on the first $50,000' },
      credit: { name: 'PingPay Flex', minScore: 580, spread: 0.2, incomeX: 2.5, min: 400, max: 5000, lateFee: 20 },
      loans: { personal: { minScore: 560, spread: 0.13, max: 8000, maxWeeks: 16, dti: 0.35 } }
    }
  });
  const LOAN_LABEL = { personal: 'Personal loan', auto: 'Auto loan', mortgage: 'Mortgage', student: 'Student loan', business: 'Business loan' };
  const INCOME_CATS = ['wages', 'tips', 'business', 'rent_income', 'dividends'];
  const NON_FLOW = { transfer: 1, loan: 1 };
  const bankDef = (id) => D.banks.find((b) => b.id === id) || { id, name: id, short: id, color: '#666' };
  B.bankDef = bankDef; B.LOAN_LABEL = LOAN_LABEL;

  /* ---------- lookups ---------- */
  B.accounts = () => BK().accounts;
  B.cards = () => BK().cards.filter((c) => !c.closed);
  B.loans = () => BK().loans;
  B.acct = (id) => BK().accounts.find((a) => a.id === id);
  B.card = (id) => BK().cards.find((c) => c.id === id);
  B.loan = (id) => BK().loans.find((l) => l.id === id);
  B.hasAccount = (bankId) => BK().accounts.some((a) => a.bank === bankId);
  function checkings() { const b = BK(); return b.accounts.filter((a) => a.type === 'checking').sort((x, y) => (y.id === b.primary) - (x.id === b.primary)); }
  B.primary = () => checkings()[0] || null;
  B.acctName = (a) => bankDef(a.bank).short + ' ' + (a.type === 'checking' ? 'Checking' : 'Savings') + ' ••' + a.no;
  B.cardName = (c) => (c.type === 'credit' ? P[c.bank].credit.name : bankDef(c.bank).short + ' Debit') + ' ••' + c.no;
  B.apy = function (a) { const pr = P[a.bank].savings; return a.type === 'savings' ? Math.max(0.001, rate() * pr.apyK) : 0; };
  const nid = (p) => p + BK().nextId++;
  const no4 = () => String(1000 + Math.floor(HC.rng.f() * 9000));

  /* ---------- ledger ---------- */
  function weekRow() {
    const b = BK(), w = HC.time.week; let row = b.weeks[b.weeks.length - 1];
    if (!row || row.w !== w) { row = { w, inc: {}, exp: {} }; b.weeks.push(row); if (b.weeks.length > 60) b.weeks.splice(0, b.weeks.length - 60); }
    return row;
  }
  function log(src, amt, desc, cat, bal) {
    const b = BK(), tx = { t: HC.time.min, amt, desc: desc || '', cat: cat || 'other', src, bal: r2(bal) };
    b.tx.unshift(tx); if (b.tx.length > TX_CAP) b.tx.length = TX_CAP;
    if (!NON_FLOW[tx.cat]) { const row = weekRow(); if (amt > 0) row.inc[tx.cat] = r2((row.inc[tx.cat] || 0) + amt); else row.exp[tx.cat] = r2((row.exp[tx.cat] || 0) - amt); }
    HC.bus.emit('money', tx); return tx;
  }
  /* the only function that changes a balance */
  function post(src, amt, desc, cat) {
    amt = r2(amt); if (!amt || !isFinite(amt)) return null;
    const st = S(); let bal = 0;
    if (src === 'cash') { st.player.cash = r2((st.player.cash || 0) + amt); bal = st.player.cash; }
    else if (src.slice(0, 5) === 'acct:') { const a = B.acct(src.slice(5)); if (!a) return null; a.bal = r2(a.bal + amt); bal = a.bal; }
    else if (src.slice(0, 5) === 'card:') { const c = B.card(src.slice(5)); if (!c) return null; c.bal = r2(c.bal - amt); bal = -c.bal; }
    else return null;
    return log(src, amt, desc, cat, bal);
  }
  B.credit = (src, amt, desc, cat) => (amt > 0 ? post(src, amt, desc, cat) : null);
  B.debit = function (src, amt, desc, cat) { if (!(amt > 0) || avail(src) + 1e-9 < amt) return null; return post(src, -amt, desc, cat); };
  /* ledger-only entry for money that lives elsewhere (brokerage cash): shows in cash-flow, changes no balance here */
  B.record = function (o) { const amt = r2(o.amt); if (!amt) return null; return log(o.src || 'broker', amt, o.desc, o.cat, o.bal || 0); };

  function normSrc(m) {
    if (!m) return null;
    if (m === 'cash') return 'cash';
    if (m.slice(0, 5) === 'acct:') return B.acct(m.slice(5)) ? m : null;
    if (m.slice(0, 5) === 'card:') { const c = B.card(m.slice(5)); if (!c || c.closed) return null; return c.type === 'debit' ? 'acct:' + c.acct : m; }
    return null;
  }
  function avail(src) {
    if (src === 'cash') return Math.max(0, S().player.cash || 0);
    if (src.slice(0, 5) === 'acct:') { const a = B.acct(src.slice(5)); return a ? Math.max(0, a.bal) : 0; }
    if (src.slice(0, 5) === 'card:') { const c = B.card(src.slice(5)); return c && !c.closed && c.type === 'credit' ? Math.max(0, r2(c.limit - c.bal)) : 0; }
    return 0;
  }
  B.avail = avail;
  const kindOf = (src) => (src === 'cash' ? 'cash' : src.slice(0, 5) === 'card:' ? 'credit' : 'debit');
  function candidates(method) {
    const b = BK(), out = [], add = (s) => { if (s && out.indexOf(s) < 0) out.push(s); };
    const chk = checkings().map((a) => 'acct:' + a.id), cr = B.cards().filter((c) => c.type === 'credit').map((c) => 'card:' + c.id);
    if (!method || method === 'auto') { if (b.pref && b.pref !== 'auto') add(normSrc(b.pref)); add('cash'); chk.forEach(add); cr.forEach(add); }
    else if (method === 'cash') add('cash');
    else if (method === 'debit') chk.forEach(add);
    else if (method === 'credit') cr.forEach(add);
    else { const s = normSrc(method); if (s && s.slice(0, 5) === 'acct:' && B.acct(s.slice(5)).type !== 'checking') return out; add(s); }
    return out;
  }

  /* ---------- the money contract ---------- */
  B.pay = function (amount, o) {
    o = o || {}; amount = r2(amount);
    if (!(amount > 0)) return { ok: true, method: 'cash', src: 'cash' };
    const c = candidates(o.method);
    for (const src of c) if (avail(src) + 1e-9 >= amount) { post(src, -amount, o.desc || 'Purchase', o.cat || 'shopping'); return { ok: true, method: kindOf(src), src }; }
    return { ok: false, method: null, reason: c.length ? (c.length === 1 && c[0] === 'cash' ? 'Not enough cash' : 'Insufficient funds') : 'No such payment method' };
  };
  B.options = function (amount) {
    amount = amount || 0; const out = [], st = S();
    out.push({ id: 'cash', kind: 'cash', label: 'Cash', sub: $(st.player.cash || 0, 'cents') + ' on hand', avail: avail('cash'), ok: avail('cash') + 1e-9 >= amount });
    for (const a of checkings()) {
      const c = BK().cards.find((k) => k.type === 'debit' && k.acct === a.id && !k.closed);
      out.push({ id: 'acct:' + a.id, kind: 'debit', label: (c ? B.cardName(c) : B.acctName(a)), sub: P[a.bank].checking.name + ' · ' + $(a.bal, 'cents'), avail: avail('acct:' + a.id), ok: avail('acct:' + a.id) + 1e-9 >= amount, bank: a.bank });
    }
    for (const c of B.cards()) if (c.type === 'credit') {
      const av = avail('card:' + c.id);
      out.push({ id: 'card:' + c.id, kind: 'credit', label: B.cardName(c), sub: $(av) + ' available · ' + (c.apr * 100).toFixed(1) + '% APR', avail: av, ok: av + 1e-9 >= amount, bank: c.bank });
    }
    return out;
  };
  B.earn = function (amount, o) {
    o = o || {}; amount = r2(amount); if (!(amount > 0)) return { ok: false };
    const cat = o.cat || 'other', desc = o.desc || 'Income';
    let to = o.to || 'cash';
    if (to === 'bank') {
      const p = B.primary();
      if (!p) {
        const fee = r2(amount * 0.03);
        post('cash', amount, desc + ' (paper cheque)', cat);
        post('cash', -fee, 'Cheque-cashing fee 3% — no bank account', 'fees');
        return { ok: true, src: 'cash', fee };
      }
      to = 'acct:' + p.id;
    }
    const src = normSrc(to) || 'cash';
    post(src, amount, desc, cat);
    return { ok: true, src, fee: 0 };
  };
  B.liquid = function () { let n = Math.max(0, S().player.cash || 0); for (const a of BK().accounts) if (a.type === 'checking') n += Math.max(0, a.bal); return r2(n); };
  B.savingsTotal = function () { let n = 0; for (const a of BK().accounts) if (a.type === 'savings') n += a.bal; return r2(n); };
  B.creditAvail = function () { let n = 0; for (const c of B.cards()) if (c.type === 'credit') n += avail('card:' + c.id); return r2(n); };
  B.canAfford = function (n) { for (const o of B.options(n)) if (o.ok) return true; return false; };
  B.bill = function (amount, o) {
    o = o || {}; amount = r2(amount); if (!(amount > 0)) return { ok: true, paid: 0, shortfall: 0 };
    const desc = o.desc || 'Bill', cat = o.cat || 'other'; let left = amount;
    const take = (src) => { if (left <= 0) return; const n = Math.min(left, avail(src)); if (n > 0) { post(src, -n, desc, cat); left = r2(left - n); } };
    for (const a of checkings()) take('acct:' + a.id);
    take('cash');
    for (const a of BK().accounts) if (a.type === 'savings') take('acct:' + a.id);
    if (left > 0) { /* overdraft cover */
      const p = B.primary(), pr = p && P[p.bank].checking;
      if (p && pr.overdraft > 0 && p.bal - left >= -pr.overdraft) {
        post('acct:' + p.id, -left, desc + ' (overdraft)', cat); post('acct:' + p.id, -pr.odFee, 'Overdraft fee', 'fees'); left = 0;
        HC.notify({ app: 'bank', title: 'Overdraft used', body: bankDef(p.bank).short + ' covered ' + desc + ' and charged ' + $(pr.odFee) + '.', kind: 'bad' });
      }
    }
    if (left > 0) addArrears(left, desc, cat);
    return { ok: left <= 0, paid: r2(amount - left), shortfall: left };
  };
  function addArrears(amt, desc, cat) {
    const b = BK(), fee = r2(Math.max(10, amt * 0.05));
    b.arrears.bal = r2(b.arrears.bal + amt + fee); b.arrears.items.unshift({ t: HC.time.min, desc, amt: r2(amt + fee) }); if (b.arrears.items.length > 12) b.arrears.items.length = 12;
    if (!b.arrears.since) b.arrears.since = HC.time.day;
    /* the unpaid charge is an expense the player still owes: log it so cash-flow tells the truth */
    log('arrears', -r2(amt), desc + ' (unpaid — in arrears)', cat || 'debt', -b.arrears.bal); log('arrears', -fee, 'Late fee', 'fees', -b.arrears.bal);
    b.cr.late++; hit(14);
    HC.notify({ app: 'bank', title: 'Payment missed: ' + desc, body: $(amt, 'cents') + ' unpaid plus a ' + $(fee, 'cents') + ' late fee. Arrears accrue 36% APR and hurt your credit.', kind: 'bad' });
  }
  B.payArrears = function (amt, src) {
    const b = BK(); amt = r2(Math.min(amt, b.arrears.bal)); src = normSrc(src || 'cash');
    if (!(amt > 0) || !src || kindOf(src) === 'credit' || avail(src) + 1e-9 < amt) return false;
    post(src, -amt, 'Arrears payment', 'transfer'); b.arrears.bal = r2(b.arrears.bal - amt);
    if (b.arrears.bal <= 0.005) { b.arrears.bal = 0; b.arrears.since = 0; b.arrears.items = []; }
    return true;
  };

  /* ---------- accounts ---------- */
  B.canOpen = function (bankId, type) {
    const pr = P[bankId]; if (!pr || !pr[type]) return { ok: false, reason: 'Not offered' };
    if (BK().accounts.some((a) => a.bank === bankId && a.type === type)) return { ok: false, reason: 'You already hold one' };
    if (type === 'savings' && pr.member && bankId !== 'ping' && !B.hasAccount(bankId)) return { ok: false, reason: 'Open a checking account first' };
    if (type === 'savings' && bankId === 'ping' && !B.hasAccount('ping')) return { ok: false, reason: 'Open Ping Spend first' };
    return { ok: true, min: pr[type].minOpen };
  };
  B.openAccount = function (bankId, type, deposit, src) {
    const c = B.canOpen(bankId, type); if (!c.ok) return c;
    deposit = r2(deposit || 0); src = normSrc(src || 'cash') || 'cash';
    if (deposit + 1e-9 < c.min) return { ok: false, reason: 'Minimum opening deposit is ' + $(c.min) };
    if (kindOf(src) === 'credit' || avail(src) + 1e-9 < deposit) return { ok: false, reason: 'Not enough funds for the opening deposit' };
    const b = BK(), a = { id: nid('a'), bank: bankId, type, bal: 0, opened: HC.time.day, no: no4() };
    b.accounts.push(a);
    if (deposit > 0) { post(src, -deposit, 'Opening deposit → ' + B.acctName(a), 'transfer'); post('acct:' + a.id, deposit, 'Opening deposit', 'transfer'); }
    if (type === 'checking') {
      b.cards.push({ id: nid('c'), bank: bankId, type: 'debit', acct: a.id, no: no4(), opened: HC.time.day });
      if (!b.primary || !B.acct(b.primary)) b.primary = a.id;
    }
    if (b.cr.oldest == null) b.cr.oldest = HC.time.day;
    HC.stat('accountsOpened'); HC.bus.emit('account', a);
    return { ok: true, acct: a };
  };
  B.closeAccount = function (id) {
    const b = BK(), a = B.acct(id); if (!a) return { ok: false, reason: 'No such account' };
    if (a.bal < 0) return { ok: false, reason: 'Clear the negative balance first' };
    if (a.type === 'checking' && b.accounts.some((x) => x.bank === a.bank && x.type === 'savings') && P[a.bank].member) return { ok: false, reason: 'Close your savings here first' };
    if (a.type === 'checking' && b.cards.some((c) => c.bank === a.bank && c.type === 'credit' && !c.closed && P[a.bank].member)) return { ok: false, reason: 'Pay off and close your card here first' };
    if (a.bal > 0) { const n = a.bal; post('acct:' + a.id, -n, 'Account closed — balance paid out', 'transfer'); post('cash', n, 'Closing balance from ' + B.acctName(a), 'transfer'); }
    b.accounts.splice(b.accounts.indexOf(a), 1);
    b.cards = b.cards.filter((c) => !(c.type === 'debit' && c.acct === id));
    if (b.primary === id) { const p = checkings()[0]; b.primary = p ? p.id : null; }
    if (b.pref === 'acct:' + id) b.pref = 'auto';
    return { ok: true };
  };
  B.setPrimary = function (id) { const a = B.acct(id); if (a && a.type === 'checking') { BK().primary = id; return true; } return false; };
  B.setPref = function (m) { BK().pref = m === 'auto' || normSrc(m) ? m : 'auto'; return BK().pref; };
  B.atmFeeFor = function (acct, atmBank) {
    if (!atmBank || acct.bank === atmBank || acct.bank === 'aurum') return 0;
    if (acct.bank === 'ping') return P.ping.atmFee;
    return (P[atmBank] && P[atmBank].atmFee) || 3;
  };
  B.deposit = function (acctId, amt, atmBank) {
    const a = B.acct(acctId); amt = r2(amt); if (!a || !(amt > 0)) return { ok: false, reason: 'Enter an amount' };
    const fee = B.atmFeeFor(a, atmBank);
    if (avail('cash') + 1e-9 < amt) return { ok: false, reason: 'You do not have that much cash' };
    post('cash', -amt, 'Cash deposit → ' + B.acctName(a), 'transfer'); post('acct:' + a.id, amt, 'Cash deposit', 'transfer');
    if (fee > 0) post('acct:' + a.id, -fee, 'Out-of-network ATM fee', 'fees');
    return { ok: true, fee };
  };
  B.withdraw = function (acctId, amt, atmBank) {
    const a = B.acct(acctId); amt = r2(amt); if (!a || !(amt > 0)) return { ok: false, reason: 'Enter an amount' };
    const fee = B.atmFeeFor(a, atmBank);
    if (a.bal + 1e-9 < amt + fee) return { ok: false, reason: 'Insufficient funds' + (fee ? ' (incl. ' + $(fee, 'cents') + ' fee)' : '') };
    post('acct:' + a.id, -amt, 'Cash withdrawal', 'transfer'); post('cash', amt, 'Cash withdrawal ← ' + B.acctName(a), 'transfer');
    if (fee > 0) post('acct:' + a.id, -fee, 'Out-of-network ATM fee', 'fees');
    return { ok: true, fee };
  };
  B.transfer = function (fromId, toId, amt) {
    const a = B.acct(fromId), b = B.acct(toId); amt = r2(amt);
    if (!a || !b || a === b) return { ok: false, reason: 'Pick two different accounts' };
    if (!(amt > 0)) return { ok: false, reason: 'Enter an amount' };
    if (a.bal + 1e-9 < amt) return { ok: false, reason: 'Insufficient funds' };
    post('acct:' + a.id, -amt, 'Transfer → ' + B.acctName(b), 'transfer'); post('acct:' + b.id, amt, 'Transfer ← ' + B.acctName(a), 'transfer');
    return { ok: true };
  };

  /* ---------- income, debt, net worth ---------- */
  /* average weekly income used for lending decisions */
  B.income = function () {
    const w = BK().weeks, cur = HC.time.week; let sum = 0, n = 0, curInc = 0;
    for (let i = w.length - 1; i >= 0 && n < 4; i--) {
      let t = 0; for (const c of INCOME_CATS) t += w[i].inc[c] || 0;
      if (w[i].w === cur) { curInc = t; continue; }
      if (w[i].w < cur - 5) break; sum += t; n++;
    }
    return r2(Math.max(n ? sum / n : 0, n ? 0 : curInc));
  };
  B.weeklyDebtService = function () { let n = 0; for (const l of BK().loans) n += l.payment; for (const c of B.cards()) if (c.type === 'credit') n += Math.min(c.bal, Math.max(25, c.bal * 0.03)); return r2(n); };
  B.totalDebt = function () { const b = BK(); let n = b.arrears.bal; for (const l of b.loans) n += l.bal; for (const c of b.cards) if (c.type === 'credit' && !c.closed) n += Math.max(0, c.bal); for (const a of b.accounts) if (a.bal < 0) n -= a.bal; return r2(n); };
  B.netWorth = function () {
    const b = BK(), st = S(); let bank = 0; for (const a of b.accounts) bank += Math.max(0, a.bal);
    const assets = {}, debts = {}; let at = 0, dt = 0;
    for (const p of F.assets) { let v = 0; try { v = +p.value() || 0; } catch (e) { v = 0; } if (v) { assets[p.label] = r2((assets[p.label] || 0) + v); at += v; } }
    let loans = 0; for (const l of b.loans) { loans += l.bal; debts[LOAN_LABEL[l.kind] || 'Loan'] = r2((debts[LOAN_LABEL[l.kind] || 'Loan'] || 0) + l.bal); }
    let cards = 0; for (const c of b.cards) if (c.type === 'credit' && !c.closed && c.bal > 0) cards += c.bal; if (cards) debts['Credit cards'] = r2(cards);
    let od = 0; for (const a of b.accounts) if (a.bal < 0) od -= a.bal; if (od) debts.Overdraft = r2(od);
    if (b.arrears.bal > 0) debts.Arrears = b.arrears.bal;
    for (const p of F.debts) { let v = 0; try { v = +p.value() || 0; } catch (e) { v = 0; } if (v) { debts[p.label] = r2((debts[p.label] || 0) + v); dt += v; } }
    let invest = 0; try { invest = HC.market && S().market ? HC.market.value() : 0; } catch (e) { invest = 0; }
    const cash = r2(Math.max(0, st.player.cash || 0)), debt = r2(loans + cards + od + b.arrears.bal + dt);
    return { cash, bank: r2(bank), invest: r2(invest), assets, assetTotal: r2(at), debts, debt, total: r2(cash + bank + invest + at - debt) };
  };

  /* ---------- credit score ---------- */
  function hit(pts) { const b = BK(); b.score = clamp(b.score - pts, 300, 850); }
  function utilisation() { let lim = 0, bal = 0; for (const c of B.cards()) if (c.type === 'credit') { lim += c.limit; bal += Math.max(0, c.bal); } return lim > 0 ? bal / lim : null; }
  function factorParts() {
    const b = BK(), cr = b.cr, day = HC.time.day;
    const pay = (cr.onTime + 4) / (cr.onTime + cr.late * 4 + cr.defaults * 25 + 6);
    const u = utilisation(), util = u == null ? 0.5 : u <= 0.1 ? 1 : clamp(1 - Math.pow((u - 0.1) / 0.9, 0.8), 0, 1);
    const ageW = cr.oldest == null ? 0 : (day - cr.oldest) / 7, age = clamp(ageW / 40, 0, 1);
    const types = {}; for (const a of b.accounts) types[a.type] = 1; if (B.cards().some((c) => c.type === 'credit')) types.credit = 1; if (b.loans.length) types.loan = 1;
    const mix = Object.keys(types).length / 4;
    cr.pulls = cr.pulls.filter((d) => day - d < 56); const inq = 1 - clamp(cr.pulls.length / 5, 0, 1);
    const bk = cr.bkDay != null ? clamp(1 - (day - cr.bkDay) / 280, 0, 1) : 0;
    return { pay, util, u, age, ageW, mix, inq, bk, arrears: b.arrears.bal > 0 };
  }
  function scoreTarget() { const f = factorParts(); return clamp(315 + f.pay * 192 + f.util * 165 + f.age * 83 + f.mix * 55 + f.inq * 55 - f.bk * 220 - (f.arrears ? 40 : 0), 300, 850); }
  B.score = () => Math.round(BK().score);
  B.scoreBand = function (s) { s = s == null ? B.score() : s; return s >= 780 ? 'Exceptional' : s >= 720 ? 'Very good' : s >= 660 ? 'Good' : s >= 600 ? 'Fair' : s >= 540 ? 'Poor' : 'Very poor'; };
  B.scoreFactors = function () {
    const f = factorParts(), cr = BK().cr, out = [];
    out.push({ label: 'Payment history', pct: f.pay, weight: 35, note: cr.late || cr.defaults ? cr.late + ' late, ' + cr.defaults + ' defaulted, ' + cr.onTime + ' on time' : cr.onTime ? cr.onTime + ' payment' + (cr.onTime > 1 ? 's' : '') + ', all on time' : 'No repayment history yet' });
    out.push({ label: 'Credit utilisation', pct: f.util, weight: 30, note: f.u == null ? 'No credit cards on file' : Math.round(f.u * 100) + '% of your limits in use' + (f.u > 0.3 ? ' — aim for under 30%' : '') });
    out.push({ label: 'Age of accounts', pct: f.age, weight: 15, note: cr.oldest == null ? 'No accounts yet' : 'Oldest account: ' + Math.floor(f.ageW) + ' weeks' });
    out.push({ label: 'Account mix', pct: f.mix, weight: 10, note: Math.round(f.mix * 4) + ' of 4 types (checking, savings, card, loan)' });
    out.push({ label: 'Recent applications', pct: f.inq, weight: 10, note: cr.pulls.length ? cr.pulls.length + ' hard pull' + (cr.pulls.length > 1 ? 's' : '') + ' in 8 weeks' : 'None in the last 8 weeks' });
    if (f.bk > 0) out.push({ label: 'Bankruptcy on file', pct: 1 - f.bk, weight: 0, note: 'Fades over about 40 weeks', bad: true });
    if (f.arrears) out.push({ label: 'Accounts in arrears', pct: 0, weight: 0, note: $(BK().arrears.bal, 'cents') + ' overdue', bad: true });
    return out;
  };

  /* ---------- cards ---------- */
  const scoreAdj = (s) => clamp(((740 - s) / 100) * 0.02, -0.012, 0.08);
  B.cardOffer = function (bankId) {
    const pr = P[bankId] && P[bankId].credit, b = BK(); if (!pr) return { ok: false, reason: 'Not offered' };
    const s = B.score(), inc = B.income();
    let limit = clamp(inc * pr.incomeX * clamp((s - 500) / 220, 0.25, 1.6), pr.min, pr.max);
    if (bankId === 'aurum') limit = clamp(Math.max(limit, B.liquid() * 0.25), pr.min, pr.max);
    limit = limit >= 5000 ? Math.round(limit / 500) * 500 : Math.round(limit / 100) * 100;
    const apr = r2((rate() + pr.spread + scoreAdj(s)) * 1e4) / 1e4;
    const o = { ok: true, bank: bankId, name: pr.name, limit, apr, minScore: pr.minScore, lateFee: pr.lateFee };
    if (HC.time.day < b.bkUntil) { o.ok = false; o.reason = 'Credit is frozen after bankruptcy (' + (b.bkUntil - HC.time.day) + ' days left)'; }
    else if (b.cards.some((c) => c.bank === bankId && c.type === 'credit' && !c.closed)) { o.ok = false; o.reason = 'You already carry this card'; }
    else if (P[bankId].member && !B.hasAccount(bankId)) { o.ok = false; o.reason = 'Customers only — open an account first'; }
    else if (s < pr.minScore) { o.ok = false; o.reason = 'Needs a credit score of ' + pr.minScore + ' (yours: ' + s + ')'; }
    else if (b.arrears.bal > 0) { o.ok = false; o.reason = 'Clear your arrears first'; }
    return o;
  };
  B.applyCard = function (bankId) {
    const o = B.cardOffer(bankId), b = BK();
    b.cr.pulls.push(HC.time.day); hit(4);
    if (!o.ok) return o;
    const c = { id: nid('c'), bank: bankId, type: 'credit', limit: o.limit, bal: 0, apr: o.apr, no: no4(), opened: HC.time.day, stmt: 0, paid: 0, minDue: 0, missed: 0, autopay: 'min' };
    b.cards.push(c); if (b.cr.oldest == null) b.cr.oldest = HC.time.day;
    HC.notify({ app: 'bank', title: o.name + ' approved', body: $(o.limit) + ' limit at ' + (o.apr * 100).toFixed(1) + '% APR. Pay the statement in full each week and you never pay interest.', kind: 'good' });
    return { ok: true, card: c };
  };
  B.payCard = function (cardId, amt, src) {
    const c = B.card(cardId); if (!c || c.type !== 'credit') return { ok: false, reason: 'No such card' };
    amt = r2(Math.min(amt, c.bal)); src = normSrc(src || (B.primary() ? 'acct:' + B.primary().id : 'cash'));
    if (!(amt > 0)) return { ok: false, reason: 'Nothing to pay' };
    if (!src || kindOf(src) === 'credit') return { ok: false, reason: 'Pay from cash or a bank account' };
    if (avail(src) + 1e-9 < amt) return { ok: false, reason: 'Insufficient funds' };
    post(src, -amt, 'Card payment → ' + B.cardName(c), 'transfer'); post('card:' + c.id, amt, 'Payment received — thank you', 'transfer');
    c.paid = r2((c.paid || 0) + amt);
    return { ok: true };
  };
  B.closeCard = function (cardId) { const c = B.card(cardId); if (!c || c.type !== 'credit') return { ok: false }; if (c.bal > 0.005) return { ok: false, reason: 'Pay the balance first' }; c.closed = true; if (BK().pref === 'card:' + c.id) BK().pref = 'auto'; return { ok: true }; };

  /* ---------- loans ---------- */
  const pmt = (A, apr, n) => { const r = apr / WPY; return r2(r > 0 ? (A * r) / (1 - Math.pow(1 + r, -n)) : A / n); };
  B.pmt = pmt;
  B.quotes = function (kind, amount, weeks, o) {
    o = o || {}; amount = r2(amount); const out = [], b = BK(), s = B.score(), inc = B.income();
    let liquidAll = B.liquid() + B.savingsTotal(); try { if (HC.market && S().market) liquidAll += HC.market.value(); } catch (e) { /* optional */ }
    const incomeEq = inc + liquidAll * 0.004 + (o.income || 0) * 0.7, service = B.weeklyDebtService();
    for (const bank of D.banks) {
      const pr = P[bank.id].loans[kind]; if (!pr) continue; if (o.bank && o.bank !== bank.id) continue;
      const n = clamp(Math.round(weeks || pr.maxWeeks), 4, pr.maxWeeks);
      let apr = rate() + pr.spread + scoreAdj(s) + (n > pr.maxWeeks * 0.6 ? 0.004 : 0);
      const coll = o.collateral != null ? (typeof o.collateral === 'object' ? o.collateral.value : o.collateral) : null;
      if (pr.ltv && coll && amount > coll * 0.8) apr += 0.005;
      apr = Math.round(apr * 1e4) / 1e4;
      const payment = pmt(amount, apr, n);
      const q = { bank: bank.id, bankName: bank.short, kind, label: LOAN_LABEL[kind], amount, apr, payment, weeks: n, total: r2(payment * n), interest: r2(payment * n - amount), ok: true, reason: '' };
      const fail = (r) => { if (q.ok) { q.ok = false; q.reason = r; } };
      if (!(amount >= 100)) fail('Minimum loan is $100');
      if (HC.time.day < b.bkUntil) fail('Credit frozen after bankruptcy (' + (b.bkUntil - HC.time.day) + ' days left)');
      if (P[bank.id].member && !B.hasAccount(bank.id)) fail(bank.id === 'ping' ? 'PingPay customers only' : 'Customers only — open an account first');
      if (b.arrears.bal > 0) fail('You have accounts in arrears');
      if (s < pr.minScore) fail('Needs a credit score of ' + pr.minScore + ' (yours: ' + s + ')');
      if (amount > pr.max) fail('Above this lender’s ' + $(pr.max) + ' limit');
      if (pr.ltv && kind !== 'business') { if (coll == null) fail('Needs collateral'); else if (amount > coll * pr.ltv + 0.01) fail('Needs at least ' + Math.round((1 - pr.ltv) * 100) + '% down'); }
      if (pr.ltv && kind === 'business' && coll != null && amount > coll * pr.ltv + 0.01) fail('Borrow up to ' + Math.round(pr.ltv * 100) + '% of the collateral');
      if (kind === 'personal' && b.loans.filter((l) => l.kind === 'personal').length >= 2) fail('Two personal loans already open');
      if (kind === 'student') { let sd = 0; for (const l of b.loans) if (l.kind === 'student') sd += l.bal; if (sd + amount > pr.max) fail('Student borrowing limit reached'); }
      else if (incomeEq <= 0) fail('No income on record yet');
      else if (service + payment > pr.dti * incomeEq) fail('Repayments too high for your income (' + $(payment) + '/wk needed)');
      out.push(q);
    }
    out.sort((x, y) => (y.ok - x.ok) || (x.apr - y.apr));
    return out;
  };
  /* o: { desc, collateral:{type, id, value}, to:'bank'|'cash'|'acct:<id>'|'none' }  ('none' = lender pays the seller directly) */
  B.borrow = function (q, o) {
    o = o || {}; if (!q || !q.ok) return null;
    const b = BK();
    const l = { id: nid('l'), bank: q.bank, kind: q.kind, principal: q.amount, bal: q.amount, apr: q.apr, payment: q.payment, weeks: q.weeks, left: q.weeks, opened: HC.time.day, missed: 0, desc: o.desc || q.label, collateral: o.collateral || null, secured: !!o.collateral };
    b.loans.push(l); b.cr.pulls.push(HC.time.day); hit(5); if (b.cr.oldest == null) b.cr.oldest = HC.time.day;
    let to = o.to || 'bank';
    if (to !== 'none') {
      if (to === 'bank') { const a = b.accounts.find((x) => x.bank === q.bank && x.type === 'checking') || B.primary(); to = a ? 'acct:' + a.id : 'cash'; }
      post(normSrc(to) || 'cash', q.amount, 'Loan proceeds — ' + l.desc, 'loan');
    }
    HC.stat('loansTaken'); HC.bus.emit('loan', l);
    return l;
  };
  B.payLoan = function (loanId, amt, src) {
    const l = B.loan(loanId); if (!l) return { ok: false, reason: 'No such loan' };
    amt = r2(Math.min(amt, l.bal)); src = normSrc(src || (B.primary() ? 'acct:' + B.primary().id : 'cash'));
    if (!(amt > 0)) return { ok: false, reason: 'Enter an amount' };
    if (!src || kindOf(src) === 'credit') return { ok: false, reason: 'Pay from cash or a bank account' };
    if (avail(src) + 1e-9 < amt) return { ok: false, reason: 'Insufficient funds' };
    post(src, -amt, 'Extra payment — ' + l.desc, 'debt'); l.bal = r2(l.bal - amt);
    if (l.bal <= 0.005) closeLoan(l, true);
    else { const r = l.apr / WPY; l.left = Math.max(1, Math.ceil(-Math.log(Math.max(1e-9, 1 - (l.bal * r) / l.payment)) / Math.log(1 + r)) || l.left); }
    return { ok: true, closed: l.bal <= 0.005 };
  };
  function closeLoan(l, good) {
    const b = BK(), i = b.loans.indexOf(l); if (i >= 0) b.loans.splice(i, 1); l.bal = 0;
    if (good) { b.cr.onTime += 2; HC.notify({ app: 'bank', title: 'Loan paid off', body: l.desc + ' is cleared. ' + (l.secured ? 'The lien on your collateral is released.' : 'Nicely done.'), kind: 'good' }); HC.bus.emit('loanPaid', l); }
  }
  B.loansOn = function (type, id) { return BK().loans.filter((l) => l.collateral && l.collateral.type === type && l.collateral.id === id); };
  /* selling something with a lien: earns the gross, clears the linked loan(s) from it, returns the net kept */
  B.settleSale = function (type, id, gross, o) {
    o = o || {}; const e = B.earn(gross, { desc: o.desc || 'Sale', cat: o.cat || 'sale', to: o.to || 'bank' }); let net = gross - (e.fee || 0);
    for (const l of B.loansOn(type, id)) { const n = Math.min(l.bal, avail(e.src)); if (n > 0) { post(e.src, -n, 'Loan settled from sale — ' + l.desc, 'debt'); l.bal = r2(l.bal - n); net -= n; } if (l.bal <= 0.005) closeLoan(l, true); else { l.secured = false; l.collateral = null; l.apr = r2((l.apr + 0.04) * 1e4) / 1e4; l.payment = pmt(l.bal, l.apr, Math.max(4, l.left)); } }
    return r2(net);
  };
  B.schedule = function (l, n) {
    const out = []; let bal = l.bal; const r = l.apr / WPY;
    for (let i = 0; i < (n || 8) && bal > 0.005; i++) { const int = r2(bal * r), pay = Math.min(l.payment, r2(bal + int)), prin = r2(pay - int); bal = r2(bal - prin); out.push({ week: HC.time.week + 1 + i, payment: pay, interest: int, principal: prin, bal: Math.max(0, bal) }); }
    return out;
  };

  /* ---------- the weekly cycle ---------- */
  function collect(amount, desc, cat) { /* auto-debit: checking, then savings, then cash. returns amount actually taken */
    let left = amount; const take = (src) => { if (left <= 0) return; const n = Math.min(left, avail(src)); if (n > 0) { post(src, -n, desc, cat); left = r2(left - n); } };
    for (const a of checkings()) take('acct:' + a.id);
    for (const a of BK().accounts) if (a.type === 'savings') take('acct:' + a.id);
    take('cash');
    return r2(amount - left);
  }
  function weekly() {
    const b = BK(), day = HC.time.day;
    /* 1. savings interest + account fees */
    for (const a of b.accounts) {
      if (a.type === 'savings' && a.bal > 0) {
        const pr = P[a.bank].savings, apy = B.apy(a);
        let base = a.bal, int = 0;
        if (pr.cap && base > pr.cap) int = (pr.cap * apy + (base - pr.cap) * apy * 0.3) / WPY; else int = (base * apy) / WPY;
        if (int >= 0.01) post('acct:' + a.id, int, 'Interest ' + (apy * 100).toFixed(2) + '% APY', 'invest');
      } else if (a.type === 'checking') {
        const pr = P[a.bank].checking;
        if (pr.fee > 0 && a.bal < pr.waive) { post('acct:' + a.id, -pr.fee, 'Account fee (waived above ' + $(pr.waive) + ')', 'fees'); }
        if (a.bal < 0) { const od = -a.bal; post('acct:' + a.id, od, 'Overdrawn balance sent to collections', 'transfer'); b.arrears.bal = r2(b.arrears.bal + od); b.arrears.items.unshift({ t: HC.time.min, desc: 'Overdrawn ' + B.acctName(a), amt: od }); if (!b.arrears.since) b.arrears.since = day; hit(10); }
      }
    }
    /* 2. loans */
    for (const l of b.loans.slice()) {
      const int = r2((l.bal * l.apr) / WPY), due = Math.min(l.payment, r2(l.bal + int));
      const got = collect(due, LOAN_LABEL[l.kind] + ' payment — ' + l.desc, 'debt');
      l.bal = r2(l.bal + int - got);
      if (got + 0.005 >= due) { l.missed = 0; l.left = Math.max(0, l.left - 1); b.cr.onTime++; if (l.bal <= 0.005) closeLoan(l, true); }
      else {
        l.missed++; b.cr.late++; const fee = r2(Math.max(25, due * 0.04)); l.bal = r2(l.bal + fee); hit(22);
        log('loan:' + l.id, -fee, 'Late fee — ' + l.desc, 'fees', -l.bal);
        if (l.missed >= 3) defaultLoan(l);
        else HC.notify({ app: 'bank', title: 'Loan payment missed', body: l.desc + ': ' + $(due - got, 'cents') + ' short, ' + $(fee) + ' late fee added. ' + (l.secured ? (3 - l.missed) + ' more and the lender repossesses.' : (3 - l.missed) + ' more and it goes to collections.'), kind: 'bad' });
      }
    }
    /* 3. credit card statements */
    for (const c of b.cards) {
      if (c.type !== 'credit' || c.closed) continue;
      const pr = P[c.bank].credit;
      if (c.stmt > 0) {
        if (c.autopay && c.autopay !== 'off') { const want = Math.max(0, (c.autopay === 'full' ? c.stmt : c.minDue) - c.paid), p = B.primary(); if (want > 0 && p && p.bal >= want) B.payCard(c.id, want, 'acct:' + p.id); }
        const unpaid = Math.max(0, r2(Math.min(c.stmt, c.bal) - 0)), carried = Math.max(0, r2(c.stmt - c.paid));
        if (c.paid + 0.005 < c.minDue) {
          c.missed++; b.cr.late++; hit(20); post('card:' + c.id, -pr.lateFee, 'Late payment fee', 'fees');
          HC.notify({ app: 'bank', title: 'Card payment missed', body: B.cardName(c) + ': minimum of ' + $(c.minDue, 'cents') + ' was due. ' + $(pr.lateFee) + ' late fee charged.', kind: 'bad' });
        } else { c.missed = 0; b.cr.onTime++; }
        if (carried > 0.005 && unpaid > 0) { const int = r2((Math.min(carried, c.bal) * c.apr) / WPY); if (int > 0) post('card:' + c.id, -int, 'Interest on carried balance', 'debt'); }
        if (c.missed >= 4) { /* charged off */
          const owed = c.bal; post('card:' + c.id, owed, 'Balance charged off to collections', 'transfer'); c.closed = true; b.arrears.bal = r2(b.arrears.bal + owed); b.arrears.items.unshift({ t: HC.time.min, desc: 'Charged-off ' + pr.name, amt: owed }); if (!b.arrears.since) b.arrears.since = day;
          b.cr.defaults++; hit(90); if (b.pref === 'card:' + c.id) b.pref = 'auto';
          HC.notify({ app: 'bank', title: pr.name + ' closed', body: 'Four missed payments. ' + $(owed, 'cents') + ' has been sent to collections.', kind: 'bad' });
          continue;
        }
      }
      c.stmt = Math.max(0, c.bal); c.paid = 0; c.minDue = c.stmt > 0 ? r2(Math.min(c.stmt, Math.max(25, c.stmt * 0.04))) : 0;
      if (c.stmt > 0 && c.autopay === 'off') HC.notify({ app: 'bank', title: 'Card statement ready', body: B.cardName(c) + ': ' + $(c.stmt, 'cents') + ' owed, minimum ' + $(c.minDue, 'cents') + ' due within the week.', kind: 'info' });
      /* periodic limit review */
      if ((day - c.opened) % 56 < 7 && day - c.opened >= 56 && c.missed === 0 && B.score() >= pr.minScore + 20) { const nl = Math.min(pr.max, Math.round((c.limit * 1.25) / 100) * 100); if (nl > c.limit) { c.limit = nl; HC.notify({ app: 'bank', title: 'Credit limit raised', body: B.cardName(c) + ' now has a ' + $(nl) + ' limit.', kind: 'good' }); } }
    }
    /* 4. arrears: penalty interest + collections sweep (leaves you $50 to eat) */
    if (b.arrears.bal > 0) {
      const int = r2((b.arrears.bal * 0.36) / WPY); b.arrears.bal = r2(b.arrears.bal + int); log('arrears', -int, 'Penalty interest on arrears', 'debt', -b.arrears.bal);
      const can = Math.max(0, r2(B.liquid() - 50)), want = Math.min(b.arrears.bal, can);
      if (want > 0) { const got = collect(want, 'Collections — arrears recovered', 'transfer'); b.arrears.bal = r2(b.arrears.bal - got); }
      if (b.arrears.bal <= 0.005) { b.arrears.bal = 0; b.arrears.since = 0; b.arrears.items = []; HC.notify({ app: 'bank', title: 'Arrears cleared', body: 'You are square with your creditors again.', kind: 'good' }); }
      else { hit(8); b.cr.late++; }
    }
    /* 5. score drifts toward what the file supports */
    const before = Math.round(b.score), tgt = scoreTarget();
    b.score = clamp(b.score + (tgt - b.score) * 0.22, 300, 850);
    const after = Math.round(b.score);
    if (Math.abs(after - before) >= 12) HC.notify({ app: 'bank', title: 'Credit score ' + (after > before ? 'up' : 'down') + ' to ' + after, body: B.scoreBand(after) + ' (' + (after > before ? '+' : '') + (after - before) + ' this week)', kind: after > before ? 'good' : 'bad' });
    HC.bus.emit('score', after);
    weekRow();
  }
  function defaultLoan(l) {
    const b = BK(); b.cr.defaults++; hit(90);
    if (l.secured && l.collateral) {
      const v = l.collateral.value || 0, rec = r2(v * 0.7), def = Math.max(0, r2(l.bal - rec));
      HC.bus.emit('repo', { type: l.collateral.type, id: l.collateral.id, loan: l });
      HC.notify({ app: 'bank', title: 'Repossession', body: l.desc + ': the lender has taken the collateral after three missed payments.' + (def > 0 ? ' ' + $(def) + ' is still owed and has gone to collections.' : ''), kind: 'bad' });
      if (def > 0) { b.arrears.bal = r2(b.arrears.bal + def); b.arrears.items.unshift({ t: HC.time.min, desc: 'Deficiency — ' + l.desc, amt: def }); if (!b.arrears.since) b.arrears.since = HC.time.day; }
    } else {
      b.arrears.bal = r2(b.arrears.bal + l.bal); b.arrears.items.unshift({ t: HC.time.min, desc: 'Defaulted ' + l.desc, amt: l.bal }); if (!b.arrears.since) b.arrears.since = HC.time.day;
      HC.notify({ app: 'bank', title: 'Loan in default', body: l.desc + ' has been sent to collections (' + $(l.bal, 'cents') + ').', kind: 'bad' });
    }
    closeLoan(l, false);
  }

  /* ---------- bankruptcy ---------- */
  B.insolvent = function () { const n = B.netWorth(); return n.total < 0 && n.debt > 500; };
  B.canFile = function () { const b = BK(); return B.insolvent() && !(b.cr.bkDay != null && HC.time.day - b.cr.bkDay < 224); };
  B.bankrupt = function () {
    if (!B.insolvent()) return { ok: false, reason: 'You are not insolvent' };
    const b = BK(); let wiped = 0, seized = 0;
    if (b.cr.bkDay != null && HC.time.day - b.cr.bkDay < 224) return { ok: false, reason: 'The court will not hear another petition for ' + (224 - (HC.time.day - b.cr.bkDay)) + ' days' };
    /* non-exempt liquid assets go to creditors first */
    const keep = 500; let pool = Math.max(0, B.liquid() + B.savingsTotal() - keep);
    for (const c of b.cards) if (c.type === 'credit' && !c.closed) { if (c.bal > 0) { wiped += c.bal; post('card:' + c.id, c.bal, 'Discharged in bankruptcy', 'transfer'); } c.closed = true; }
    for (const l of b.loans.slice()) if (!l.secured && l.kind !== 'student') { wiped += l.bal; closeLoan(l, false); }
    wiped += b.arrears.bal; b.arrears = { bal: 0, since: 0, items: [] };
    for (const a of b.accounts) if (a.bal < 0) { wiped -= a.bal; post('acct:' + a.id, -a.bal, 'Discharged in bankruptcy', 'transfer'); }
    pool = Math.min(pool, wiped);
    if (pool > 0) seized = collect(pool, 'Bankruptcy trustee — assets surrendered', 'legal');
    wiped = r2(wiped);
    b.score = 320; b.cr.bkDay = HC.time.day; b.cr.defaults++; b.bkUntil = HC.time.day + 56; b.bankruptcies = (b.bankruptcies || 0) + 1; b.pref = 'auto';
    HC.news.post({ cat: 'city', head: 'Court notices: personal bankruptcy filed', body: 'A petition discharging ' + $(wiped) + ' of unsecured debt was granted at Verity County Court this morning.' });
    HC.notify({ app: 'bank', title: 'Bankruptcy discharged', body: $(wiped) + ' of unsecured debt wiped. Cards closed, credit frozen for 8 weeks, and the filing stays on your record for years. Secured and student loans remain.', kind: 'bad' });
    HC.bus.emit('bankruptcy', { wiped, seized });
    return { ok: true, wiped, seized };
  };

  /* ---------- upcoming recurring charges (bank's own + anything other systems register) ---------- */
  B.upcoming = function () {
    const out = [], b = BK(), nextMon = (HC.time.week + 1) * 7;
    for (const l of b.loans) out.push({ id: 'loan:' + l.id, label: l.desc, sub: LOAN_LABEL[l.kind], amount: Math.min(l.payment, l.bal * (1 + l.apr / WPY)), day: nextMon });
    for (const c of b.cards) if (c.type === 'credit' && !c.closed && c.stmt > 0 && c.paid < c.minDue) out.push({ id: 'card:' + c.id, label: B.cardName(c), sub: 'Minimum payment', amount: c.minDue - c.paid, day: nextMon });
    for (const a of b.accounts) { const pr = P[a.bank].checking; if (a.type === 'checking' && pr.fee > 0 && a.bal < pr.waive) out.push({ id: 'fee:' + a.id, label: pr.name + ' fee', sub: bankDef(a.bank).short, amount: pr.fee, day: nextMon }); }
    for (const r of F.recurring) { try { const amt = typeof r.amount === 'function' ? r.amount() : r.amount, d = typeof r.nextDay === 'function' ? r.nextDay() : r.nextDay; if (amt) out.push({ id: r.id, label: r.label, sub: r.sub || '', amount: amt, day: d == null ? nextMon : d, income: !!r.income }); } catch (e) { /* provider not ready */ } }
    out.sort((x, y) => x.day - y.day);
    return out;
  };

  /* ---------- UI: shared bits ---------- */
  const bankChip = (id) => h('span.fin-chip', { style: { background: bankDef(id).color } }, bankDef(id).short);
  const toast = (t, k) => HC.ui.toast(t, k);
  function srcChooser(title, amount, cb, o) {
    o = o || {}; const opts = B.options(amount).filter((x) => x.kind !== 'credit' && (!o.exclude || x.id !== o.exclude));
    HC.ui.choose(title, opts.map((x) => ({ label: x.label, sub: x.sub, disabled: !x.ok, right: x.ok ? '' : 'short', onPick: () => cb(x.id) })));
  }

  /* ---------- UI: checkout ----------
     o = { title, sub, lines:[{name, price, q}], total, cat, desc, onPaid(method, info), onCancel,
           allowFinance:{kind:'auto'|'mortgage'|'personal'|'business'|'student', collateral:{type,id,value}|number, minDown:0..1, income} } */
  B.checkoutUI = function (o) {
    const total = r2(o.total != null ? o.total : (o.lines || []).reduce((s, l) => s + l.price * (l.q || 1), 0));
    let sel = null, mode = 'pay', down = 0, weeks = 0, qsel = null, done = false;
    const fin = o.allowFinance, finPr = fin && P.fvn.loans[fin.kind] ? fin : null;
    const minDown = fin ? r2(total * (fin.minDown != null ? fin.minDown : fin.kind === 'mortgage' ? 0.2 : fin.kind === 'auto' ? 0.1 : 0)) : 0;
    if (fin) { down = minDown; weeks = { mortgage: 160, auto: 48, personal: 32, business: 80, student: 96 }[fin.kind] || 32; }
    const body = h('div.col');
    const ctl = HC.ui.modal({ title: o.title || 'Checkout', sub: o.sub, body, onClose: () => { if (!done && o.onCancel) o.onCancel(); }, size: fin ? 'wide' : null, buttons: [] });
    const draw = () => {
      body.textContent = '';
      if (o.lines && o.lines.length) body.appendChild(h('div.card', [h('div.list', o.lines.map((l) => h('div.kv', [h('span', (l.q > 1 ? l.q + ' × ' : '') + l.name), h('span', $(l.price * (l.q || 1), 'cents'))]))), h('div.sep'), h('div.kv', [h('span', { style: { color: 'var(--fg)', fontWeight: 600 } }, 'Total'), h('span.acc', { style: { fontSize: '16px' } }, $(total, 'cents'))])]));
      else body.appendChild(h('div.row.sb', [h('span.mut', o.desc || 'Total due'), h('span.num.acc', { style: { fontSize: '18px' } }, $(total, 'cents'))]));
      if (finPr) body.appendChild(h('div.tabs', [h('button.tab' + (mode === 'pay' ? '.on' : ''), { onclick: () => { mode = 'pay'; draw(); } }, 'Pay in full'), h('button.tab' + (mode === 'fin' ? '.on' : ''), { onclick: () => { mode = 'fin'; draw(); } }, 'Finance it')]));
      const due = mode === 'fin' ? down : total;
      if (mode === 'fin') {
        const amt = r2(total - down), collateral = fin.collateral != null ? fin.collateral : { value: total };
        const qs = amt >= 100 ? B.quotes(fin.kind, amt, weeks, { collateral, income: fin.income }) : [];
        if (qsel && !qs.some((q) => q.bank === qsel && q.ok)) qsel = null; if (!qsel) { const f = qs.find((q) => q.ok); qsel = f ? f.bank : null; }
        const maxW = Math.max.apply(null, [16].concat(D.banks.map((b) => (P[b.id].loans[fin.kind] ? P[b.id].loans[fin.kind].maxWeeks : 0))));
        const dl = h('span.num', $(down)), wl = h('span.num', weeks + ' wk');
        const ds = h('input', { type: 'range', min: minDown, max: total, step: Math.max(1, Math.round(total / 200)), value: down, id: 'co-down', class: 'fin-range', oninput: (e) => { down = r2(+e.target.value); dl.textContent = $(down); }, onchange: () => draw() });
        const ws = h('input', { type: 'range', min: 4, max: maxW, step: 4, value: weeks, id: 'co-weeks', class: 'fin-range', oninput: (e) => { weeks = +e.target.value; wl.textContent = weeks + ' wk'; }, onchange: () => draw() });
        body.appendChild(h('div.card.col', [h('div.kv', [h('span', 'Down payment' + (minDown ? ' (min ' + $(minDown) + ')' : '')), dl]), ds, h('div.kv', [h('span', 'Term (16 weeks = 1 year)'), wl]), ws, h('div.kv', [h('span', 'Amount financed'), h('span', $(amt))])]));
        body.appendChild(h('div.cap', 'Lender offers · your score ' + B.score()));
        if (!qs.length) body.appendChild(h('div.empty', 'Nothing left to finance at this down payment.'));
        body.appendChild(h('div.col', qs.map((q) => h('div.card' + (q.ok ? '.click' : '') + (qsel === q.bank && q.ok ? '.hl' : ''), { style: q.ok ? null : { opacity: 0.55 }, onclick: () => { if (q.ok) { qsel = q.bank; draw(); } } }, [
          h('div.row.sb', [h('div.row', [bankChip(q.bank), h('b', (q.apr * 100).toFixed(2) + '% APR')]), q.ok ? h('span.num', $(q.payment, 'cents') + ' / wk') : h('span.pill.bad', 'Declined')]),
          h('div.xs.mut', q.ok ? q.weeks + ' weekly payments · ' + $(q.interest) + ' total interest' : q.reason)
        ]))));
      }
      body.appendChild(h('div.cap', mode === 'fin' ? 'Pay the ' + $(due) + ' down payment with' : 'Pay with'));
      const opts = B.options(due);
      if (!sel || !opts.some((x) => x.id === sel && x.ok)) { const pref = BK().pref, f = opts.find((x) => x.ok && x.id === pref) || opts.find((x) => x.ok); sel = f ? f.id : null; }
      body.appendChild(h('div.col', { style: { gap: '6px' } }, opts.map((x) => h('div.card.fin-src' + (x.ok ? '.click' : '') + (sel === x.id ? '.hl' : ''), { style: x.ok ? null : { opacity: 0.5 }, onclick: () => { if (x.ok) { sel = x.id; draw(); } } }, [
        h('div.row', [HC.ui.icon(x.kind === 'cash' ? 'cash' : 'bank', x.kind === 'credit' ? '#b78cff' : x.kind === 'cash' ? '#62d68c' : '#3fe0e8', 2), h('div.grow', [h('div.t', { style: { fontWeight: 600 } }, x.label), h('div.xs.mut', x.sub)]), x.ok ? (sel === x.id ? h('span.pill.acc', 'Selected') : null) : h('span.pill.bad', 'Short')])
      ]))));
      if (!opts.some((x) => x.ok) && due > 0) body.appendChild(h('div.sm.neg', mode === 'fin' ? 'You cannot cover the down payment.' : 'You cannot cover this' + (finPr ? ' outright — try financing.' : '.')));
      const can = mode === 'fin' ? !!qsel && (due <= 0 || !!sel) : !!sel;
      ctl.setButtons([{ label: 'Cancel', cls: 'ghost' }, { label: mode === 'fin' ? 'Sign & pay ' + $(due) : 'Pay ' + $(total, 'cents'), cls: 'pri', keep: true, disabled: !can, onClick: go }]);
    };
    const go = () => {
      if (mode === 'fin') {
        const amt = r2(total - down), collateral = fin.collateral != null ? (typeof fin.collateral === 'object' ? fin.collateral : { value: fin.collateral }) : { value: total };
        const q = B.quotes(fin.kind, amt, weeks, { collateral, income: fin.income, bank: qsel })[0];
        if (!q || !q.ok) { toast((q && q.reason) || 'Offer withdrawn', 'bad'); draw(); return; }
        if (down > 0) { const r = B.pay(down, { desc: (o.desc || o.title || 'Purchase') + ' — down payment', cat: o.cat || 'shopping', method: sel }); if (!r.ok) { toast(r.reason, 'bad'); draw(); return; } }
        const loan = B.borrow(q, { desc: o.desc || o.title || LOAN_LABEL[fin.kind], collateral: fin.collateral && typeof fin.collateral === 'object' ? fin.collateral : (fin.kind === 'personal' || fin.kind === 'student' ? null : collateral), to: 'none' });
        done = true; ctl.close(); toast('Financed ' + $(amt) + ' with ' + q.bankName + ' — ' + $(q.payment, 'cents') + '/wk', 'money');
        o.onPaid && o.onPaid('finance', { loan, down, quote: q, src: sel });
      } else {
        const r = B.pay(total, { desc: o.desc || o.title || 'Purchase', cat: o.cat || 'shopping', method: sel });
        if (!r.ok) { toast(r.reason, 'bad'); draw(); return; }
        done = true; ctl.close(); o.onPaid && o.onPaid(r.method, { src: r.src });
      }
    };
    draw(); return ctl;
  };

  /* ---------- UI: ATM ---------- */
  B.atmUI = function (bankId) {
    const bd = bankDef(bankId || 'fvn'); const body = h('div.col');
    const ctl = HC.ui.modal({ title: bd.short + ' ATM', sub: 'Cash on hand ' + $(S().player.cash, 'cents'), body, buttons: [{ label: 'Take card', cls: 'ghost' }] });
    const draw = () => {
      body.textContent = ''; const accts = BK().accounts;
      if (!accts.length) { body.appendChild(h('div.empty', [h('div', 'NO CARD DETECTED'), h('div.xs', { style: { marginTop: '6px' } }, 'You need a bank account to use an ATM. Tidewater Credit Union on Saltgate opens one for $5; PingPay opens from your phone.')])); return; }
      for (const a of accts) {
        const fee = B.atmFeeFor(a, bd.id);
        const quick = h('div.row.wrap', [20, 60, 100, 200, 500].map((n) => h('button.btn.sm', { disabled: a.bal < n + fee, onclick: () => act(B.withdraw(a.id, n, bd.id), 'Withdrew ' + $(n)) }, $(n))));
        quick.appendChild(h('button.btn.sm', { onclick: () => HC.ui.amount('Withdraw from ' + B.acctName(a), { max: Math.max(0, r2(a.bal - fee)), note: fee ? 'Fee ' + $(fee, 'cents') : null }, (n) => act(B.withdraw(a.id, n, bd.id), 'Withdrew ' + $(n, 'cents'))) }, 'Other'));
        body.appendChild(h('div.card.col', [
          h('div.row.sb', [h('div.row', [bankChip(a.bank), h('span', P[a.bank][a.type].name)]), h('span.num', { style: { fontSize: '16px' } }, $(a.bal, 'cents'))]),
          fee ? h('div.xs.mut', 'Out-of-network: ' + $(fee, 'cents') + ' per transaction') : h('div.xs.pos', 'No fee at this machine'),
          h('div.cap', 'Withdraw'), quick,
          h('button.btn.sm', { disabled: !(S().player.cash > 0), onclick: () => HC.ui.amount('Deposit cash to ' + B.acctName(a), { max: r2(S().player.cash) }, (n) => act(B.deposit(a.id, n, bd.id), 'Deposited ' + $(n, 'cents'))) }, 'Deposit cash')
        ]));
      }
    };
    const act = (r, msg) => { if (r.ok) toast(msg + (r.fee ? ' (fee ' + $(r.fee, 'cents') + ')' : ''), 'money'); else toast(r.reason, 'bad'); draw(); };
    draw(); return ctl;
  };

  /* ---------- UI: branch teller ---------- */
  B.branchUI = function (bankId) {
    const bd = bankDef(bankId), pr = P[bankId]; let tab = 'accounts'; const body = h('div.col');
    const ctl = HC.ui.modal({ title: bd.name, sub: pr.tag, size: 'wide', body, buttons: [{ label: 'Leave the desk', cls: 'ghost' }] });
    const ok = (r, msg) => { if (r && r.ok) toast(msg, 'good'); else toast((r && r.reason) || 'Declined', 'bad'); draw(); };
    const openFlow = (type) => {
      const p = pr[type], c = B.canOpen(bankId, type); if (!c.ok) { toast(c.reason, 'bad'); return; }
      const fund = (src) => HC.ui.amount('Opening deposit — ' + p.name, { min: c.min, def: Math.max(c.min, 0) || '', max: B.avail(src), note: c.min ? 'Minimum ' + $(c.min) + '.' : 'No minimum.' }, (n) => ok(B.openAccount(bankId, type, n, src), p.name + ' opened. Welcome to ' + bd.short + '.'));
      if (c.min <= 0 && !(S().player.cash > 0)) { ok(B.openAccount(bankId, type, 0, 'cash'), p.name + ' opened.'); return; }
      const others = B.options(0).filter((x) => x.kind === 'debit'); if (others.length) srcChooser('Fund it from', c.min, fund); else fund('cash');
    };
    const draw = () => {
      body.textContent = ''; const b = BK(), mine = b.accounts.filter((a) => a.bank === bankId);
      body.appendChild(h('div.tabs', [['accounts', 'Accounts'], ['cash', 'Cash desk'], ['cards', 'Cards'], ['loans', 'Loans']].map((t) => h('button.tab' + (tab === t[0] ? '.on' : ''), { onclick: () => { tab = t[0]; draw(); } }, t[1]))));
      if (pr.relationship && !mine.length) body.appendChild(h('div.note', [HC.ui.icon('lock', '#e8b830', 2), h('div.sm', 'Aurum accepts new clients with an opening deposit of ' + $(pr.relationship) + '. The banker smiles politely at anything less.')]));
      if (b.arrears.bal > 0) body.appendChild(h('div.card.row.sb', { style: { borderColor: 'var(--bad)' } }, [h('div', [h('div.neg', { style: { fontWeight: 600 } }, 'Arrears: ' + $(b.arrears.bal, 'cents')), h('div.xs.mut', '36% APR penalty interest. No lender will touch you until it is cleared.')]), h('button.btn.sm.bad', { onclick: () => srcChooser('Pay arrears from', 0, (src) => HC.ui.amount('Pay arrears', { max: Math.min(b.arrears.bal, B.avail(src)) }, (n) => { B.payArrears(n, src); draw(); })) }, 'Pay')]));
      if (tab === 'accounts') {
        if (mine.length) body.appendChild(h('div.col', mine.map((a) => h('div.card.row.sb', [h('div', [h('div', { style: { fontWeight: 600 } }, pr[a.type].name + ' ••' + a.no), h('div.xs.mut', a.type === 'savings' ? (B.apy(a) * 100).toFixed(2) + '% APY, paid weekly' : (pr.checking.fee ? $(pr.checking.fee) + '/wk fee under ' + $(pr.checking.waive) : 'No weekly fee') + (b.primary === a.id ? ' · direct deposit lands here' : ''))]), h('div.row', [h('span.num', { style: { fontSize: '16px' } }, $(a.bal, 'cents')), a.type === 'checking' && b.primary !== a.id ? h('button.btn.sm', { onclick: () => { B.setPrimary(a.id); draw(); } }, 'Make primary') : null, h('button.btn.sm.ghost', { onclick: () => HC.ui.confirm('Close ' + B.acctName(a) + '?', 'Any balance is paid out to you in cash.', () => ok(B.closeAccount(a.id), 'Account closed.'), 'Close account', 'bad') }, 'Close')])]))));
        body.appendChild(h('div.cap', 'Open an account'));
        body.appendChild(h('div.grid2', ['checking', 'savings'].map((type) => {
          const p = pr[type], c = B.canOpen(bankId, type);
          return h('div.card.col', [h('div.h2', p.name), h('div.xs.mut', p.perk),
            type === 'checking' ? [h('div.kv', [h('span', 'Weekly fee'), h('span', p.fee ? $(p.fee) + (p.waive ? ' (free ≥ ' + $(p.waive, 'short') + ')' : '') : 'None')]), h('div.kv', [h('span', 'Overdraft'), h('span', p.overdraft ? $(p.overdraft) + ' / ' + $(p.odFee) + ' fee' : 'Declined, no fee')])] : [h('div.kv', [h('span', 'Interest'), h('span.pos', (Math.max(0.001, rate() * p.apyK) * 100).toFixed(2) + '% APY')]), h('div.kv', [h('span', 'Tracks base rate'), h('span', Math.round(p.apyK * 100) + '%')])],
            h('div.kv', [h('span', 'Opening deposit'), h('span', p.minOpen ? $(p.minOpen) : 'None')]),
            h('button.btn.pri', { disabled: !c.ok, onclick: () => openFlow(type) }, c.ok ? 'Open' : c.reason)]);
        })));
      } else if (tab === 'cash') {
        if (!mine.length) body.appendChild(h('div.empty', 'Open an account here and the teller can take deposits and hand over cash, free of charge.'));
        body.appendChild(h('div.row.sb', [h('span.mut', 'Cash in your pocket'), h('span.num.acc', $(S().player.cash, 'cents'))]));
        for (const a of mine) body.appendChild(h('div.card.row.sb', [h('div', [h('div', { style: { fontWeight: 600 } }, pr[a.type].name), h('div.num.sm', $(a.bal, 'cents'))]), h('div.row', [
          h('button.btn.sm', { disabled: !(S().player.cash > 0), onclick: () => HC.ui.amount('Deposit cash', { max: r2(S().player.cash) }, (n) => ok(B.deposit(a.id, n), 'Deposited ' + $(n, 'cents'))) }, 'Deposit'),
          h('button.btn.sm', { disabled: !(a.bal > 0), onclick: () => HC.ui.amount('Withdraw cash', { max: a.bal }, (n) => ok(B.withdraw(a.id, n), 'Withdrew ' + $(n, 'cents'))) }, 'Withdraw')])]));
      } else if (tab === 'cards') {
        const have = b.cards.filter((c) => c.bank === bankId && !c.closed);
        for (const c of have) body.appendChild(h('div.card.row.sb', [h('div', [h('div', { style: { fontWeight: 600 } }, B.cardName(c)), h('div.xs.mut', c.type === 'debit' ? 'Spends straight from checking' : (c.apr * 100).toFixed(1) + '% APR · ' + $(c.limit) + ' limit')]), c.type === 'credit' ? h('span.num', $(c.bal, 'cents') + ' owed') : h('span.pill', 'Debit')]));
        const o = B.cardOffer(bankId);
        body.appendChild(h('div.card.col' + (o.ok ? '.hl' : ''), [h('div.row.sb', [h('div.h2', pr.credit.name), h('span.pill' + (o.ok ? '.good' : '.bad'), o.ok ? 'Pre-qualified' : 'Not yet')]),
          h('div.grid3', [h('div', [h('div.cap', 'Limit'), h('div.num', $(o.limit))]), h('div', [h('div.cap', 'APR'), h('div.num', (o.apr * 100).toFixed(1) + '%')]), h('div', [h('div.cap', 'Min. score'), h('div.num', o.minScore)])]),
          h('div.xs.mut', o.ok ? 'Statements close every Monday. Pay in full and there is no interest; carry a balance and it compounds weekly. Applying is a hard pull on your credit file.' : o.reason),
          h('button.btn.pri', { disabled: !o.ok, onclick: () => ok(B.applyCard(bankId), pr.credit.name + ' approved.') }, 'Apply')]));
      } else if (tab === 'loans') {
        const kinds = Object.keys(pr.loans);
        if (!B._lk || kinds.indexOf(B._lk) < 0) B._lk = kinds[0];
        const lp = pr.loans[B._lk]; B._la = B._la || 2000; B._lw = Math.min(B._lw || 16, lp.maxWeeks);
        const direct = B._lk === 'personal' || B._lk === 'business' || B._lk === 'student';
        const res = h('div');
        const quote = () => {
          res.textContent = ''; const q = B.quotes(B._lk, B._la, B._lw, { bank: bankId })[0]; if (!q) return;
          res.appendChild(h('div.card.col' + (q.ok ? '.hl' : ''), [h('div.row.sb', [h('b', $(q.amount) + ' over ' + q.weeks + ' weeks'), h('span.pill' + (q.ok ? '.good' : '.bad'), q.ok ? 'Approved in principle' : 'Declined')]),
            h('div.grid3', [h('div', [h('div.cap', 'APR'), h('div.num', (q.apr * 100).toFixed(2) + '%')]), h('div', [h('div.cap', 'Weekly'), h('div.num', $(q.payment, 'cents'))]), h('div', [h('div.cap', 'Total interest'), h('div.num', $(q.interest))])]),
            q.ok ? null : h('div.sm.neg', q.reason),
            direct ? h('button.btn.pri', { disabled: !q.ok, onclick: () => { const l = B.borrow(q, { desc: LOAN_LABEL[q.kind] + ' — ' + bd.short }); if (l) { toast($(q.amount) + ' paid into your account', 'money'); draw(); } } }, 'Sign & take the money') : h('div.xs.mut', 'Arranged at the point of sale: the dealer or agent pulls these offers up when you buy.')]));
        };
        body.appendChild(h('div.row.wrap', kinds.map((k) => h('button.btn.sm' + (B._lk === k ? '.pri' : ''), { onclick: () => { B._lk = k; draw(); } }, LOAN_LABEL[k]))));
        body.appendChild(h('div.grid2', [
          h('div.col', { style: { gap: '4px' } }, [h('label.cap', { for: 'ln-amt' }, 'Amount (max ' + $(lp.max, 'short') + ')'), h('input#ln-amt.inp', { type: 'number', value: B._la, min: 100, step: 100, oninput: (e) => { B._la = Math.max(0, +e.target.value || 0); quote(); } })]),
          h('div.col', { style: { gap: '4px' } }, [h('label.cap', { for: 'ln-wk' }, 'Term in weeks (max ' + lp.maxWeeks + ')'), h('input#ln-wk.inp', { type: 'number', value: B._lw, min: 4, max: lp.maxWeeks, step: 4, oninput: (e) => { B._lw = clamp(+e.target.value || 4, 4, lp.maxWeeks); quote(); } })])]));
        body.appendChild(h('div.xs.mut', 'Your score ' + B.score() + ' (' + B.scoreBand() + ') · income on file ' + $(B.income()) + '/wk · existing repayments ' + $(B.weeklyDebtService()) + '/wk' + (lp.ltv && B._lk !== 'business' ? ' · lends up to ' + Math.round(lp.ltv * 100) + '% of value' : '')));
        body.appendChild(res); quote();
        const lo = b.loans.filter((l) => l.bank === bankId);
        if (lo.length) { body.appendChild(h('div.cap', 'Your loans here')); for (const l of lo) body.appendChild(h('div.card.row.sb', [h('div', [h('div', { style: { fontWeight: 600 } }, l.desc), h('div.xs.mut', (l.apr * 100).toFixed(2) + '% · ' + $(l.payment, 'cents') + '/wk · ' + l.left + ' weeks left')]), h('span.num', $(l.bal, 'cents'))])); }
      }
    };
    draw(); return ctl;
  };

  /* ---------- lifecycle ---------- */
  HC.reg({
    id: 'bank',
    newGame(st) {
      st.player = st.player || {}; if (st.player.cash === undefined) st.player.cash = 1000;
      st.bank = { accounts: [], cards: [], loans: [], primary: null, pref: 'auto', score: 580, cr: { onTime: 0, late: 0, defaults: 0, pulls: [], oldest: null, bkDay: null }, arrears: { bal: 0, since: 0, items: [] }, tx: [], weeks: [], nw: [], bkUntil: 0, bankruptcies: 0, nextId: 1 };
    },
    migrate(st) {
      st.player = st.player || {}; if (st.player.cash === undefined) st.player.cash = 1000;
      if (!st.bank) this.newGame(st);
      const b = st.bank; b.arrears = b.arrears || { bal: 0, since: 0, items: [] }; b.nw = b.nw || []; b.weeks = b.weeks || []; b.cr = b.cr || { onTime: 0, late: 0, defaults: 0, pulls: [], oldest: null, bkDay: null };
    },
    onLoad(st) { if (!st.bank.nw.length) st.bank.nw.push({ d: HC.time.day, v: B.netWorth().total }); }
  });
  HC.bus.on('week', () => { if (HC.state && HC.state.bank) weekly(); });
  HC.bus.on('day', (d) => {
    if (!HC.state || !HC.state.bank) return; const b = BK();
    b.nw.push({ d, v: B.netWorth().total }); if (b.nw.length > 240) b.nw.splice(0, b.nw.length - 240);
  });
  B.netWorthHistory = (n) => { const a = BK().nw; return n ? a.slice(-n) : a.slice(); };
  B.weeks = (n) => { weekRow(); const a = BK().weeks; return n ? a.slice(-n) : a.slice(); };
  B.sum = (o) => { let n = 0; for (const k in o) n += o[k]; return r2(n); };
})();
