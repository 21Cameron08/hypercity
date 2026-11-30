/* HYPERCITY — the Verity Stock Exchange (VSE) and the Tradewise brokerage.

   Model, in one paragraph: each company has a hidden earnings run-rate that grows with its own trend and its sector's
   demand (HC.econ.demand). Every 28 days it reports; the surprise moves the price and resets what the market knows.
   Between reports the price random-walks around a fair value (known earnings x a multiple that depends on growth, rates
   and sentiment) driven by a market factor, a sector factor and its own noise, with slow mean reversion. Market regimes
   (bull, correction, crash, rebound) follow the economy. News lands as it happens and is priced in over about half an hour.

   HC.market:
     isOpen()                       Mon-Fri 9:30-16:00
     price(tk)  quote(tk)           quote -> {tk, last, bid, ask, chg, chgPct, open, high, low, prev, vol, pe, yield, mcap, eps, w52h, w52l}
     history(tk, n)                 daily closes (trading days), oldest first.   tk may be 'VSE'
     intraday(tk)  week(tk)         today's 5-minute prices / last ~5 sessions at 30-minute steps
     company(tk)  companies()       static + live fundamentals      sectors()  movers(n)  calendar(n)  newsFor(tk, n)
     nudge(tk, pct, reason)         external shock; pct is a fraction (0.05 = +5%). tk: ticker | sector name | 'VSE'
     account()  openAccount()  buyingPower()  deposit(amt, src)  withdraw(amt, dst)
     order({tk, side:'buy'|'sell', qty, type:'market'|'limit', limit}) -> {ok, id, filled, px, fee, reason}
     cancel(id)  orders()  positions()  trades()  value()  equity()  estimate({tk, side, qty, type, limit})
     watch(tk, on)  watchlist()  deskUI()
   Bus: 'marketOpen'() 'marketClose'() 'fill'(trade) 'earnings'({tk, eps, est, surprise}) 'marketRegime'(regime) */
(function () {
  'use strict';
  const HC = window.HC, D = HC.data, h = HC.h;
  const TD = 80, N = 78, OPEN = 570, CLOSE = 960, HCAP = 320;
  const clamp = HC.clamp, $ = HC.money;
  const r2 = (x) => Math.round(x * 100) / 100, r4 = (x) => Math.round(x * 1e4) / 1e4;
  const gauss = () => { let u = 0; while (u === 0) u = HC.rng.f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185307 * HC.rng.f()); };
  const S = () => HC.state.market;
  const M = (HC.market = {});

  /* tk: [price, eps, growth, payout, beta, vol, shares(M), rateSens, demandSens, demandKey] */
  const FUND = {
    PNGO: [184, 7.4, 0.11, 0.15, 1.2, 0.30, 1600, 0.6, 0.6, 'Technology'],
    HLXR: [62, 0.8, 0.28, 0, 1.7, 0.52, 900, 1.4, 0.9, 'Technology'],
    ARCD: [48, 2.6, 0.09, 0.2, 1.1, 0.38, 420, 0.5, 0.8, 'Entertainment'],
    KSTL: [37, 3.9, 0.03, 0.45, 1.0, 0.26, 1100, 0.5, 1.0, 'Automotive'],
    VLNT: [312, 9.8, 0.08, 0.25, 1.3, 0.34, 180, 0.4, 0.9, 'luxury'],
    BRSK: [54, 5.1, 0.04, 0.4, 1.1, 0.28, 700, 0.5, 1.0, 'Automotive'],
    FVNB: [71, 6.6, 0.04, 0.45, 1.0, 0.24, 1300, -0.8, 0.7, 'Banking'],
    AURM: [228, 15.0, 0.07, 0.3, 1.1, 0.27, 240, -0.6, 0.8, 'Banking'],
    SPIR: [96, 5.8, 0.03, 0.8, 0.9, 0.22, 380, 1.5, 0.8, 'Real Estate'],
    HVNR: [43, 2.9, 0.03, 0.85, 0.7, 0.18, 520, 1.3, 0.5, 'housing'],
    FRSH: [58, 3.6, 0.03, 0.5, 0.5, 0.16, 640, 0.2, 0.3, 'food'],
    PNWS: [29, 1.9, 0.05, 0.3, 0.3, 0.22, 480, 0.2, 0.9, 'discount'],
    SOLV: [83, 7.2, 0.02, 0.55, 0.8, 0.27, 950, 0.2, 0.7, 'Energy'],
    BRGT: [51, 3.3, 0.02, 0.75, 0.4, 0.13, 600, 1.2, 0.3, 'Energy'],
    NEON: [34, 1.7, 0.08, 0.1, 1.5, 0.42, 310, 0.7, 1.0, 'nightlife'],
    STRL: [22, 1.0, 0.05, 0.2, 1.2, 0.44, 260, 0.5, 0.9, 'Entertainment'],
    HLCY: [66, 3.7, 0.05, 0.35, 1.2, 0.29, 350, 0.6, 1.0, 'Hospitality'],
    BUNB: [119, 5.2, 0.06, 0.5, 0.6, 0.17, 720, 0.3, 0.3, 'food'],
    DRIP: [41, 1.3, 0.16, 0, 1.2, 0.36, 280, 0.9, 0.7, 'Hospitality'],
    IRNW: [27, 2.8, 0.02, 0.4, 1.3, 0.31, 450, 0.4, 1.1, 'Manufacturing'],
    LHAL: [74, 4.9, 0.05, 0.3, 1.1, 0.25, 330, 0.4, 0.9, 'Manufacturing'],
    MASN: [402, 14.2, 0.09, 0.3, 1.2, 0.28, 250, 0.4, 0.9, 'luxury'],
    VNTR: [156, 6.9, 0.06, 0.4, 1.0, 0.25, 190, 0.3, 0.8, 'luxury'],
    MRDA: [88, 5.4, 0.06, 0.35, 0.5, 0.17, 560, 0.3, 0.2, 'Healthcare']
  };
  const CO = (D.companies = {}); const TKS = [];
  D.corps.forEach((c, i) => {
    const f = FUND[c.tk]; if (!f) return;
    CO[c.tk] = { tk: c.tk, name: c.name, sector: c.sector, blurb: c.blurb, i, p0: f[0], eps0: f[1], g0: f[2], payout: f[3], beta: f[4], vol: f[5], shares: f[6] * 1e6, rs: f[7], ds: f[8], dk: f[9], m0: f[0] / f[1] };
    TKS.push(c.tk);
  });
  M.tickers = TKS; M.HOURS = { open: OPEN, close: CLOSE };
  const REG = {
    normal: { drift: 0.00105, vol: 0.15 }, bull: { drift: 0.003, vol: 0.13 }, correction: { drift: -0.009, vol: 0.26 },
    crash: { drift: -0.034, vol: 0.5 }, rebound: { drift: 0.008, vol: 0.3 }
  };

  /* ---------- news templates ---------- */
  const EVT = {
    all: [
      [1, '{n} wins a major contract', 'The deal is expected to lift revenue through next year, the company said.', 0.02, 0.035],
      [1, 'Analysts turn bullish on {n}', 'Kessler Marlowe raised its rating, citing "underappreciated earnings power".', 0.0, 0.025],
      [1, '{n} announces share buyback', 'The board authorised repurchases worth roughly two percent of the float.', 0.005, 0.02],
      [1, '{n} raises full-year guidance', 'Management now sees earnings above the top of its prior range.', 0.03, 0.04],
      [-1, '{n} faces regulator probe', 'City regulators confirmed an inquiry into the company\'s practices. {n} says it is cooperating.', -0.015, -0.04],
      [-1, 'Analysts cut {n} to "sell"', 'Kessler Marlowe warned that expectations "have run ahead of reality".', 0.0, -0.025],
      [-1, '{n} finance chief resigns abruptly', 'No reason was given for the departure, effective immediately.', -0.005, -0.035],
      [-1, '{n} warns on margins', 'Rising costs will weigh on this quarter\'s profit, the company told investors.', -0.03, -0.04],
      [-1, 'Lawsuit targets {n}', 'A class action filed at Verity County Court seeks damages from the company.', -0.01, -0.025]
    ],
    Technology: [[1, '{n} unveils new flagship to long queues', 'Pre-orders sold out within the hour, retailers on Crown Exchange report.', 0.035, 0.05], [-1, 'Data breach hits {n} users', 'The company is resetting passwords after an intrusion exposed customer records.', -0.02, -0.05], [-1, '{n} delays product launch', 'Supply problems push its next release back a season.', -0.025, -0.04]],
    Automotive: [[-1, '{n} recalls vehicles over brake fault', 'Dealers will repair affected vehicles at no charge.', -0.03, -0.045], [1, '{n} order books hit record', 'Dealers across the bay report waiting lists.', 0.03, 0.04], [1, '{n} reveals new model at Verity Motor Show', 'Crowds three-deep at the stand all weekend.', 0.02, 0.03]],
    Banking: [[1, '{n} loan book grows faster than expected', 'Net interest income is tracking ahead of plan.', 0.02, 0.03], [-1, '{n} sets aside more for bad loans', 'Provisions rise as late payments tick up.', -0.03, -0.035]],
    'Real Estate': [[1, '{n} signs anchor tenant for new tower', 'The lease takes occupancy above ninety-five percent.', 0.02, 0.03], [-1, 'Vacancies climb at {n} properties', 'Several large tenants have handed back floors.', -0.025, -0.035]],
    Retail: [[1, '{n} same-store sales beat forecasts', 'Footfall was strong across all districts.', 0.02, 0.03], [-1, '{n} to close underperforming stores', 'The chain blamed rents and thinner baskets.', -0.02, -0.03]],
    Energy: [[1, '{n} wins rate increase', 'The utilities board approved higher tariffs from next season.', 0.02, 0.025], [-1, 'Outage leaves thousands dark; {n} blamed', 'The company faces fines after a substation failure.', -0.015, -0.03]],
    Entertainment: [[1, '{n} has a runaway hit', 'Sell-out crowds all week; merchandise is flying.', 0.04, 0.06], [-1, '{n} flop stings', 'Its big release opened to empty seats and unkind reviews.', -0.035, -0.055]],
    Hospitality: [[1, '{n} bookings surge', 'Occupancy and table turns are the best in years.', 0.025, 0.035], [-1, 'Health inspectors cite {n} location', 'One site was closed for a deep clean; the company apologised.', -0.015, -0.035], [1, '{n} opens to queues round the block', 'Its newest location is the talk of the district.', 0.02, 0.03]],
    Manufacturing: [[-1, 'Strike halts {n} lines', 'Union and management are far apart on pay.', -0.03, -0.04], [1, '{n} plant runs at full capacity', 'A third shift has been added to meet orders.', 0.025, 0.03]],
    'Luxury Goods': [[1, '{n} collection sells out in hours', 'Resale prices doubled by lunchtime.', 0.03, 0.045], [-1, 'Counterfeits flood market, {n} warns', 'The house says fakes are hurting sales in key cities.', -0.02, -0.03]],
    Healthcare: [[1, '{n} wins hospital expansion approval', 'A new wing at Verity General breaks ground next season.', 0.015, 0.025], [-1, '{n} hit by malpractice ruling', 'The award is among the largest in county history.', -0.02, -0.035]]
  };

  /* ---------- helpers ---------- */
  const co = (tk) => S().co[tk];
  const minOfDay = () => HC.time.min % 1440;
  M.isOpen = function () { const m = minOfDay(); return HC.time.dow < 5 && m >= OPEN && m < CLOSE; };
  const baseRate = () => (HC.econ && HC.state.econ ? HC.econ.rate : 0.04);
  const demand = (k) => (HC.econ && HC.state.econ ? HC.econ.demand(k) : 1);
  function mult(c, s, sentMk) {
    return clamp(1 + 5 * (s.g - c.g0), 0.5, 2.2) * clamp(1 - c.rs * (baseRate() - 0.04) * 9, 0.6, 1.5) * (1 + 0.3 * sentMk) * (1 + 0.15 * s.sent) * (1 + c.ds * (demand(c.dk) - 1) * 0.5);
  }
  /* what the market believes it is worth (uses reported earnings) */
  function fair(c, s, day) { const since = clamp(day - (s.lastQ ? s.lastQ.day : day - 14), 0, 40); return Math.max(0.05, s.eps * (1 + (s.g * since) / 112)) * c.m0 * mult(c, s, S().mk.sent); }
  /* what it is really worth (uses the hidden run-rate) — analysts glimpse this, noisily */
  function fairTrue(c, s) { return Math.max(0.05, s.run) * c.m0 * mult(c, s, S().mk.sent); }
  const halfSpread = (c, p) => Math.max(0.005, p * (0.0005 + c.vol * 0.0022));
  const commission = (notional) => r2(Math.max(1.95, notional * 0.001));
  M.commission = commission;

  /* one step of the price process. f = fraction of a trading day (1/N for a tick, 1 for a pre-sim day) */
  function step(f, day, gap) {
    const st = S(), mk = st.mk, rg = REG[mk.regime], sq = Math.sqrt(f);
    const sm = rg.vol / Math.sqrt(TD);
    const mRel = mk.pend * (gap ? 0.6 : 0.25); mk.pend -= mRel;
    const m = (gap ? 0 : rg.drift * f) + sm * sq * gauss() * (gap || 1) + mRel;
    const secR = {};
    for (const tk of TKS) {
      const c = CO[tk], s = st.co[tk];
      if (secR[c.sector] === undefined) { const sp = st.sec[c.sector] || 0, rel = sp * (gap ? 0.6 : 0.25); if (sp) st.sec[c.sector] = Math.abs(sp - rel) < 1e-5 ? 0 : sp - rel; secR[c.sector] = 0.006 * sq * gauss() * (gap || 1) + rel; }
      const idioA = Math.sqrt(Math.max(0.0036, c.vol * c.vol - c.beta * c.beta * 0.0225)) / Math.sqrt(TD);
      const rel = s.pend * (gap ? 0.7 : 0.25); s.pend = Math.abs(s.pend - rel) < 1e-5 ? 0 : s.pend - rel;
      const fv = fair(c, s, day);
      let r = c.beta * m + secR[c.sector] + idioA * sq * gauss() * (gap || 1) + 0.02 * f * Math.log(fv / s.p) + rel;
      r = clamp(r, -0.35, 0.35);
      s.p = Math.max(0.2, s.p * Math.exp(r));
      if (!gap) { if (s.p > s.hi) s.hi = s.p; if (s.p < s.lo) s.lo = s.p; s.vol += Math.round(c.shares * (0.004 * f) * (1 + 30 * Math.abs(r)) * (0.5 + HC.rng.f())); }
    }
  }
  function indexNow() { const st = S(); let t = 0; for (const tk of TKS) t += st.co[tk].p * CO[tk].shares; return t / st.idx.div; }
  function dailyFundamentals(day) {
    const st = S(), infl = HC.state.econ ? HC.state.econ.infl : 0.025;
    for (const tk of TKS) { const c = CO[tk], s = st.co[tk]; s.run = Math.max(0.02, s.run * (1 + (s.g + 0.005 + infl - 0.025 + c.ds * (demand(c.dk) - 1) * 0.8) / TD + gauss() * 0.004)); s.sent = clamp(s.sent * 0.94 + gauss() * 0.03, -1, 1); }
    /* market mood + regime */
    const mk = st.mk, e = HC.state.econ, ph = e ? e.phase : 'expansion', conf = e ? e.conf : 0.62;
    const bias = { normal: 0, bull: 0.3, correction: -0.3, crash: -0.7, rebound: -0.1 }[mk.regime];
    mk.sent = clamp(mk.sent + ((conf - 0.6) * 1.5 + bias - mk.sent) * 0.08 + gauss() * 0.02, -1, 1);
    if (mk.regime !== 'normal') { if (--mk.rd <= 0) setRegime(mk.regime === 'crash' ? 'rebound' : 'normal', day); }
    else {
      const u = HC.rng.f();
      const pc = { expansion: 0.0004, peak: 0.002, recession: 0.002, recovery: 0.0004 }[ph], pk = { expansion: 0.01, peak: 0.035, recession: 0.04, recovery: 0.012 }[ph], pb = ph === 'expansion' || ph === 'recovery' ? 0.02 : 0.005;
      if (u < pc) setRegime('crash', day); else if (u < pc + pk) setRegime('correction', day); else if (u < pc + pk + pb) setRegime('bull', day);
    }
  }
  function setRegime(r, day, quiet) {
    const mk = S().mk; if (mk.regime === r) return; mk.regime = r;
    mk.rd = { normal: 0, bull: 10 + Math.floor(HC.rng.f() * 21), correction: 5 + Math.floor(HC.rng.f() * 8), crash: 3 + Math.floor(HC.rng.f() * 4), rebound: 6 + Math.floor(HC.rng.f() * 7) }[r];
    if (quiet || day < 0) return;
    const T = {
      bull: ['Bulls take charge on the Verity exchange', 'Buyers are back in force. Traders on the Crown Exchange floor describe "money looking for a home".'],
      correction: ['VSE slides as sellers pile in', 'The index is in retreat and brokers report margin calls. Corrections usually run a week or two.'],
      crash: ['PANIC ON THE EXCHANGE: VSE in freefall', 'Circuit breakers tripped twice before lunch. Nobody on the floor remembers a day like it. Blue chips and speculative names alike are being dumped.'],
      rebound: ['Bargain hunters emerge after the rout', 'After days of heavy selling, buyers are picking through the wreckage.'],
      normal: null
    }[r];
    if (T) { HC.news.post({ cat: 'markets', head: T[0], body: T[1], tk: 'VSE', imp: r === 'crash' ? 3 : 1 }); if (r === 'crash') HC.notify({ app: 'broker', title: T[0], body: 'Check your portfolio.', kind: 'bad' }); }
    HC.bus.emit('marketRegime', r);
  }
  const nextWeekday = (d) => { while (((d % 7) + 7) % 7 >= 5) d++; return d; };
  function report(tk, day, quiet) {
    const c = CO[tk], s = co(tk);
    const est = s.eps * (1 + s.g / 4), rep = Math.max(0.01, s.run * (1 + gauss() * 0.02)), sur = clamp(rep / est - 1, -0.6, 0.6);
    const move = clamp(sur * 2 + gauss() * 0.015, -0.22, 0.22);
    s.pend += move; s.eps = rep; s.g = clamp(s.g + (c.g0 - s.g) * 0.12 + sur * 0.4, -0.12, 0.5); s.sent = clamp(s.sent + sur * 3, -1, 1);
    s.lastQ = { eps: r4(rep / 4), est: r4(est / 4), sur: r4(sur), day }; s.nextEarn = nextWeekday(day + 28);
    if (quiet) return;
    const beat = sur > 0.015, miss = sur < -0.015;
    HC.news.post({ cat: 'markets', tk, head: c.name + (beat ? ' beats' : miss ? ' misses' : ' meets') + ' estimates' + (Math.abs(sur) > 0.08 ? (beat ? ' handily' : ' badly') : ''), body: 'Quarterly EPS $' + (rep / 4).toFixed(2) + ' against $' + (est / 4).toFixed(2) + ' expected (' + HC.pct(sur) + '). ' + (beat ? 'Management struck a confident tone on the call.' : miss ? 'Management blamed "a difficult quarter" and promised action.' : 'No surprises; guidance unchanged.') });
    const pos = S().pos[tk]; if (pos && pos.q > 0) HC.notify({ app: 'broker', title: tk + ' earnings ' + (beat ? 'beat' : miss ? 'miss' : 'in line'), body: 'EPS $' + (rep / 4).toFixed(2) + ' vs $' + (est / 4).toFixed(2) + ' expected.', kind: beat ? 'good' : miss ? 'bad' : 'info' });
    HC.bus.emit('earnings', { tk, eps: rep / 4, est: est / 4, surprise: sur });
  }
  function payDividend(tk, day) {
    const c = CO[tk], s = co(tk), st = S(); s.nextDiv = nextWeekday(day + 28);
    const dps = r4((Math.max(0, s.eps) * c.payout) / 4); if (dps <= 0) return;
    s.p = Math.max(0.2, s.p - dps); s.lastDiv = dps;
    const pos = st.pos[tk];
    if (pos && pos.q > 0 && st.acct) {
      const amt = r2(dps * pos.q); st.acct.cash = r2(st.acct.cash + amt); st.divs = r2((st.divs || 0) + amt); pos.div = r2((pos.div || 0) + amt);
      if (HC.bank && HC.bank.record) HC.bank.record({ amt, desc: 'Dividend ' + tk + ' × ' + pos.q + ' @ $' + dps.toFixed(2), cat: 'dividends', src: 'broker', bal: st.acct.cash });
      HC.notify({ app: 'broker', title: 'Dividend received', body: c.name + ' paid ' + $(amt, 'cents') + ' into your Tradewise cash.', kind: 'money' });
    }
  }
  function companyEvent(day) {
    const tk = TKS[Math.floor(HC.rng.f() * TKS.length)], c = CO[tk], s = co(tk);
    const pool = EVT.all.concat(EVT[c.sector] || []);
    /* companies quietly outrunning (or lagging) their last report attract matching headlines a little more often */
    const lean = clamp((s.run / s.eps - 1 - s.g / 8) * 3, -0.25, 0.25);
    const want = HC.rng.f() < 0.5 + lean ? 1 : -1;
    const cand = pool.filter((e) => e[0] === want), e = cand[Math.floor(HC.rng.f() * cand.length)];
    const k = 0.3 + HC.rng.f() * 1.1, rev = HC.rng.f() < 0.15 ? -0.5 : 1;
    s.run *= 1 + e[3] * k; s.sent = clamp(s.sent + e[0] * 0.3 * k, -1, 1); s.pend += e[4] * k * rev;
    HC.news.post({ cat: 'markets', tk, head: e[1].replace(/\{n\}/g, c.name), body: e[2].replace(/\{n\}/g, c.name) });
    const pos = S().pos[tk]; if (pos && pos.q > 0) HC.notify({ app: 'broker', title: tk + ': ' + e[1].replace(/\{n\}/g, c.name), body: 'You hold ' + pos.q + ' shares.', kind: e[0] > 0 ? 'good' : 'bad' });
  }
  function analysts(quiet) {
    for (const tk of TKS) {
      const c = CO[tk], s = co(tk), tgt = fairTrue(c, s) * (1 + gauss() * 0.09), up = tgt / s.p;
      const rating = up > 1.14 ? 'Buy' : up < 0.9 ? 'Sell' : 'Hold', old = s.rating;
      s.tgt = r2(tgt); s.rating = rating;
      if (!quiet && old && old !== rating && HC.rng.f() < 0.35) HC.news.post({ cat: 'markets', tk, head: 'Kessler Marlowe moves ' + c.name + ' to "' + rating.toLowerCase() + '"', body: 'The broker\'s new price target is $' + tgt.toFixed(0) + ' against a last trade of $' + s.p.toFixed(2) + '.' });
    }
  }

  /* ---------- session lifecycle ---------- */
  function openSession(day) {
    const st = S();
    dailyFundamentals(day);
    for (const tk of TKS) { const s = st.co[tk]; if (day >= s.nextEarn) report(tk, day); }
    if (day % 7 === 0 || !st.co[TKS[0]].rating) analysts();
    const wkend = day % 7 === 0 ? 1.5 : 1;
    step(1 / N, day, 0.38 * Math.sqrt(N) * wkend);
    for (const tk of TKS) { const s = st.co[tk]; if (day >= s.nextDiv) payDividend(tk, day); s.o = s.hi = s.lo = s.p; s.vol = 0; s.intr = [r2(s.p)]; }
    st.idx.p = indexNow(); st.idx.o = st.idx.hi = st.idx.lo = st.idx.p; st.idx.intr = [r2(st.idx.p)];
    st.sessionDay = day; st.tickN = 0;
    processOrders(true);
    HC.bus.emit('marketOpen');
  }
  function tick(day) {
    const st = S(); if (st.sessionDay !== day) openSession(day);
    step(1 / N, day, 0);
    if (HC.rng.f() < 0.55 / N) companyEvent(day);
    st.tickN++;
    for (const tk of TKS) { const s = st.co[tk]; s.intr.push(r2(s.p)); if (st.tickN % 6 === 0) { s.wk.push(r2(s.p)); if (s.wk.length > 70) s.wk.shift(); } }
    const ix = st.idx; ix.p = indexNow(); if (ix.p > ix.hi) ix.hi = ix.p; if (ix.p < ix.lo) ix.lo = ix.p; ix.intr.push(r2(ix.p)); if (st.tickN % 6 === 0) { ix.wk.push(r2(ix.p)); if (ix.wk.length > 70) ix.wk.shift(); }
    processOrders(false);
  }
  function closeSession(day) {
    const st = S(); if (st.sessionDay !== day) return;
    for (const tk of TKS) { const s = st.co[tk]; s.prev = s.p; s.hist.push(r2(s.p)); if (s.hist.length > HCAP) s.hist.shift(); }
    const ix = st.idx, chg = ix.p / ix.prev - 1; ix.prev = ix.p; ix.hist.push(r2(ix.p)); if (ix.hist.length > HCAP) ix.hist.shift();
    st.closedDay = day;
    if (Math.abs(chg) > 0.03) {
      const mv = M.movers(1), lead = chg > 0 ? mv.up[0] : mv.down[0];
      HC.news.post({ cat: 'markets', tk: 'VSE', head: 'VSE ' + (chg > 0 ? 'jumps ' : 'drops ') + (Math.abs(chg) * 100).toFixed(1) + '% at the close', body: 'The composite finished at ' + ix.p.toFixed(0) + '. ' + (lead ? CO[lead.tk].name + ' led the ' + (chg > 0 ? 'gainers' : 'losers') + ', ' + HC.pct(lead.chgPct) + '.' : '') });
    }
    HC.bus.emit('marketClose');
  }
  HC.bus.on('minute', (m) => {
    if (!HC.state || !HC.state.market) return;
    const mod = m % 1440, day = Math.floor(m / 1440); if (day % 7 >= 5 || mod < OPEN || mod > CLOSE) return;
    if (mod === OPEN) openSession(day);
    else if ((mod - OPEN) % 5 === 0) { tick(day); if (mod === CLOSE) closeSession(day); }
  });
  HC.bus.on('econPhase', (ph) => { if (!HC.state || !HC.state.market) return; const mk = S().mk; if (ph === 'recession' && mk.regime !== 'crash') { if (HC.rng.f() < 0.25) setRegime('crash', HC.time.day); else setRegime('correction', HC.time.day); } else if (ph === 'recovery' && mk.regime === 'normal' && HC.rng.f() < 0.5) setRegime('bull', HC.time.day); });
  HC.bus.on('econRate', (r, prev) => { if (HC.state && HC.state.market) S().mk.pend += clamp((prev - r) * 4, -0.03, 0.03); });

  /* ---------- quotes ---------- */
  M.price = function (tk) { if (tk === 'VSE') return r2(S().idx.p); const s = co(tk); return s ? r2(s.p) : 0; };
  M.quote = function (tk) {
    const st = S();
    if (tk === 'VSE') { const x = st.idx; return { tk: 'VSE', name: 'VSE Composite', last: r2(x.p), prev: r2(x.prev), chg: r2(x.p - x.prev), chgPct: x.p / x.prev - 1, open: r2(x.o), high: r2(x.hi), low: r2(x.lo) }; }
    const s = st.co[tk], c = CO[tk]; if (!s) return null;
    const hs = halfSpread(c, s.p), hh = s.hist.slice(-TD);
    return {
      tk, name: c.name, last: r2(s.p), bid: r2(Math.max(0.01, s.p - hs)), ask: r2(s.p + hs), prev: r2(s.prev), chg: r2(s.p - s.prev), chgPct: s.p / s.prev - 1,
      open: r2(s.o), high: r2(s.hi), low: r2(s.lo), vol: s.vol, pe: s.eps > 0.01 ? s.p / s.eps : null, yield: (Math.max(0, s.eps) * c.payout) / s.p, mcap: s.p * c.shares, eps: s.eps,
      w52h: r2(Math.max(s.hi, Math.max.apply(null, hh))), w52l: r2(Math.min(s.lo, Math.min.apply(null, hh)))
    };
  };
  M.history = function (tk, n) { const a = tk === 'VSE' ? S().idx.hist : (co(tk) || {}).hist || []; return n ? a.slice(-n) : a.slice(); };
  M.intraday = function (tk) { const a = tk === 'VSE' ? S().idx.intr : (co(tk) || {}).intr || []; return a.slice(); };
  M.week = function (tk) { const a = tk === 'VSE' ? S().idx.wk : (co(tk) || {}).wk || []; return a.slice(); };
  M.company = function (tk) {
    const c = CO[tk], s = co(tk); if (!c || !s) return null; const day = HC.time.day;
    return Object.assign({}, c, { price: r2(s.p), eps: s.eps, growth: s.g, pe: s.eps > 0.01 ? s.p / s.eps : null, mcap: s.p * c.shares, divPerShare: r4((Math.max(0, s.eps) * c.payout) / 4), yield: (Math.max(0, s.eps) * c.payout) / s.p, nextEarn: s.nextEarn, nextDiv: c.payout > 0 ? s.nextDiv : null, earnIn: s.nextEarn - day, lastQ: s.lastQ || null, rating: s.rating || 'Hold', target: s.tgt || r2(s.p), revenue: s.eps * c.shares * (4 + c.i % 5) });
  };
  M.companies = () => TKS.map(M.company);
  M.sectors = function () {
    const m = {}; for (const tk of TKS) { const c = CO[tk], s = co(tk), w = s.prev * c.shares; const o = m[c.sector] || (m[c.sector] = { sector: c.sector, w: 0, x: 0, n: 0 }); o.w += w; o.x += w * (s.p / s.prev - 1); o.n++; }
    return Object.keys(m).map((k) => ({ sector: k, chgPct: m[k].x / m[k].w, n: m[k].n })).sort((a, b) => b.chgPct - a.chgPct);
  };
  M.movers = function (n) { const a = TKS.map((tk) => { const s = co(tk); return { tk, last: r2(s.p), chgPct: s.p / s.prev - 1 }; }).sort((x, y) => y.chgPct - x.chgPct); n = n || 3; return { up: a.slice(0, n), down: a.slice(-n).reverse() }; };
  M.calendar = function (n) {
    const out = []; for (const tk of TKS) { const s = co(tk), c = CO[tk]; out.push({ tk, type: 'earnings', day: s.nextEarn }); if (c.payout > 0) out.push({ tk, type: 'dividend', day: s.nextDiv, amt: r4((Math.max(0, s.eps) * c.payout) / 4) }); }
    out.sort((a, b) => a.day - b.day); return n ? out.slice(0, n) : out;
  };
  M.newsFor = function (tk, n) { const out = []; for (const x of HC.state.news) { if (x.tk === tk) { out.push(x); if (out.length >= (n || 5)) break; } } return out; };
  M.regime = () => S().mk.regime;
  /* pct is a fraction (0.05 = +5%); values beyond +-1 are read as percent */
  M.nudge = function (tk, pct, reason) {
    if (!HC.state || !HC.state.market || !isFinite(pct)) return;
    if (Math.abs(pct) > 1) pct /= 100; pct = clamp(pct, -0.4, 0.4); const st = S();
    if (tk === 'VSE' || tk === '*') st.mk.pend += pct;
    else if (CO[tk]) { const s = st.co[tk]; s.pend += pct; s.sent = clamp(s.sent + pct * 4, -1, 1); s.run *= 1 + pct * 0.3; if (reason) s.why = { t: HC.time.min, pct, reason }; }
    else { let hitAny = false; for (const k of TKS) if (CO[k].sector === tk || CO[k].dk === tk) hitAny = true; if (hitAny) { const sec = D.corps.find((c) => c.sector === tk); if (sec) st.sec[tk] = (st.sec[tk] || 0) + pct; else for (const k of TKS) if (CO[k].dk === tk) st.co[k].pend += pct; } }
  };

  /* ---------- brokerage ---------- */
  M.account = () => S().acct;
  M.openAccount = function () { const st = S(); if (st.acct) return st.acct; st.acct = { opened: HC.time.day, cash: 0, no: 'TW-' + (100000 + Math.floor(HC.rng.f() * 900000)) }; if (!st.watch.length) st.watch = ['PNGO', 'BUNB', 'FVNB', 'KSTL']; HC.stat('brokerOpened'); return st.acct; };
  function reserved() { let n = 0; for (const o of S().orders) if (o.side === 'buy') n += o.qty * (o.type === 'limit' ? o.limit : co(o.tk).p * 1.05) * 1.001 + 1.95; return n; }
  function reservedQty(tk) { let n = 0; for (const o of S().orders) if (o.side === 'sell' && o.tk === tk) n += o.qty; return n; }
  M.buyingPower = function () { const a = S().acct; return a ? Math.max(0, r2(a.cash - reserved())) : 0; };
  M.deposit = function (amt, src) {
    const st = S(); amt = r2(amt); if (!st.acct) return { ok: false, reason: 'Open a Tradewise account first' };
    if (!(amt > 0)) return { ok: false, reason: 'Enter an amount' };
    if (HC.bank && HC.bank.debit) { if (!HC.bank.debit(src || 'cash', amt, 'Transfer → Tradewise', 'transfer')) return { ok: false, reason: 'Insufficient funds' }; }
    else { const p = HC.state.player; if ((p.cash || 0) < amt) return { ok: false, reason: 'Insufficient funds' }; p.cash = r2(p.cash - amt); }
    st.acct.cash = r2(st.acct.cash + amt); return { ok: true };
  };
  M.withdraw = function (amt, dst) {
    const st = S(); amt = r2(amt); if (!st.acct) return { ok: false, reason: 'No account' };
    if (!(amt > 0)) return { ok: false, reason: 'Enter an amount' };
    if (amt > M.buyingPower() + 1e-9) return { ok: false, reason: 'Only ' + $(M.buyingPower(), 'cents') + ' is free to withdraw' };
    st.acct.cash = r2(st.acct.cash - amt);
    if (HC.bank && HC.bank.credit) HC.bank.credit(dst || 'cash', amt, 'Transfer ← Tradewise', 'transfer'); else HC.state.player.cash = r2((HC.state.player.cash || 0) + amt);
    return { ok: true };
  };
  function slippage(c, s, notional) { return Math.min(0.08, (notional / (s.p * c.shares * 0.004)) * 0.1); }
  /* cost preview for an order ticket */
  M.estimate = function (o) {
    const c = CO[o.tk], s = co(o.tk); if (!c) return null; const qty = Math.floor(o.qty || 0), hs = halfSpread(c, s.p);
    let px = o.side === 'buy' ? s.p + hs : s.p - hs; if (o.type === 'limit' && o.limit > 0) px = o.limit;
    const slip = o.type === 'limit' ? 0 : slippage(c, s, qty * px); px = o.side === 'buy' ? px * (1 + slip) : px * (1 - slip);
    const notional = qty * px, fee = qty > 0 ? commission(notional) : 0;
    return { px: r2(px), notional: r2(notional), fee, total: r2(o.side === 'buy' ? notional + fee : notional - fee), slip };
  };
  function fill(o, px, quiet) {
    const st = S(), c = CO[o.tk], s = st.co[o.tk];
    const slip = slippage(c, s, o.qty * px); px = o.side === 'buy' ? px * (1 + slip) : px * (1 - slip); px = Math.max(0.01, r4(px));
    const notional = r2(o.qty * px), fee = commission(notional); let pnl = null;
    if (o.side === 'buy') {
      if (st.acct.cash + 1e-9 < notional + fee) return { ok: false, reason: 'Not enough Tradewise cash (needs ' + $(notional + fee, 'cents') + ')' };
      st.acct.cash = r2(st.acct.cash - notional - fee);
      const p = st.pos[o.tk] || (st.pos[o.tk] = { q: 0, cost: 0, div: 0 });
      p.cost = (p.cost * p.q + notional + fee) / (p.q + o.qty); p.q += o.qty;
      s.pend += slip * 0.5;
    } else {
      const p = st.pos[o.tk]; if (!p || p.q < o.qty) return { ok: false, reason: 'You do not hold that many shares' };
      pnl = r2(notional - fee - p.cost * o.qty); st.acct.cash = r2(st.acct.cash + notional - fee); p.q -= o.qty; st.realized = r2((st.realized || 0) + pnl);
      if (p.q <= 0) delete st.pos[o.tk];
      s.pend -= slip * 0.5;
      if (HC.bank && HC.bank.record && Math.abs(pnl) >= 0.01) HC.bank.record({ amt: pnl, desc: (pnl >= 0 ? 'Realised gain ' : 'Realised loss ') + o.tk + ' × ' + o.qty, cat: 'invest', src: 'broker', bal: st.acct.cash });
    }
    const tr = { t: HC.time.min, tk: o.tk, side: o.side, q: o.qty, px: r2(px), fee, pnl, type: o.type };
    st.trades.unshift(tr); if (st.trades.length > 200) st.trades.length = 200;
    if (!quiet) HC.notify({ app: 'broker', title: 'Order filled', body: (o.side === 'buy' ? 'Bought ' : 'Sold ') + o.qty + ' ' + o.tk + ' @ $' + px.toFixed(2) + (pnl != null ? ' · P&L ' + (pnl >= 0 ? '+' : '') + $(pnl, 'cents') : ''), kind: pnl != null ? (pnl >= 0 ? 'good' : 'bad') : 'money' });
    HC.stat('trades'); HC.bus.emit('fill', tr);
    return { ok: true, px: r2(px), fee, pnl };
  }
  M.order = function (o) {
    const st = S(), c = CO[o.tk]; if (!st.acct) return { ok: false, reason: 'Open a Tradewise account first' };
    if (!c) return { ok: false, reason: 'Unknown ticker' };
    const qty = Math.floor(+o.qty); if (!(qty >= 1)) return { ok: false, reason: 'Enter a whole number of shares' };
    const side = o.side === 'sell' ? 'sell' : 'buy', type = o.type === 'limit' ? 'limit' : 'market', s = st.co[o.tk], hs = halfSpread(c, s.p);
    let limit = null; if (type === 'limit') { limit = r2(+o.limit); if (!(limit > 0)) return { ok: false, reason: 'Enter a limit price' }; }
    if (side === 'sell') { const p = st.pos[o.tk], free = (p ? p.q : 0) - reservedQty(o.tk); if (qty > free) return { ok: false, reason: free > 0 ? 'Only ' + free + ' shares free to sell' : 'You hold no ' + o.tk }; }
    const ord = { id: 'o' + st.nextId++, tk: o.tk, side, qty, type, limit, t: HC.time.min };
    const open = M.isOpen();
    if (open && type === 'market') { const r = fill(ord, side === 'buy' ? s.p + hs : s.p - hs, true); return r.ok ? { ok: true, id: ord.id, filled: true, px: r.px, fee: r.fee, pnl: r.pnl } : r; }
    if (open && type === 'limit') {
      const ask = s.p + hs, bid = s.p - hs;
      if (side === 'buy' && ask <= limit) { const r = fill(ord, ask, true); return r.ok ? { ok: true, id: ord.id, filled: true, px: r.px, fee: r.fee } : r; }
      if (side === 'sell' && bid >= limit) { const r = fill(ord, bid, true); return r.ok ? { ok: true, id: ord.id, filled: true, px: r.px, fee: r.fee, pnl: r.pnl } : r; }
    }
    if (side === 'buy') { const need = qty * (type === 'limit' ? limit : s.p * 1.05) * 1.001 + 1.95; if (need > M.buyingPower() + 1e-9) return { ok: false, reason: 'Not enough buying power (' + $(need, 'cents') + ' reserved for this order)' }; }
    st.orders.push(ord);
    return { ok: true, id: ord.id, filled: false, queued: !open };
  };
  M.cancel = function (id) { const a = S().orders, i = a.findIndex((o) => o.id === id); if (i < 0) return false; a.splice(i, 1); return true; };
  function processOrders(atOpen) {
    const st = S(); if (!st.orders.length) return;
    for (const o of st.orders.slice()) {
      const c = CO[o.tk], s = st.co[o.tk], hs = halfSpread(c, s.p), ask = s.p + hs, bid = s.p - hs; let px = null;
      if (o.type === 'market') px = o.side === 'buy' ? ask : bid;
      else if (o.side === 'buy' && ask <= o.limit) px = atOpen ? ask : Math.min(o.limit, ask);
      else if (o.side === 'sell' && bid >= o.limit) px = atOpen ? bid : Math.max(o.limit, bid);
      if (px == null) continue;
      const i = st.orders.indexOf(o); if (i >= 0) st.orders.splice(i, 1);
      const r = fill(o, px, false);
      if (!r.ok) HC.notify({ app: 'broker', title: 'Order rejected', body: (o.side === 'buy' ? 'Buy ' : 'Sell ') + o.qty + ' ' + o.tk + ': ' + r.reason, kind: 'bad' });
    }
  }
  M.orders = () => S().orders.slice();
  M.trades = (n) => (n ? S().trades.slice(0, n) : S().trades.slice());
  M.positions = function () {
    const st = S(), out = [];
    for (const tk in st.pos) { const p = st.pos[tk], s = st.co[tk], val = p.q * s.p; out.push({ tk, name: CO[tk].name, q: p.q, cost: p.cost, last: r2(s.p), value: r2(val), pnl: r2(val - p.cost * p.q), pnlPct: s.p / p.cost - 1, day: r2(p.q * (s.p - s.prev)), div: p.div || 0 }); }
    out.sort((a, b) => b.value - a.value); return out;
  };
  M.equity = function () { const st = S(); let v = 0, c = 0; for (const tk in st.pos) { v += st.pos[tk].q * st.co[tk].p; c += st.pos[tk].q * st.pos[tk].cost; } const cash = st.acct ? st.acct.cash : 0; return { cash, positions: r2(v), cost: r2(c), unrealized: r2(v - c), realized: st.realized || 0, dividends: st.divs || 0, total: r2(v + cash) }; };
  M.value = function () { return M.equity().total; };
  M.watch = function (tk, on) { const w = S().watch, i = w.indexOf(tk); if (on === undefined) on = i < 0; if (on && i < 0 && CO[tk]) w.push(tk); if (!on && i >= 0) w.splice(i, 1); return on; };
  M.watchlist = () => S().watch.slice();

  /* in-person desk at a brokerage / investment firm: open an account, move cash in and out */
  M.deskUI = function () {
    const body = h('div.col'); const ctl = HC.ui.modal({ title: 'Tradewise Securities', sub: 'Member VSE. Capital at risk.', body, buttons: [{ label: 'Leave', cls: 'ghost' }] });
    const draw = () => {
      body.textContent = ''; const a = S().acct;
      if (!a) { body.appendChild(h('div.sm', 'An account is free and takes a signature. Trade the 24 companies of the Verity Stock Exchange from your phone; commission is 0.1% (minimum $1.95) a trade.')); body.appendChild(h('button.btn.pri', { onclick: () => { M.openAccount(); HC.ui.toast('Tradewise account opened', 'good'); draw(); } }, 'Open an account')); return; }
      const e = M.equity();
      body.appendChild(h('div.card', [h('div.kv', [h('span', 'Account'), h('span', a.no)]), h('div.kv', [h('span', 'Cash'), h('span', $(e.cash, 'cents'))]), h('div.kv', [h('span', 'Holdings'), h('span', $(e.positions, 'cents'))]), h('div.kv', [h('span', 'Free to withdraw'), h('span', $(M.buyingPower(), 'cents'))])]));
      const srcs = HC.bank && HC.bank.options ? HC.bank.options(0).filter((x) => x.kind !== 'credit') : [{ id: 'cash', label: 'Cash', sub: '', avail: HC.state.player.cash }];
      body.appendChild(h('div.cap', 'Pay in')); if (!srcs.some((x) => x.avail > 0)) body.appendChild(h('div.sm.mut', 'You have no cash or bank balance to pay in right now.'));
      body.appendChild(h('div.col', { style: { gap: '6px' } }, srcs.filter((x) => x.avail > 0).map((x) => h('div.card.click.row.sb', { onclick: () => HC.ui.amount('Pay in from ' + x.label, { max: x.avail }, (n) => { const r = M.deposit(n, x.id); HC.ui.toast(r.ok ? 'Paid in ' + $(n, 'cents') : r.reason, r.ok ? 'money' : 'bad'); draw(); }) }, [h('div', [h('div', { style: { fontWeight: 600 } }, x.label), h('div.xs.mut', x.sub)]), h('span.num', $(x.avail, 'cents'))]))));
      body.appendChild(h('div.cap', 'Pay out'));
      body.appendChild(h('div.row.wrap', srcs.map((x) => h('button.btn.sm', { disabled: !(M.buyingPower() > 0), onclick: () => HC.ui.amount('Pay out to ' + x.label, { max: M.buyingPower() }, (n) => { const r = M.withdraw(n, x.id); HC.ui.toast(r.ok ? 'Paid out ' + $(n, 'cents') : r.reason, r.ok ? 'money' : 'bad'); draw(); }) }, 'To ' + x.label))));
    };
    draw(); return ctl;
  };

  /* ---------- lifecycle ---------- */
  HC.reg({
    id: 'market',
    newGame(st) {
      const m = (st.market = { co: {}, idx: { p: 0, prev: 0, o: 0, hi: 0, lo: 0, div: 1, hist: [], intr: [], wk: [] }, mk: { sent: 0.05, regime: 'normal', rd: 0, pend: 0 }, sec: {}, acct: null, pos: {}, orders: [], trades: [], realized: 0, divs: 0, watch: [], nextId: 1, sessionDay: -1, closedDay: -1, tickN: 0 });
      TKS.forEach((tk, i) => { const c = CO[tk]; m.co[tk] = { p: c.p0, prev: c.p0, o: c.p0, hi: c.p0, lo: c.p0, vol: 0, eps: c.eps0, run: c.eps0 * (1 + gauss() * 0.02), g: c.g0, sent: 0, pend: 0, hist: [], intr: [], wk: [], nextEarn: nextWeekday(-224 + 3 + Math.floor((i * 28) / TKS.length)), nextDiv: nextWeekday(-224 + 12 + Math.floor((i * 28) / TKS.length)), lastQ: null }; });
      let cap = 0; for (const tk of TKS) cap += CO[tk].p0 * CO[tk].shares; m.idx.div = cap / 4000;
      /* pre-simulate 224 calendar days of history (daily steps) so day one has a past */
      for (let d = -224; d < 0; d++) {
        if (((d % 7) + 7) % 7 >= 5) continue;
        dailyFundamentals(d);
        for (const tk of TKS) { const s = m.co[tk]; if (d >= s.nextEarn) report(tk, d, true); if (d >= s.nextDiv) { s.nextDiv = nextWeekday(d + 28); s.p = Math.max(0.2, s.p - (Math.max(0, s.eps) * CO[tk].payout) / 4); } }
        step(1, d, 0);
        for (const tk of TKS) { const s = m.co[tk]; s.hist.push(r2(s.p)); if (d >= -6) for (let k = 0; k < 13; k++) s.wk.push(r2(s.hist[s.hist.length - 1] * (1 + gauss() * 0.002))); }
        m.idx.hist.push(r2(indexNow())); if (d >= -6) for (let k = 0; k < 13; k++) m.idx.wk.push(m.idx.hist[m.idx.hist.length - 1]);
      }
      if (m.mk.regime === 'crash' || m.mk.regime === 'correction') { m.mk.regime = 'normal'; m.mk.rd = 0; }
      for (const tk of TKS) { const s = m.co[tk]; s.prev = s.o = s.hi = s.lo = s.p; s.intr = [r2(s.p)]; s.pend = 0; }
      m.idx.p = m.idx.prev = m.idx.o = m.idx.hi = m.idx.lo = indexNow(); m.idx.intr = [r2(m.idx.p)];
      analysts(true);
    },
    migrate(st) { if (!st.market) this.newGame(st); const m = st.market; m.sec = m.sec || {}; m.watch = m.watch || []; m.orders = m.orders || []; m.trades = m.trades || []; m.pos = m.pos || {}; }
  });
  if (HC.finance && HC.finance.recurring) HC.finance.recurring.push({ id: 'dividends', label: 'Dividends due', sub: 'Tradewise', income: true, amount() { const st = S(); if (!st) return 0; let best = null; for (const tk in st.pos) { const s = st.co[tk]; if (CO[tk].payout > 0 && (!best || s.nextDiv < best.d)) best = { d: s.nextDiv, a: (st.pos[tk].q * Math.max(0, s.eps) * CO[tk].payout) / 4 }; } this._d = best ? best.d : null; return best ? r2(best.a) : 0; }, nextDay() { return this._d; } });
})();
