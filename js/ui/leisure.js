/* HYPERCITY — leisure: the Gilded Heron casino, the arcade, bar games, cinema, gigs, the country club and Hallam's auctions.
   Part 1 (this block): shared helpers + casino.  Everything registers HC.svc.<name>(spot).
   Chips are fictional casino chips: state.player.chips (1 chip = $1 at the cage). */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, px = HC.px, $ = HC.money;
  const S = () => HC.state, P = () => HC.state.player, PL = HC.player;
  const LZ = (HC.lz = {});
  const sfx = (LZ.sfx = (n, o) => HC.audio && HC.audio.sfx && HC.audio.sfx(n, o));
  const toast = (t, k) => HC.ui.toast(t, k);
  const R = (n) => Math.floor(Math.random() * n);

  /* ---------- styles (injected once) ---------- */
  const css = `
  .lz-felt{background:radial-gradient(120% 90% at 50% 0%,#1f6b4a 0%,#15452f 70%);border:3px solid #0d2a1d;border-radius:10px;padding:14px;display:flex;flex-direction:column;gap:12px;min-height:250px}
  .lz-hand{display:flex;gap:6px;align-items:center;min-height:54px;flex-wrap:wrap}
  .lz-card{width:36px;height:50px;border-radius:5px;background:#f4efe6;border:2px solid #16121f;color:#16121f;font:700 15px/1 var(--f-mono);display:flex;flex-direction:column;justify-content:space-between;padding:3px 4px;box-sizing:border-box;box-shadow:0 2px 0 rgba(0,0,0,.35);animation:lzDeal .18s ease-out;flex:none}
  .lz-card.red{color:#c0303a}.lz-card.back{background:repeating-linear-gradient(45deg,#7a2e3a 0 4px,#8f3a48 4px 8px);color:transparent}
  .lz-card.sel{transform:translateY(-8px);border-color:var(--acc);box-shadow:0 0 0 2px var(--acc)}.lz-card.click{cursor:pointer}
  .lz-card b{font-size:16px;align-self:flex-end;line-height:.9}
  @keyframes lzDeal{from{opacity:0;transform:translateY(-10px) rotate(-6deg)}}
  .lz-tag{font:600 11px var(--f-mono);letter-spacing:.08em;text-transform:uppercase;color:#bfe9d2}
  .lz-chip{display:inline-flex;align-items:center;gap:6px;font:700 14px var(--f-mono);color:var(--acc)}
  .lz-chip i{width:14px;height:14px;border-radius:50%;background:var(--acc);border:2px dashed #7a4f00;display:inline-block;box-sizing:border-box}
  .lz-msg{min-height:22px;font-weight:600;text-align:center}
  .lz-rl{display:grid;grid-template-columns:28px repeat(12,1fr) 34px;gap:2px;font:700 11px var(--f-mono)}
  .lz-rl button{border:0;border-radius:3px;color:#fff;padding:7px 0;cursor:pointer;position:relative;font:inherit;min-width:0}
  .lz-rl button:hover{filter:brightness(1.3)}.lz-rl .r{background:#a8303a}.lz-rl .b{background:#22202c}.lz-rl .g{background:#1f7a4a}.lz-rl .o{background:#2a5a44}
  .lz-rl button u{position:absolute;right:1px;top:1px;background:var(--acc);color:#1d1405;border-radius:6px;font-size:9px;padding:0 3px;text-decoration:none}
  .lz-seat{background:rgba(0,0,0,.25);border-radius:8px;padding:6px 8px;display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}
  .lz-seat.out{opacity:.45}.lz-seat.win{outline:2px solid var(--acc)}
  .lz-lot{display:grid;grid-template-columns:auto 1fr;gap:14px;align-items:center}
  .lz-bidder{display:flex;flex-direction:column;align-items:center;gap:3px;flex:1;padding:6px 2px;border-radius:8px;transition:background .15s}
  .lz-bidder.up{background:#46330f}.lz-bidder.you{outline:1px dashed var(--acc2)}
  .lz-paddle{font:700 11px var(--f-mono);background:#efe8d8;color:#16121f;border-radius:10px;padding:1px 7px;visibility:hidden}.lz-bidder.up .lz-paddle{visibility:visible}
  .lz-big{font:700 30px var(--f-disp);color:var(--acc);text-align:center}
  .lz-lane{flex:1;border:1px solid var(--line);border-radius:6px;background:var(--bg2);color:var(--fg);padding:10px 0;font:700 16px var(--f-mono);cursor:pointer}
  .lz-lane:active{background:var(--acc);color:#1d1405}
  .lz-cv{display:block;margin:0 auto;image-rendering:pixelated;border-radius:6px}`;
  document.head.appendChild(h('style', { text: css }));

  /* crisp canvas element: logical w x h shown at `scale` */
  LZ.cv = function (w, hh, scale) { const c = document.createElement('canvas'); c.width = w; c.height = hh; c.className = 'lz-cv'; c.style.width = w * scale + 'px'; c.style.height = hh * scale + 'px'; c.g = c.getContext('2d'); c.g.imageSmoothingEnabled = false; return c; };

  /* ---------- chips ---------- */
  const tracker = () => { const st = S(); st.svc = st.svc || {}; const c = (st.svc.casino = st.svc.casino || { day: -1, net: 0 }); if (c.day !== HC.time.day) { c.day = HC.time.day; c.net = 0; } return c; };
  const chips = () => P().chips || 0;
  function delta(n, why) {
    const p = P(); p.chips = Math.max(0, Math.round(((p.chips || 0) + n) * 100) / 100); tracker().net += n;
    if (n >= 500) { HC.bus.emit('casinoWin', n); HC.stat('casinoBigWins'); if (HC.social && HC.social.post) { try { HC.social.post({ handle: 'gildedheron', name: 'The Gilded Heron', text: 'Somebody just walked away from ' + (why || 'the tables') + ' with ' + $(n) + ' in chips. The house salutes you. The house also expects you back.' }); } catch (e) { /* optional */ } } }
    if (n < 0 && p.chips < 5 && HC.bank.liquid() < 50) toast('You are down to your last few dollars. Maybe call it a night.', 'bad');
  }
  const needChips = (min) => { if (chips() >= min) return true; toast('You need at least ' + min + ' in chips. The cashier cage sells them.', 'bad'); sfx('error'); return false; };
  const chipEl = () => h('span.lz-chip', [h('i'), h('span', { id: 'lz-bal' }, '')]);
  const showBal = (root) => { const e = root.querySelector('#lz-bal'); if (e) e.textContent = Math.floor(chips()).toLocaleString() + ' chips'; };
  const tHour = (mins) => { try { HC.time.skip(mins); } catch (e) { /* ignore */ } };

  HC.svc.cage = function () {
    const body = h('div.col'), tr = tracker();
    const draw = () => {
      body.textContent = '';
      body.appendChild(h('div.card', [h('div.kv', [h('span', 'Your chips'), h('span.acc', Math.floor(chips()).toLocaleString())]), h('div.kv', [h('span', 'Tonight so far'), h('span.' + (tr.net >= 0 ? 'pos' : 'neg'), (tr.net >= 0 ? '+' : '') + Math.round(tr.net).toLocaleString())]), h('div.kv', [h('span', 'Cash + checking'), h('span', $(HC.bank.liquid()))])]));
      body.appendChild(h('div.cap', 'Buy chips'));
      body.appendChild(h('div.row.wrap', [20, 100, 500, 2500].map((n) => h('button.btn', { disabled: !HC.bank.canAfford(n), onclick: () => buy(n) }, $(n))).concat([h('button.btn.ghost', { onclick: () => HC.ui.amount('Buy chips', { max: Math.floor(HC.bank.liquid()), min: 1, note: 'One chip per dollar.' }, (n) => buy(Math.floor(n))) }, 'Other…')])));
      body.appendChild(h('div.cap', 'Cash out'));
      body.appendChild(h('div.row.wrap', [h('button.btn.good', { disabled: chips() < 1, onclick: () => cash(Math.floor(chips())) }, 'Cash out everything'), h('button.btn.ghost', { disabled: chips() < 1, onclick: () => HC.ui.amount('Cash out', { max: Math.floor(chips()), min: 1, prefix: '' }, (n) => cash(Math.floor(n))) }, 'Part…')]));
      body.appendChild(h('div.xs.mut', 'The Gilded Heron reminds guests that the house keeps a mathematical edge on every game. Play for the evening, not the rent.'));
    };
    const buy = (n) => { const r = HC.bank.pay(n, { desc: 'Gilded Heron — chips', cat: 'fun' }); if (!r.ok) return toast('That does not clear.', 'bad'); P().chips = chips() + n; sfx('chips'); draw(); };
    const cash = (n) => { if (n < 1) return; P().chips = chips() - n; HC.bank.earn(n, { desc: 'Gilded Heron — cash-out', cat: 'other', to: 'cash' }); sfx('cash'); draw(); };
    HC.ui.modal({ title: 'Cashier cage', sub: 'The Gilded Heron', body, buttons: [{ label: 'Done', cls: 'pri' }] });
    draw();
  };

  /* ================================================================ slots */
  const SYM = ['cherry', 'lemon', 'bell', 'bar', 'seven', 'heron'], WEIGHT = [9, 8, 6, 5, 3, 1], PAY3 = [8, 10, 20, 40, 100, 500];
  const symImg = (i) => px.cache('lzsym' + i, () => px.sprite(16, 16, (g) => {
    const k = SYM[i];
    if (k === 'cherry') { px.line(g, 8, 2, 5, 9, '#3f7a40'); px.line(g, 8, 2, 11, 8, '#3f7a40'); px.circle(g, 5, 11, 3, '#d1423f'); px.circle(g, 11, 10, 3, '#d1423f'); px.pix(g, 4, 10, '#f4a0a0'); px.pix(g, 10, 9, '#f4a0a0'); px.rect(g, 8, 1, 3, 2, '#4f9a52'); }
    else if (k === 'lemon') { px.ellipse(g, 8, 8, 6, 4.5, '#f6d960'); px.ellipse(g, 7, 7, 3, 2, '#fbeea0'); px.pix(g, 14, 8, '#e8b830'); px.pix(g, 1, 8, '#e8b830'); px.pix(g, 9, 3, '#4f9a52'); }
    else if (k === 'bell') { px.rect(g, 7, 2, 2, 2, '#a8781e'); px.ellipse(g, 8, 7, 4, 4, '#e8b830'); px.rect(g, 3, 9, 10, 3, '#e8b830'); px.rect(g, 2, 11, 12, 2, '#a8781e'); px.rect(g, 7, 13, 2, 2, '#a8781e'); px.rect(g, 6, 5, 1, 4, '#fbeea0'); }
    else if (k === 'bar') { px.rect(g, 1, 4, 14, 8, '#16121f'); px.frame(g, 1, 4, 14, 8, '#e8b830'); px.text(g, 'BAR', 3, 6, '#f4efe6'); }
    else if (k === 'seven') { px.rect(g, 3, 2, 10, 3, '#d1423f'); px.rect(g, 10, 5, 3, 2, '#d1423f'); px.rect(g, 8, 7, 3, 3, '#d1423f'); px.rect(g, 6, 10, 3, 4, '#d1423f'); px.rect(g, 3, 2, 10, 1, '#f4a0a0'); }
    else { px.rect(g, 0, 0, 16, 16, '#e8b830'); px.frame(g, 0, 0, 16, 16, '#a8781e'); px.rect(g, 9, 2, 3, 2, '#3d6a8a'); px.pix(g, 12, 3, '#f0b443'); px.pix(g, 13, 3, '#f0b443'); px.rect(g, 9, 4, 1, 4, '#3d6a8a'); px.ellipse(g, 7, 9, 4, 2.5, '#3d6a8a'); px.rect(g, 3, 9, 2, 1, '#22305a'); px.rect(g, 7, 11, 1, 4, '#22305a'); px.rect(g, 9, 11, 1, 4, '#22305a'); }
  }));
  const STRIP = [0, 1, 2].map((r) => { const a = []; WEIGHT.forEach((w, i) => { for (let k = 0; k < w; k++) a.push(i); }); return HC.RNG(771 + r * 31).shuffle(a); });
  LZ.slotPay = function (a, b, c) {
    if (a === b && b === c) return PAY3[a];
    if ((a === 4) + (b === 4) + (c === 4) === 2) return 4;
    if (a === 0 && b === 0) return 2;
    return 0;
  };
  HC.svc.slots = function () {
    if (!needChips(1)) return;
    let bet = Math.min(5, Math.floor(chips())) || 1, spinning = false, pos = [R(32), R(32), R(32)], off = [0, 0, 0], closed = false, last = '';
    const cv = LZ.cv(76, 56, 4), g = cv.g, msg = h('div.lz-msg', 'Pick a bet and pull.'), bets = h('div.row');
    const paint = () => {
      g.fillStyle = '#3a1a2a'; g.fillRect(0, 0, 76, 56); g.fillStyle = '#e8b830'; g.fillRect(2, 2, 72, 52); g.fillStyle = '#16121f'; g.fillRect(4, 4, 68, 48);
      for (let r = 0; r < 3; r++) {
        const x = 8 + r * 22; g.fillStyle = '#f4efe6'; g.fillRect(x, 6, 18, 44);
        g.save(); g.beginPath(); g.rect(x, 6, 18, 44); g.clip();
        for (let k = -1; k <= 2; k++) { const idx = ((pos[r] + k) % 32 + 32) % 32; g.drawImage(symImg(STRIP[r][idx]), x + 1, 20 + k * 16 - off[r]); }
        g.restore(); g.fillStyle = 'rgba(22,18,31,0.25)'; g.fillRect(x, 6, 18, 8); g.fillRect(x, 42, 18, 8);
      }
      g.fillStyle = '#d1423f'; g.fillRect(4, 27, 3, 2); g.fillRect(69, 27, 3, 2);
    };
    const drawBets = () => { bets.textContent = ''; [1, 5, 25, 100].forEach((b) => bets.appendChild(h('button.btn.sm' + (b === bet ? '.pri' : ''), { disabled: spinning || chips() < b, onclick: () => { bet = b; drawBets(); } }, String(b)))); bets.appendChild(h('button.btn.big.pri.grow', { disabled: spinning || chips() < bet, onclick: spin }, 'SPIN')); showBal(root); };
    function spin() {
      if (spinning || chips() < bet) return; spinning = true; delta(-bet); sfx('slot_spin'); msg.textContent = ' '; drawBets();
      const stop = [R(32), R(32), R(32)], t0 = performance.now(), dur = [900, 1300, 1700];
      const start = pos.slice();
      (function frame(now) {
        if (closed) return; const t = now - t0; let done = true;
        for (let r = 0; r < 3; r++) {
          if (t >= dur[r]) { pos[r] = stop[r]; off[r] = 0; continue; } done = false;
          const travel = 64 + ((stop[r] - start[r] + 32) % 32), e = 1 - Math.pow(1 - t / dur[r], 2), f = travel * e, whole = Math.floor(f);
          pos[r] = (start[r] + whole) % 32; off[r] = Math.round((f - whole) * 16);
          if (r > 0 && Math.abs(t - dur[r - 1]) < 17) sfx('tick');
        }
        /* reels roll downward visually; landing symbol is exact */
        paint();
        if (!done) return requestAnimationFrame(frame);
        const s = stop.map((p, r) => STRIP[r][p]), mult = LZ.slotPay(s[0], s[1], s[2]);
        if (mult) { const win = mult * bet; delta(win, 'the slots'); sfx(mult >= 20 ? 'slot_win' : 'coin'); msg.innerHTML = '<span class="acc">' + (mult >= 100 ? 'JACKPOT! ' : '') + 'Pays ' + win.toLocaleString() + '</span>'; }
        else { msg.textContent = ['So close.', 'Nothing.', 'The reels shrug.', 'Not this time.'][R(4)]; }
        HC.stat('slotSpins'); spinning = false; tHour(1); drawBets();
      })(t0);
    }
    const table = h('div.col.xs', { style: { gap: '2px', minWidth: '150px' } }, [h('div.cap', 'Paytable (x bet)')].concat([5, 4, 3, 2, 1, 0].map((i) => h('div.row.sb', [h('span.row', { style: { gap: '2px' } }, [HC.icon(symImg(i), 1), HC.icon(symImg(i), 1), HC.icon(symImg(i), 1)]), h('span.num', String(PAY3[i]))]))).concat([h('div.row.sb', [h('span', 'Any two sevens'), h('span.num', '4')]), h('div.row.sb', [h('span', 'Cherries on reels 1–2'), h('span.num', '2')])]));
    const root = h('div.col', [h('div.row.sb', [chipEl(), h('span.xs.mut', 'Space to spin')]), h('div.row.top', { style: { gap: '14px', justifyContent: 'center' } }, [cv, table]), msg, bets]);
    const kd = (e) => { if (e.key === ' ') { e.preventDefault(); spin(); } };
    window.addEventListener('keydown', kd);
    HC.ui.modal({ title: 'Lucky Heron slots', sub: 'The Gilded Heron', size: 'wide', body: root, buttons: [{ label: 'Walk away', cls: 'ghost' }], onClose: () => { closed = true; window.removeEventListener('keydown', kd); } });
    paint(); drawBets();
  };

  /* ================================================================ cards */
  const SUIT = ['♠', '♥', '♦', '♣'], RANK = ['', '', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const draw1 = () => ({ r: 2 + R(13), s: R(4) });
  const deck = () => { const d = []; for (let s = 0; s < 4; s++) for (let r = 2; r <= 14; r++) d.push({ r, s }); for (let i = 51; i > 0; i--) { const j = R(i + 1), t = d[i]; d[i] = d[j]; d[j] = t; } return d; };
  const cardEl = (c, o) => { o = o || {}; if (o.back) return h('div.lz-card.back', [h('span', '?')]); const e = h('div.lz-card' + (c.s === 1 || c.s === 2 ? '.red' : '') + (o.sel ? '.sel' : '') + (o.click ? '.click' : ''), [h('span', RANK[c.r]), h('b', SUIT[c.s])]); if (o.click) e.onclick = o.click; return e; };
  LZ.cardEl = cardEl;

  /* ---------- blackjack ---------- */
  const bjVal = (cs) => { let t = 0, a = 0; for (const c of cs) { if (c.r === 14) { t += 11; a++; } else t += Math.min(10, c.r); } while (t > 21 && a) { t -= 10; a--; } return { t, soft: a > 0 }; };
  HC.svc.blackjack = function (spot) {
    const hi = !!(spot && spot.hi), MIN = hi ? 100 : 5, MAX = hi ? 5000 : 200;
    if (!needChips(MIN)) return;
    let bet = MIN, hands = [], dealer = [], cur = 0, phase = 'bet';
    const felt = h('div.lz-felt'), msg = h('div.lz-msg'), ctrl = h('div.row.wrap', { style: { justifyContent: 'center' } });
    const root = h('div.col', [h('div.row.sb', [chipEl(), h('span.xs.mut', 'Blackjack pays 3:2 · dealer stands on 17 · table ' + MIN + '–' + MAX)]), felt, msg, ctrl]);
    const btn = (label, fn, cls, dis) => h('button.btn' + (cls ? '.' + cls : ''), { disabled: !!dis, onclick: fn }, label);
    function render() {
      felt.textContent = '';
      const dv = bjVal(dealer), hide = phase === 'play';
      felt.appendChild(h('div', [h('div.lz-tag', 'Dealer' + (dealer.length && !hide ? ' · ' + dv.t : '')), h('div.lz-hand', dealer.map((c, i) => cardEl(c, { back: hide && i === 1 })))]));
      hands.forEach((hd, i) => { const v = bjVal(hd.cards); felt.appendChild(h('div', { style: { opacity: phase === 'play' && i !== cur ? 0.6 : 1 } }, [h('div.lz-tag', (hands.length > 1 ? 'Hand ' + (i + 1) : 'You') + ' · ' + v.t + (v.soft && v.t < 21 ? ' soft' : '') + ' · bet ' + hd.bet + (hd.res ? ' · ' + hd.res : '')), h('div.lz-hand', hd.cards.map((c) => cardEl(c)))])); });
      ctrl.textContent = '';
      if (phase === 'bet') {
        [MIN, MIN * 2, MIN * 5, MIN * 10, MAX].filter((v, i, a) => a.indexOf(v) === i).forEach((v) => ctrl.appendChild(btn(String(v), () => { bet = v; render(); }, 'sm' + (v === bet ? '.pri' : ''), chips() < v)));
        ctrl.appendChild(btn('Deal', deal, 'pri.big', chips() < bet));
      } else if (phase === 'play') {
        const hd = hands[cur], two = hd.cards.length === 2;
        ctrl.appendChild(btn('Hit', hit, 'pri')); ctrl.appendChild(btn('Stand', stand));
        ctrl.appendChild(btn('Double', dbl, '', !two || chips() < hd.bet));
        ctrl.appendChild(btn('Split', split, '', !(two && hands.length === 1 && Math.min(10, hd.cards[0].r) === Math.min(10, hd.cards[1].r) && chips() >= hd.bet)));
      }
      showBal(root);
    }
    function deal() { if (chips() < bet) return; delta(-bet); hands = [{ cards: [draw1(), draw1()], bet, res: '' }]; dealer = [draw1(), draw1()]; cur = 0; phase = 'play'; msg.textContent = ''; sfx('cards'); HC.stat('bjHands'); tHour(2); if (bjVal(hands[0].cards).t === 21 || bjVal(dealer).t === 21) return settle(); render(); }
    function next() { if (cur < hands.length - 1) { cur++; if (hands[cur].cards.length === 1) hands[cur].cards.push(draw1()); if (hands[cur].aces || bjVal(hands[cur].cards).t === 21) return next(); render(); } else settle(); }
    function hit() { const hd = hands[cur]; hd.cards.push(draw1()); sfx('cards'); if (bjVal(hd.cards).t >= 21) next(); else render(); }
    function stand() { next(); }
    function dbl() { const hd = hands[cur]; delta(-hd.bet); hd.bet *= 2; hd.cards.push(draw1()); sfx('chips'); next(); }
    function split() { const hd = hands[0], c = hd.cards.pop(); delta(-hd.bet); hands.push({ cards: [c], bet: hd.bet, res: '', aces: c.r === 14 }); hd.cards.push(draw1()); if (c.r === 14) { hd.aces = true; hands[1].cards.push(draw1()); return settle(); } sfx('cards'); if (bjVal(hd.cards).t === 21) next(); else render(); }
    function settle() {
      phase = 'done'; const alive = hands.some((hd) => bjVal(hd.cards).t <= 21), natP = hands.length === 1 && hands[0].cards.length === 2 && bjVal(hands[0].cards).t === 21, natD = dealer.length === 2 && bjVal(dealer).t === 21;
      if (alive && !natP) while (bjVal(dealer).t < 17) dealer.push(draw1());
      const dv = bjVal(dealer).t; let net = 0;
      for (const hd of hands) {
        const v = bjVal(hd.cards).t; let pay = 0;
        if (v > 21) hd.res = 'bust';
        else if (natP && !natD) { pay = hd.bet * 2.5; hd.res = 'blackjack!'; }
        else if (natD && !natP) hd.res = 'dealer blackjack';
        else if (dv > 21 || v > dv) { pay = hd.bet * 2; hd.res = 'win'; }
        else if (v === dv) { pay = hd.bet; hd.res = 'push'; }
        else hd.res = 'lose';
        if (pay) delta(pay, 'the blackjack table'); net += pay - hd.bet;
      }
      msg.innerHTML = net > 0 ? '<span class="pos">You win ' + net.toLocaleString() + '</span>' : net < 0 ? '<span class="neg">House takes ' + (-net).toLocaleString() + '</span>' : 'Push. Nobody moves.';
      sfx(net > 0 ? 'coin' : net < 0 ? 'error' : 'tick'); phase = 'bet'; bet = HC.clamp(bet, MIN, MAX);
      render(); felt.insertBefore(h('div.xs', { style: { color: '#bfe9d2', textAlign: 'center' } }, 'Dealer shows ' + dv + (dv > 21 ? ' — bust' : '')), felt.firstChild);
    }
    HC.ui.modal({ title: hi ? 'High-limit blackjack' : 'Blackjack', sub: 'The Gilded Heron', size: 'wide', body: root, buttons: [{ label: 'Leave the table', cls: 'ghost' }] });
    render();
  };

  /* ---------- roulette ---------- */
  const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  /* does bet key k win on number n? returns payout multiple (profit per chip) or 0 */
  LZ.rlPays = function (k, n) {
    if (k[0] === 'n') return +k.slice(1) === n ? 35 : 0;
    if (n === 0) return 0;
    switch (k) { case 'red': return REDS.has(n) ? 1 : 0; case 'black': return REDS.has(n) ? 0 : 1; case 'odd': return n % 2 ? 1 : 0; case 'even': return n % 2 ? 0 : 1; case 'low': return n <= 18 ? 1 : 0; case 'high': return n > 18 ? 1 : 0;
      case 'd1': return n <= 12 ? 2 : 0; case 'd2': return n > 12 && n <= 24 ? 2 : 0; case 'd3': return n > 24 ? 2 : 0; case 'c1': return n % 3 === 1 ? 2 : 0; case 'c2': return n % 3 === 2 ? 2 : 0; case 'c3': return n % 3 === 0 ? 2 : 0; }
    return 0;
  };
  HC.svc.roulette = function () {
    if (!needChips(1)) return;
    let bets = {}, denom = 5, spinning = false, ang = 0, ballA = 0, result = null, closed = false;
    const total = () => Object.values(bets).reduce((a, b) => a + b, 0);
    const cv = LZ.cv(96, 96, 2), g = cv.g, grid = h('div.lz-rl'), msg = h('div.lz-msg', 'Place your bets.'), ctrl = h('div.row.wrap');
    function wheel() {
      g.clearRect(0, 0, 96, 96); const n = WHEEL.length;
      for (let i = 0; i < n; i++) { const a0 = ang + (i / n) * 6.2832, a1 = ang + ((i + 1) / n) * 6.2832; g.beginPath(); g.moveTo(48, 48); g.arc(48, 48, 46, a0, a1); g.closePath(); g.fillStyle = WHEEL[i] === 0 ? '#1f7a4a' : REDS.has(WHEEL[i]) ? '#a8303a' : '#22202c'; g.fill(); }
      g.beginPath(); g.arc(48, 48, 30, 0, 7); g.fillStyle = '#6b4a34'; g.fill(); g.beginPath(); g.arc(48, 48, 10, 0, 7); g.fillStyle = '#e8b830'; g.fill();
      g.beginPath(); g.arc(48, 48, 46, 0, 7); g.strokeStyle = '#e8b830'; g.lineWidth = 2; g.stroke();
      const bx = 48 + Math.cos(ballA) * 38, by = 48 + Math.sin(ballA) * 38; g.fillStyle = '#f4efe6'; g.beginPath(); g.arc(bx, by, 3, 0, 7); g.fill();
      if (result != null && !spinning) { g.fillStyle = '#16121f'; g.font = '700 12px monospace'; g.textAlign = 'center'; g.fillText(String(result), 48, 52); }
    }
    function cell(k, label, cls, style) { const b = h('button.' + cls, { style, onclick: () => { if (spinning) return; if (total() + denom > chips()) return toast('Not enough chips for that.', 'bad'); bets[k] = (bets[k] || 0) + denom; sfx('chips'); layout(); } }, label); if (bets[k]) b.appendChild(h('u', String(bets[k]))); return b; }
    function layout() {
      grid.textContent = '';
      grid.appendChild(cell('n0', '0', 'g', { gridRow: '1 / 4' }));
      for (let row = 0; row < 3; row++) { for (let col = 0; col < 12; col++) { const n = col * 3 + (3 - row); grid.appendChild(cell('n' + n, String(n), REDS.has(n) ? 'r' : 'b', { gridRow: String(row + 1), gridColumn: String(col + 2) })); } grid.appendChild(cell('c' + (3 - row), '2:1', 'o', { gridRow: String(row + 1), gridColumn: '14' })); }
      [['d1', '1st 12'], ['d2', '2nd 12'], ['d3', '3rd 12']].forEach((d, i) => grid.appendChild(cell(d[0], d[1], 'o', { gridRow: '4', gridColumn: (2 + i * 4) + ' / span 4' })));
      [['low', '1–18', 'o'], ['even', 'Even', 'o'], ['red', 'Red', 'r'], ['black', 'Black', 'b'], ['odd', 'Odd', 'o'], ['high', '19–36', 'o']].forEach((d, i) => grid.appendChild(cell(d[0], d[1], d[2], { gridRow: '5', gridColumn: (2 + i * 2) + ' / span 2' })));
      ctrl.textContent = '';
      [1, 5, 25, 100, 500].forEach((d) => ctrl.appendChild(h('button.btn.sm' + (d === denom ? '.pri' : ''), { onclick: () => { denom = d; layout(); } }, String(d))));
      ctrl.appendChild(h('button.btn.sm.ghost', { disabled: spinning || !total(), onclick: () => { bets = {}; layout(); } }, 'Clear'));
      ctrl.appendChild(h('span.grow.right.sm.mut', 'On the table: ' + total()));
      ctrl.appendChild(h('button.btn.pri', { disabled: spinning || !total(), onclick: spin }, 'Spin'));
      showBal(root);
    }
    function spin() {
      const t = total(); if (spinning || !t || t > chips()) return; spinning = true; delta(-t); msg.textContent = 'No more bets.'; layout(); sfx('slot_spin');
      result = R(37); const idx = WHEEL.indexOf(result), t0 = performance.now(), dur = 3200, a0 = ang, b0 = ballA;
      const endAng = a0 + 6.2832 * 2, endBall = endAng + ((idx + 0.5) / WHEEL.length) * 6.2832, startBall = endBall + 6.2832 * 4 + (b0 % 6.2832) * 0;
      (function frame(now) {
        if (closed) return; const u = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - u, 3);
        ang = a0 + (endAng - a0) * e; ballA = startBall + (endBall - startBall) * e; wheel();
        if (u < 1) return requestAnimationFrame(frame);
        spinning = false; let win = 0; for (const k in bets) { const m = LZ.rlPays(k, result); if (m) win += bets[k] * (m + 1); }
        if (win) delta(win, 'the roulette wheel');
        const col = result === 0 ? 'green' : REDS.has(result) ? 'red' : 'black';
        msg.innerHTML = '<b>' + result + ' ' + col + '.</b> ' + (win ? '<span class="pos">You collect ' + win.toLocaleString() + '</span>' : '<span class="neg">The rake sweeps the felt.</span>');
        sfx(win > t ? 'slot_win' : win ? 'coin' : 'error'); HC.stat('rouletteSpins'); tHour(3); bets = {}; wheel(); layout();
      })(t0);
    }
    const root = h('div.col', [h('div.row.sb', [chipEl(), h('span.xs.mut', 'Single zero · straight 35:1 · dozens and columns 2:1')]), h('div.row.top', { style: { gap: '12px' } }, [cv, h('div.col.grow', [grid, ctrl])]), msg]);
    HC.ui.modal({ title: 'Roulette', sub: 'The Gilded Heron', size: 'xl', body: root, buttons: [{ label: 'Leave the table', cls: 'ghost' }], onClose: () => { closed = true; } });
    wheel(); layout();
  };

  /* ---------- poker: five-card draw ---------- */
  LZ.pokerRank = function (cs) {
    const cnt = {}; for (const c of cs) cnt[c.r] = (cnt[c.r] || 0) + 1;
    const grp = Object.keys(cnt).map((r) => [cnt[r], +r]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
    const rs = cs.map((c) => c.r).sort((a, b) => b - a), flush = cs.every((c) => c.s === cs[0].s);
    let straight = grp.length === 5 && rs[0] - rs[4] === 4, top = rs[0];
    if (grp.length === 5 && rs[0] === 14 && rs[1] === 5 && rs[4] === 2) { straight = true; top = 5; }
    let cat = 0;
    if (straight && flush) cat = 8; else if (grp[0][0] === 4) cat = 7; else if (grp[0][0] === 3 && grp[1][0] === 2) cat = 6; else if (flush) cat = 5; else if (straight) cat = 4; else if (grp[0][0] === 3) cat = 3; else if (grp[0][0] === 2 && grp[1][0] === 2) cat = 2; else if (grp[0][0] === 2) cat = 1;
    let v = cat; const tb = straight ? [top, 0, 0, 0, 0] : grp.map((x) => x[1]).concat([0, 0, 0, 0]).slice(0, 5);
    for (const t of tb) v = v * 15 + t;
    return { cat, v, pair: grp[0][0] >= 2 ? grp[0][1] : 0, name: ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'][cat] };
  };
  function npcDiscard(cs) {
    const cnt = {}; for (const c of cs) cnt[c.r] = (cnt[c.r] || 0) + 1;
    const rk = LZ.pokerRank(cs); if (rk.cat >= 4) return [];
    if (rk.cat >= 1) return cs.map((c, i) => (cnt[c.r] >= 2 ? -1 : i)).filter((i) => i >= 0);
    const su = [0, 0, 0, 0]; for (const c of cs) su[c.s]++; const fs = su.indexOf(4);
    if (fs >= 0) return cs.map((c, i) => (c.s === fs ? -1 : i)).filter((i) => i >= 0);
    const order = cs.map((c, i) => [c.r, i]).sort((a, b) => b[0] - a[0]);
    return order.slice(2).map((x) => x[1]);
  }
  HC.svc.poker = function () {
    const NAMES = ['Mrs. Abernathy', 'Dutch', 'Fen "Two Jacks"', 'Cornelius', 'Lucky Ines', 'The Notary'];
    let ante = 10, pot = 0, dk = [], me = [], sel = new Set(), npcs = [], phase = 'ante', log = '', inMe = true, toCall = 0, round = 0, betSz = 0;
    const felt = h('div.lz-felt'), ctrl = h('div.row.wrap', { style: { justifyContent: 'center' } }), msg = h('div.lz-msg');
    const root = h('div.col', [h('div.row.sb', [chipEl(), h('span.xs.mut', 'Five-card draw · one draw · house rakes 5% of the pot')]), felt, msg, ctrl]);
    const btn = (label, fn, cls, dis) => h('button.btn' + (cls ? '.' + cls : ''), { disabled: !!dis, onclick: fn }, label);
    function render(show) {
      felt.textContent = '';
      felt.appendChild(h('div.row', { style: { alignItems: 'stretch' } }, npcs.map((n) => h('div.lz-seat' + (n.in ? '' : '.out') + (n.won ? '.win' : ''), [h('div.lz-tag', n.name), h('div.lz-hand', { style: { minHeight: '40px', transform: 'scale(.72)', transformOrigin: 'left top', height: '38px' } }, n.cards.map((c) => cardEl(c, { back: !(show && n.in) }))), h('div.xs', { style: { color: '#efe8d8' } }, n.say || ' ')]))));
      felt.appendChild(h('div.center', [h('span.lz-tag', 'Pot '), h('span.lz-chip', String(pot))]));
      felt.appendChild(h('div', [h('div.lz-tag', 'Your hand' + (me.length ? ' · ' + LZ.pokerRank(me).name : '')), h('div.lz-hand', me.map((c, i) => cardEl(c, phase === 'draw' ? { sel: sel.has(i), click: () => { if (sel.has(i)) sel.delete(i); else sel.add(i); render(); } } : null)))]));
      ctrl.textContent = ''; msg.textContent = log;
      if (phase === 'ante') { [10, 50, 200].forEach((a) => ctrl.appendChild(btn('Ante ' + a, () => { ante = a; render(); }, 'sm' + (a === ante ? '.pri' : ''), chips() < a * 7))); ctrl.appendChild(btn('Deal me in', deal, 'pri.big', chips() < ante * 7)); if (chips() < 70) msg.textContent = 'You need about 70 chips to sit down.'; }
      else if (phase === 'act') { ctrl.appendChild(btn('Check', () => act('check'), '')); ctrl.appendChild(btn('Bet ' + betSz, () => act('bet'), 'pri', chips() < betSz)); }
      else if (phase === 'call') { ctrl.appendChild(btn('Call ' + toCall, () => act('call'), 'pri', chips() < toCall)); ctrl.appendChild(btn('Fold', () => act('fold'), 'bad')); }
      else if (phase === 'draw') { ctrl.appendChild(h('span.sm.mut', 'Click cards to throw away, then')); ctrl.appendChild(btn('Draw ' + sel.size, doDraw, 'pri')); }
      showBal(root);
    }
    const strength = (n) => { const r = LZ.pokerRank(n.cards); return r.cat + (r.cat === 1 ? r.pair / 15 : r.cat === 0 ? 0 : 0.5); };
    function deal() {
      if (chips() < ante * 7) return; dk = deck(); pot = 0; inMe = true; sel = new Set(); round = 1; log = 'Antes in. You act first.';
      const names = NAMES.slice().sort(() => Math.random() - 0.5).slice(0, 3);
      npcs = names.map((name) => ({ name, cards: dk.splice(0, 5), in: true, say: '', won: false, loose: 0.8 + Math.random() * 0.5 }));
      me = dk.splice(0, 5); delta(-ante); pot = ante * 4; betSz = ante * 2; phase = 'act'; sfx('cards'); HC.stat('pokerHands'); tHour(4); render();
    }
    const wantsBet = (n) => { const s = strength(n); return (round === 1 ? s >= 1.7 : s >= 1.85) || Math.random() < 0.07 * n.loose; };
    const wantsCall = (n) => { const s = strength(n); return s >= (round === 1 ? 1.25 : 1.55) / n.loose || (s >= 1 && Math.random() < 0.3 * n.loose); };
    function act(a) {
      for (const n of npcs) n.say = n.in ? '' : 'folded';
      if (a === 'fold') { inMe = false; log = 'You fold.'; return showdown(); }
      if (a === 'call') { delta(-toCall); pot += toCall; return endRound(); }
      if (a === 'bet') { delta(-betSz); pot += betSz; for (const n of npcs) if (n.in) { if (wantsCall(n)) { pot += betSz; n.say = 'calls ' + betSz; } else { n.in = false; n.say = 'folds'; } } log = 'You bet ' + betSz + '.'; sfx('chips'); return endRound(); }
      /* check: first NPC who likes their hand bets */
      let bettor = -1; for (let i = 0; i < npcs.length; i++) if (npcs[i].in && wantsBet(npcs[i])) { bettor = i; break; }
      if (bettor < 0) { for (const n of npcs) if (n.in) n.say = 'checks'; log = 'Checked around.'; return endRound(); }
      npcs[bettor].say = 'bets ' + betSz; pot += betSz;
      npcs.forEach((n, i) => { if (!n.in || i === bettor) return; if (wantsCall(n)) { pot += betSz; n.say = 'calls'; } else { n.in = false; n.say = 'folds'; } });
      toCall = betSz; phase = 'call'; log = npcs[bettor].name + ' bets ' + betSz + '. Call or fold?'; sfx('chips'); render();
    }
    function endRound() {
      if (!npcs.some((n) => n.in)) return showdown();
      if (round === 1) { phase = 'draw'; log += ' Choose your discards.'; render(); } else showdown();
    }
    function doDraw() {
      const idx = Array.from(sel); for (const i of idx) me[i] = dk.pop(); sel = new Set();
      for (const n of npcs) if (n.in) { const d = npcDiscard(n.cards); for (const i of d) n.cards[i] = dk.pop(); n.say = d.length ? 'draws ' + d.length : 'stands pat'; }
      round = 2; betSz = ante * 4; phase = 'act'; log = 'You drew ' + idx.length + '. Final betting.'; sfx('cards'); render();
    }
    function showdown() {
      const live = npcs.filter((n) => n.in).map((n) => ({ who: n, v: LZ.pokerRank(n.cards) }));
      if (inMe) live.push({ who: 'me', v: LZ.pokerRank(me) });
      if (!live.length) { live.push({ who: npcs[0], v: LZ.pokerRank(npcs[0].cards) }); npcs[0].in = true; }
      const best = Math.max(...live.map((l) => l.v.v)), winners = live.filter((l) => l.v.v === best), rake = Math.max(1, Math.round(pot * 0.05)), share = Math.floor((pot - rake) / winners.length);
      let mine = false; for (const w of winners) { if (w.who === 'me') mine = true; else w.who.won = true; }
      if (mine) { delta(share, 'the poker table'); log = 'You take the pot with ' + winners[0].v.name.toLowerCase() + ': ' + share + ' after the rake.'; sfx('slot_win'); }
      else { log = (inMe ? '' : 'You fold. ') + winners[0].who.name + ' wins with ' + winners[0].v.name.toLowerCase() + '.'; sfx(inMe ? 'error' : 'tick'); }
      phase = 'ante'; render(true); pot = 0;
    }
    HC.ui.modal({ title: 'The back table', sub: 'The Gilded Heron · five-card draw', size: 'wide', body: root, buttons: [{ label: 'Leave the table', cls: 'ghost' }] });
    render();
  };
})();
