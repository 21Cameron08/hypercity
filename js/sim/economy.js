/* HYPERCITY — macro economy. A small, legible business-cycle model that every other system reads.

   HC.econ (all read-only getters over state.econ):
     cpi           price level (1.0 at new game)           wages         wage level (1.0 at new game)
     inflation     annual rate (0.027 = 2.7%)              growth        annual real growth
     unemployment  0..1                                    confidence    consumer confidence 0..1
     rate          central-bank base rate (annual)         phase         'expansion'|'peak'|'recession'|'recovery'
     phaseLabel    human label                             prop          { districtId: property index } (1.0 at start)
     demand(sector)      demand multiplier ~0.55..1.6 for the D.corps sectors + 'luxury','food','nightlife','housing','discount'
     season(sector)      the seasonal part of demand alone (additive)
     shock(kind, mag)    'boom'|'bust'|'ratehike'|'ratecut'|'scandal'|'inflation'|'sector:<Sector>'|'district:<id>'
     history(key, n)     daily series: cpi, inflation, growth, unemployment, confidence, rate, wages, prop:<districtId>
     summary()           plain object for dashboards
   Bus: 'econPhase'(phase, prev), 'econRate'(rate, prev). A game year is 112 days; rates are annual. */
(function () {
  'use strict';
  const HC = window.HC, D = HC.data;
  const YEAR = 112, CAP = 448;
  const clamp = HC.clamp;
  const gauss = () => { let u = 0, v = 0; while (u === 0) u = HC.rng.f(); v = HC.rng.f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185307 * v); };

  const PHASES = {
    expansion: { label: 'Expansion', g: 0.034, u: 0.045, c: 0.68, i: 0.027, len: [44, 100], next: 'peak' },
    peak:      { label: 'Peak',      g: 0.016, u: 0.040, c: 0.70, i: 0.046, len: [8, 22],   next: 'recession' },
    recession: { label: 'Recession', g: -0.030, u: 0.092, c: 0.30, i: 0.012, len: [18, 42], next: 'recovery' },
    recovery:  { label: 'Recovery',  g: 0.024, u: 0.070, c: 0.50, i: 0.020, len: [16, 36],  next: 'expansion' }
  };
  /* cyclical sensitivity of each demand bucket */
  const SENS = {
    Technology: 0.8, Automotive: 1.2, Banking: 0.7, 'Real Estate': 1.0, Retail: 0.5, Energy: 0.3, Entertainment: 0.9,
    Hospitality: 0.8, Manufacturing: 1.0, 'Luxury Goods': 1.6, Healthcare: 0.1,
    luxury: 1.6, food: 0.2, nightlife: 1.0, housing: 0.7, discount: -0.6
  };
  /* additive seasonal bumps [spring, summer, autumn, winter] */
  const SEASONAL = {
    Retail: [0, -0.02, 0.02, 0.1], 'Luxury Goods': [0.02, 0, 0, 0.08], luxury: [0.02, 0, 0, 0.08], Hospitality: [0.03, 0.1, 0, -0.06],
    Entertainment: [0, 0.08, 0.02, -0.02], nightlife: [0.02, 0.1, 0.04, -0.06], Energy: [-0.03, 0.02, 0, 0.09], Automotive: [0.06, 0.02, -0.02, -0.05],
    'Real Estate': [0.05, 0.04, -0.02, -0.06], housing: [0.05, 0.04, -0.02, -0.06], food: [0, 0.03, 0, 0.02], Technology: [0, -0.02, 0.05, 0.06], discount: [0, 0, 0.02, 0.05]
  };
  const PROP_VOL = { hills: 1.8, downtown: 1.3, waterfront: 1.2, ent: 1.1, intl: 0.9, oldtown: 0.8, industrial: 0.9, suburb: 0.7, yards: 1.1 };

  const S = () => HC.state.econ;
  const E = (HC.econ = {
    PHASES, YEAR,
    get cpi() { return S().cpi; }, get wages() { return S().wages; }, get inflation() { return S().infl; }, get growth() { return S().growth; },
    get unemployment() { return S().unemp; }, get confidence() { return S().conf; }, get rate() { return S().rate; },
    get phase() { return S().phase; }, get phaseLabel() { return PHASES[S().phase].label; }, get prop() { return S().prop; },
    season(sector) { const s = SEASONAL[sector]; return s ? s[HC.time.season] : 0; },
    demand(sector) {
      const e = S();
      const cyc = (e.conf - 0.6) * 1.5 + (e.growth - 0.025) * 6 - (e.unemp - 0.05) * 2.2;
      const k = SENS[sector] == null ? 0.6 : SENS[sector];
      return clamp(1 + k * cyc * 0.38 + E.season(sector) + (e.sh[sector] || 0), 0.55, 1.6);
    },
    history(key, n) {
      const e = S(); let a;
      if (key.slice(0, 5) === 'prop:') a = e.hist['p_' + key.slice(5)]; else a = e.hist[{ inflation: 'infl', unemployment: 'unemp', confidence: 'conf' }[key] || key];
      a = a || []; return n ? a.slice(-n) : a.slice();
    },
    summary() {
      const e = S();
      return { phase: e.phase, label: PHASES[e.phase].label, cpi: e.cpi, inflation: e.infl, growth: e.growth, unemployment: e.unemp, confidence: e.conf, rate: e.rate, wages: e.wages, prop: Object.assign({}, e.prop) };
    },
    shock(kind, mag) {
      const e = S(); mag = mag == null ? 1 : mag;
      if (kind === 'boom') { e.conf = clamp(e.conf + 0.1 * mag, 0.05, 0.95); e.growth += 0.012 * mag; if (mag >= 1.5 && e.phase === 'recession') setPhase('recovery'); }
      else if (kind === 'bust') { e.conf = clamp(e.conf - 0.15 * mag, 0.05, 0.95); e.growth -= 0.02 * mag; if (mag >= 1 && (e.phase === 'expansion' || e.phase === 'peak')) setPhase('recession'); }
      else if (kind === 'ratehike') setRate(e.rate + 0.0025 * Math.max(1, Math.round(mag)), true);
      else if (kind === 'ratecut') setRate(e.rate - 0.0025 * Math.max(1, Math.round(mag)), true);
      else if (kind === 'scandal') e.conf = clamp(e.conf - 0.05 * mag, 0.05, 0.95);
      else if (kind === 'inflation') e.infl = clamp(e.infl + 0.01 * mag, -0.01, 0.12);
      else if (kind.slice(0, 7) === 'sector:') { const s = kind.slice(7); e.sh[s] = clamp((e.sh[s] || 0) + 0.1 * mag, -0.4, 0.4); }
      else if (kind.slice(0, 9) === 'district:') { const d = kind.slice(9); if (e.des[d] != null) e.des[d] = clamp(e.des[d] + 0.12 * mag, -0.5, 0.5); }
      e.growth = clamp(e.growth, -0.08, 0.08);
    }
  });

  function setPhase(ph, quiet) {
    const e = S(), prev = e.phase; if (ph === prev) return;
    e.phase = ph; e.pd = 0; const L = PHASES[ph].len; e.pl = L[0] + Math.floor(HC.rng.f() * (L[1] - L[0] + 1));
    if (quiet) return;
    const N = {
      peak: ['Economy running hot as prices climb', 'Hiring is strong and shop tills are full, but economists at Verity Polytechnic warn the city is "sprinting on a full stomach". Expect the central bank to lean on rates.'],
      recession: ['Port Verity slips into recession', 'Output has contracted and layoffs are spreading from Rustwater to the Crown Exchange. Luxury spending is the first casualty; discount chains are quietly hiring. Property bargains tend to follow.'],
      recovery: ['Green shoots: the downturn looks to be over', 'Order books are filling again and confidence is off its lows. Unemployment usually lags a recovery by a season.'],
      expansion: ['City economy back in full expansion', 'Payrolls, rents and restaurant bookings are all rising. Wages tend to follow within a few weeks.']
    }[ph];
    HC.news.post({ cat: 'economy', head: N[0], body: N[1], imp: 2 });
    if (ph === 'recession' || ph === 'expansion') HC.notify({ app: 'news', title: N[0], body: 'Economy: ' + PHASES[ph].label, kind: ph === 'recession' ? 'bad' : 'good' });
    HC.bus.emit('econPhase', ph, prev);
  }
  function setRate(r, surprise) {
    const e = S(), prev = e.rate; r = clamp(Math.round(r / 0.0025) * 0.0025, 0.005, 0.12);
    if (r === prev) return false; e.rate = r;
    const up = r > prev, bp = Math.round(Math.abs(r - prev) * 10000);
    HC.news.post({
      cat: 'economy', head: 'Central bank ' + (up ? 'raises' : 'cuts') + ' base rate to ' + (r * 100).toFixed(2) + '%' + (surprise ? ' in surprise move' : ''),
      body: 'A ' + bp + ' basis point ' + (up ? 'hike' : 'cut') + '. ' + (up ? 'Savings accounts pay more; new loans, mortgages and card balances cost more. Property and utilities stocks rarely enjoy it.' : 'Borrowing gets cheaper and savers earn less. Property and growth stocks tend to welcome it.'), imp: 1
    });
    HC.bus.emit('econRate', r, prev); return true;
  }
  function push(e, k, v) { const a = e.hist[k] || (e.hist[k] = []); a.push(Math.round(v * 1e5) / 1e5); if (a.length > CAP) a.splice(0, a.length - CAP); }
  function record(e) {
    push(e, 'cpi', e.cpi); push(e, 'infl', e.infl); push(e, 'growth', e.growth); push(e, 'unemp', e.unemp); push(e, 'conf', e.conf); push(e, 'rate', e.rate); push(e, 'wages', e.wages);
    for (const d in e.prop) push(e, 'p_' + d, e.prop[d]);
  }

  function daily(day) {
    const e = S(), p = PHASES[e.phase];
    e.pd++; if (e.pd >= e.pl) setPhase(p.next);
    const q = PHASES[e.phase];
    e.growth = clamp(e.growth + (q.g - e.growth) * 0.06 + gauss() * 0.0022, -0.08, 0.08);
    e.unemp = clamp(e.unemp + (q.u - e.unemp) * 0.04 + gauss() * 0.001, 0.025, 0.16);
    e.conf = clamp(e.conf + (q.c - e.conf) * 0.07 + gauss() * 0.011, 0.05, 0.95);
    const it = q.i + (0.04 - e.rate) * 0.3;
    e.infl = clamp(e.infl + (it - e.infl) * 0.035 + gauss() * 0.001, -0.01, 0.12);
    e.cpi *= 1 + e.infl / YEAR;
    const wg = e.infl * 0.85 + e.growth * 0.45 - (e.unemp - 0.05) * 0.4;
    e.wages *= 1 + wg / YEAR;
    /* policy meeting every 14 days */
    if (day % 14 === 9) {
      const target = 0.015 + e.infl + 0.5 * (e.infl - 0.025) + 0.4 * (e.growth - 0.02), diff = target - e.rate;
      if (Math.abs(diff) >= 0.002) setRate(e.rate + clamp(Math.round(diff / 0.0025), -2, 2) * 0.0025);
    }
    /* property */
    const macro = e.growth * 0.8 + e.infl * 0.6 - (e.rate - 0.04) * 2.2 + (e.conf - 0.55) * 0.12;
    for (const d in e.prop) {
      const vol = PROP_VOL[d] || 1;
      e.des[d] = clamp(e.des[d] * 0.98 + gauss() * 0.006, -0.5, 0.5);
      const anchor = Math.pow(e.cpi, 1.25);
      const ret = (macro * vol + e.des[d]) / YEAR + gauss() * 0.0014 * vol - 0.0012 * Math.log(e.prop[d] / anchor);
      e.prop[d] = clamp(e.prop[d] * (1 + ret), 0.35, 8);
    }
    for (const s in e.sh) { e.sh[s] *= 0.94; if (Math.abs(e.sh[s]) < 0.004) delete e.sh[s]; }
    record(e);
  }

  function weekly(week) {
    const e = S(), h = e.hist;
    const chg = (a, n) => (a && a.length > n ? a[a.length - 1] / a[a.length - 1 - n] - 1 : 0);
    let best = null, worst = null;
    for (const d in e.prop) { const c = chg(h['p_' + d], 7); if (!best || c > best.c) best = { d, c }; if (!worst || c < worst.c) worst = { d, c }; }
    const dn = (d) => (D.districts[d] ? D.districts[d].name : d);
    const mood = e.conf > 0.62 ? 'buoyant' : e.conf > 0.45 ? 'steady' : e.conf > 0.3 ? 'nervous' : 'grim';
    HC.news.post({
      cat: 'economy', head: 'The Verity Ledger weekly: ' + PHASES[e.phase].label.toLowerCase() + ', shoppers ' + mood,
      body: 'Inflation ' + (e.infl * 100).toFixed(1) + '% · unemployment ' + (e.unemp * 100).toFixed(1) + '% · base rate ' + (e.rate * 100).toFixed(2) + '% · growth ' + (e.growth >= 0 ? '+' : '') + (e.growth * 100).toFixed(1) + '%. ' +
        (best ? 'Property: ' + dn(best.d) + ' ' + HC.pct(best.c) + ' on the week' + (worst && worst.d !== best.d ? ', ' + dn(worst.d) + ' ' + HC.pct(worst.c) + '. ' : '. ') : '') +
        'Prices are ' + ((e.cpi - 1) * 100).toFixed(1) + '% above where they stood when you arrived.'
    });
  }

  HC.reg({
    id: 'economy',
    newGame(st) {
      const e = (st.econ = { phase: 'expansion', pd: 0, pl: 30 + Math.floor(HC.rng.f() * 40), growth: 0.03, infl: 0.026, cpi: 1, wages: 1, unemp: 0.05, conf: 0.63, rate: 0.04, prop: {}, des: {}, sh: {}, hist: {} });
      for (const d in D.districts) { e.prop[d] = 1; e.des[d] = 0; }
      /* back-fill ~112 days of plausible history so charts are not empty on day one */
      const cur = { cpi: 1, wages: 1 };
      const back = [];
      let g = 0.028, i = 0.024, u = 0.054, c = 0.6, cpi = 1, w = 1; const pr = {}; for (const d in e.prop) pr[d] = 1;
      for (let k = 0; k < 112; k++) {
        g = clamp(g + (0.03 - g) * 0.05 + gauss() * 0.002, -0.02, 0.06); i = clamp(i + (0.026 - i) * 0.04 + gauss() * 0.001, 0, 0.06);
        u = clamp(u + (0.05 - u) * 0.04 + gauss() * 0.001, 0.03, 0.09); c = clamp(c + (0.63 - c) * 0.06 + gauss() * 0.011, 0.3, 0.85);
        cpi /= 1 + i / YEAR; w /= 1 + (i * 0.85 + g * 0.45) / YEAR;
        for (const d in pr) pr[d] /= 1 + (g * 0.8 + i * 0.6) * (PROP_VOL[d] || 1) / YEAR + gauss() * 0.0014 * (PROP_VOL[d] || 1);
        back.push({ g, i, u, c, cpi, w, pr: Object.assign({}, pr) });
      }
      for (let k = back.length - 1; k >= 0; k--) {
        const b = back[k]; push(e, 'cpi', b.cpi); push(e, 'infl', b.i); push(e, 'growth', b.g); push(e, 'unemp', b.u); push(e, 'conf', b.c); push(e, 'rate', 0.04); push(e, 'wages', b.w);
        for (const d in b.pr) push(e, 'p_' + d, b.pr[d]);
      }
      record(e); void cur;
    },
    migrate(st) { if (!st.econ) this.newGame(st); const e = st.econ; e.sh = e.sh || {}; e.hist = e.hist || {}; e.des = e.des || {}; for (const d in D.districts) { if (e.prop[d] == null) e.prop[d] = 1; if (e.des[d] == null) e.des[d] = 0; } }
  });
  HC.bus.on('day', (d) => { if (HC.state && HC.state.econ) daily(d); });
  HC.bus.on('week', (w) => { if (HC.state && HC.state.econ) weekly(w); });
})();
