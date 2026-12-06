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

/* ===================================================================================================
   Part 2: skill games run through the minigame shell — sparring, dancing, singing, pool, golf, the claw,
   and five arcade cabinets. Types: lz_spar lz_dance lz_sing lz_pool lz_golf lz_claw lz_arc0..lz_arc4       */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, px = HC.px, LZ = HC.lz, MG = HC.minigames;
  const R = (n) => Math.floor(Math.random() * n), K = HC.clamp;
  /* held-key tracker that cleans itself up */
  function held(ctx) {
    const d = {}; const up = (e) => { d[e.key.toLowerCase()] = false; }; window.addEventListener('keyup', up);
    ctx.onKey((k) => { d[k] = true; }); ctx.onEnd(() => window.removeEventListener('keyup', up));
    return { left: () => d.arrowleft || d.a, right: () => d.arrowright || d.d, up: () => d.arrowup || d.w, down: () => d.arrowdown || d.s, fire: () => d[' '], raw: d };
  }
  const T = (g, s, x, y, c, o) => px.text(g, s, x, y, c, o), TC = (g, s, x, y, c, o) => px.textC(g, s, x, y, c, o);
  const lane = (label, fn) => h('button.lz-lane', { onmousedown: (e) => { e.preventDefault(); fn(); } }, label);
  const look = () => { try { return HC.player.look(); } catch (e) { return null; } };

  /* ---------- sparring: read the tell, block or counter ---------- */
  MG.def('lz_spar', {
    name: 'Sparring', help: 'Block HIGH with W / ↑ and LOW with S / ↓. When the guard drops, counter with Space.',
    setup(ctx) {
      const cv = LZ.cv(200, 100, 3), g = cv.g, win = 0.95 - ctx.level * 0.1, gap = 1.25 - ctx.level * 0.1;
      ctx.cfg.target = Math.round(ctx.secs / (gap + win * 0.6));
      let ev = null, wait = 1, fx = '', fxT = 0, fxOk = true, t = 0;
      const opp = HC.art.randomLook ? HC.art.randomLook(HC.RNG(HC.strHash(ctx.cfg.opp || 'x')), { wealth: 2 }) : look();
      const press = (k) => {
        if (!ev) { if (k === 'open') { ctx.tally(false); fx = 'TOO EAGER'; fxOk = false; fxT = 0.5; } return; }
        const ok = k === ev.type; ctx.tally(ok); fx = ok ? (k === 'open' ? 'CLEAN HIT!' : 'BLOCKED') : 'OOF'; fxOk = ok; fxT = 0.5; ctx.sfx(ok ? (k === 'open' ? 'punch' : 'swing') : 'hurt'); ev = null; wait = gap * (0.6 + Math.random() * 0.8);
      };
      ctx.onKey((k) => { if (k === 'w' || k === 'arrowup') press('high'); else if (k === 's' || k === 'arrowdown') press('low'); else if (k === ' ' || k === 'j' || k === 'enter') press('open'); });
      ctx.onTick((dt) => {
        t += dt; if (fxT > 0) fxT -= dt;
        if (ev) { ev.left -= dt; if (ev.left <= 0) { ctx.tally(false); fx = ev.type === 'open' ? 'MISSED IT' : 'OOF'; fxOk = false; fxT = 0.5; ctx.sfx('hurt'); ev = null; wait = gap; } }
        else { wait -= dt; if (wait <= 0) { const r = Math.random(); ev = { type: r < 0.36 ? 'high' : r < 0.72 ? 'low' : 'open', left: win, win }; ctx.sfx('tick'); } }
        g.fillStyle = '#3a2a30'; g.fillRect(0, 0, 200, 100); g.fillStyle = '#6a6870'; g.fillRect(0, 70, 200, 30); g.fillStyle = '#a8303a'; g.fillRect(0, 44, 200, 2); g.fillRect(0, 54, 200, 2); g.fillStyle = '#c9d0d8'; g.fillRect(6, 30, 4, 44); g.fillRect(190, 30, 4, 44);
        const bob = Math.round(Math.sin(t * 8)), me = look();
        try {
          const a = HC.art.charFrame(me, ev && ev.type === 'open' ? 'punch' : 'idle', 2, 1), b = HC.art.charFrame(opp, ev && ev.type !== 'open' ? 'punch' : 'idle', 1, ev ? 1 : 0);
          g.drawImage(a, 0, 0, a.width, a.height, 70, 28 + bob, a.width * 2, a.height * 2); g.drawImage(b, 0, 0, b.width, b.height, 104, 28 - bob, b.width * 2, b.height * 2);
        } catch (e) { g.fillStyle = '#efe8d8'; g.fillRect(80, 40, 12, 30); g.fillRect(112, 40, 12, 30); }
        if (ev) { const c = ev.type === 'open' ? '#62d68c' : '#ff6464', lab = ev.type === 'open' ? 'OPEN!' : ev.type === 'high' ? 'HIGH' : 'LOW'; TC(g, lab, 100, 8, c, { scale: 2 }); g.fillStyle = c; g.fillRect(60, 22, Math.round(80 * (ev.left / ev.win)), 2); if (ev.type === 'high') g.fillRect(118, 30, 10, 3); if (ev.type === 'low') g.fillRect(118, 60, 10, 3); }
        if (fxT > 0) TC(g, fx, 100, 86, fxOk ? '#62d68c' : '#ff6464', { scale: 1 });
      });
      ctx.el.appendChild(cv);
      ctx.el.appendChild(h('div.row', [lane('W ↑  Block high', () => press('high')), lane('S ↓  Block low', () => press('low')), lane('Space  Counter', () => press('open'))]));
    }
  });

  /* ---------- dancing: four-lane rhythm ---------- */
  MG.def('lz_dance', {
    name: 'On the floor', help: 'Hit the arrows as they cross the line: A/←  S/↓  W/↑  D/→.',
    setup(ctx) {
      const cv = LZ.cv(160, 110, 3), g = cv.g, beat = 0.52 - ctx.level * 0.045, travel = 1.35, LX = [44, 68, 92, 116], COL = ['#ff4fa3', '#3ff0ff', '#b6ff3d', '#ffb52e'], GL = ['<', 'V', '^', '>'];
      let t = 0, next = 1.2, notes = [], flash = [0, 0, 0, 0], combo = 0;
      const hit = (l) => {
        flash[l] = 0.15; let best = null, bd = 0.17;
        for (const n of notes) if (!n.done && n.l === l) { const d = Math.abs(n.t - t); if (d < bd) { bd = d; best = n; } }
        if (best) { best.done = true; best.hit = true; combo++; ctx.tally(true); } else { combo = 0; ctx.tally(false); }
      };
      ctx.onKey((k) => { const m = { a: 0, arrowleft: 0, s: 1, arrowdown: 1, w: 2, arrowup: 2, d: 3, arrowright: 3 }[k]; if (m != null) hit(m); });
      ctx.onTick((dt) => {
        t += dt;
        while (next < t + travel) { if (Math.random() < 0.78) { notes.push({ l: R(4), t: next }); if (ctx.level >= 4 && Math.random() < 0.2) notes.push({ l: R(4), t: next }); } next += beat; }
        for (const n of notes) if (!n.done && t - n.t > 0.18) { n.done = true; combo = 0; ctx.tally(false); }
        notes = notes.filter((n) => t - n.t < 0.4);
        const pulse = (t / beat) % 1 < 0.2;
        g.fillStyle = '#17141f'; g.fillRect(0, 0, 160, 110);
        for (let j = 0; j < 7; j++) for (let i = 0; i < 10; i++) { g.fillStyle = ((i + j + Math.floor(t / beat)) % 3 === 0) ? COL[(i + j) % 4] : '#241c3a'; g.globalAlpha = 0.16; g.fillRect(i * 16, j * 16, 15, 15); } g.globalAlpha = 1;
        for (let l = 0; l < 4; l++) { g.fillStyle = flash[l] > 0 ? COL[l] : '#3a3452'; g.fillRect(LX[l] - 8, 90, 16, 3); px.frame(g, LX[l] - 9, 82, 18, 14, pulse ? '#efe8d8' : '#5a527c'); if (flash[l] > 0) flash[l] -= dt; T(g, GL[l], LX[l] - 1, 100, '#6c6585'); }
        for (const n of notes) { if (n.hit) continue; const y = 88 - ((n.t - t) / travel) * 96; if (y < -8) continue; g.fillStyle = COL[n.l]; g.fillRect(LX[n.l] - 6, Math.round(y) - 4, 12, 8); g.fillStyle = '#17141f'; T(g, GL[n.l], LX[n.l] - 1, Math.round(y) - 2, '#17141f'); }
        try { const im = HC.art.charFrame(look(), 'walk', (Math.floor(t / beat) % 4), Math.floor(t * 6) % 4); g.drawImage(im, 8, 70); } catch (e) { /* no sprite */ }
        if (combo >= 5) TC(g, combo + ' COMBO', 80, 4, '#ffb52e');
      });
      ctx.el.appendChild(cv);
      ctx.el.appendChild(h('div.row', GL.map((s, i) => lane(['←', '↓', '↑', '→'][i], () => hit(i)))));
    }
  });

  /* ---------- singing / stand-up: hold the line ---------- */
  MG.def('lz_sing', {
    name: 'On the mic', help: 'Keep the marker inside the band with W/S, ↑/↓ or the mouse.',
    setup(ctx) {
      const cv = LZ.cv(220, 96, 3), g = cv.g, hk = held(ctx), band = 15 - ctx.level * 1.7, spd = 0.7 + ctx.level * 0.16, seed = Math.random() * 99;
      const words = (ctx.cfg.words || ['LA', 'LA', 'OOH', 'YEAH', 'BABY', 'TONIGHT', 'HARBOUR', 'LIGHTS']);
      const pitch = (x) => 48 + Math.sin(x * 1.1 + seed) * 20 + Math.sin(x * 2.7 + seed * 2) * 10 + Math.sin(x * 0.43) * 8;
      let t = 0, y = 48, inT = 0, mouse = false;
      cv.addEventListener('mousemove', (e) => { const r = cv.getBoundingClientRect(); y = ((e.clientY - r.top) / r.height) * 96; mouse = true; });
      ctx.onTick((dt) => {
        t += dt; if (hk.up()) { y -= 70 * dt; mouse = false; } if (hk.down()) { y += 70 * dt; mouse = false; } y = K(y, 4, 92);
        const target = pitch(t * spd), ok = Math.abs(y - target) <= band; if (ok) inT += dt; ctx.setScore(inT / Math.max(1, t)); ctx.stats.held = inT;
        g.fillStyle = '#241c3a'; g.fillRect(0, 0, 220, 96);
        for (let x = 0; x < 220; x += 2) { const p = pitch((t + (x - 50) / 60) * spd); g.fillStyle = 'rgba(176,92,255,0.25)'; g.fillRect(x, Math.round(p - band), 2, Math.round(band * 2)); g.fillStyle = '#b05cff'; g.fillRect(x, Math.round(p), 2, 1); }
        g.fillStyle = '#efe8d8'; g.fillRect(50, 0, 1, 96); g.fillStyle = ok ? '#62d68c' : '#ff6464'; g.fillRect(46, Math.round(y) - 3, 9, 6); g.fillStyle = '#16121f'; g.fillRect(49, Math.round(y) - 1, 3, 2);
        const wi = Math.floor(t * 1.2); for (let k = 0; k < 4; k++) T(g, words[(wi + k) % words.length], 60 + k * 44 - Math.round(((t * 1.2) % 1) * 44), 86, k === 0 ? '#ffb52e' : '#6c6585');
        if (ok && Math.floor(t * 4) % 2) T(g, '★', 40, Math.round(y) - 12, '#ffb52e');
      });
      ctx.el.appendChild(cv);
    }
  });

  /* ---------- pool: aim, then weight ---------- */
  MG.def('lz_pool', {
    name: 'Eight-ball', help: 'Space (or click) to lock your aim, then again to set the weight of the shot. Six shots.',
    setup(ctx) {
      const cv = LZ.cv(200, 110, 3), g = cv.g, N = 6, sp = 1.5 + ctx.level * 0.35; ctx.cfg.target = N;
      let shot = 0, phase = 'aim', t = 0, aim = 0, pw = 0, tp = 0.7, anim = 0, res = null, ob = { x: 120, y: 50 }, pocket = { x: 188, y: 14 };
      const setup = () => { ob = { x: 90 + R(60), y: 28 + R(54) }; pocket = [{ x: 188, y: 14 }, { x: 188, y: 96 }, { x: 100, y: 12 }, { x: 100, y: 98 }][R(4)]; tp = 0.45 + Math.random() * 0.45; phase = 'aim'; t = Math.random() * 3; res = null; };
      const go = () => {
        if (phase === 'aim') { aim = Math.sin(t * sp * 1.3); phase = 'power'; t = 0; ctx.sfx('click'); }
        else if (phase === 'power') { pw = (Math.sin(t * sp * 1.6 - 1.57) + 1) / 2; const q = 1 - Math.min(1, Math.abs(aim) * 1.3 + Math.abs(pw - tp) * 1.6); res = q > 0.55; ctx.tally(res); if (res) ctx.sfx('good'); phase = 'anim'; anim = 0; }
      };
      ctx.onKey((k) => { if (k === ' ' || k === 'enter') go(); }); cv.addEventListener('mousedown', go);
      ctx.onTick((dt) => {
        t += dt;
        if (phase === 'anim') { anim += dt; if (anim > 0.9) { shot++; if (shot >= N) return ctx.finish(); setup(); } }
        g.fillStyle = '#4a3226'; g.fillRect(0, 0, 200, 110); g.fillStyle = '#1f6b4a'; g.fillRect(8, 8, 184, 94); g.fillStyle = '#15452f'; px.speckle(g, 8, 8, 184, 94, '#1a5a3e', 0.1, 3);
        for (const p of [[10, 10], [100, 8], [190, 10], [10, 100], [100, 102], [190, 100]]) px.circle(g, p[0], p[1], 5, '#0d0b16');
        const cue = { x: 40, y: 55 }, na = phase === 'aim' ? Math.sin(t * sp * 1.3) : aim, base = Math.atan2(ob.y - cue.y, ob.x - cue.x), ang = base + na * 0.35;
        g.strokeStyle = 'rgba(239,232,216,0.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(cue.x, cue.y); g.lineTo(cue.x + Math.cos(ang) * 150, cue.y + Math.sin(ang) * 150); g.stroke();
        g.strokeStyle = '#c99a5e'; g.lineWidth = 2; g.beginPath(); g.moveTo(cue.x - Math.cos(ang) * 8, cue.y - Math.sin(ang) * 8); g.lineTo(cue.x - Math.cos(ang) * 46, cue.y - Math.sin(ang) * 46); g.stroke();
        let ox = ob.x, oy = ob.y, cx2 = cue.x, cy2 = cue.y;
        if (phase === 'anim') { const u = Math.min(1, anim / 0.6); cx2 = cue.x + (ob.x - cue.x) * Math.min(1, u * 2) * 0.9; cy2 = cue.y + (ob.y - cue.y) * Math.min(1, u * 2) * 0.9; if (u > 0.5) { const v = (u - 0.5) * 2, tx = res ? pocket.x : pocket.x - 14 + aim * 30, ty = res ? pocket.y : pocket.y + (pocket.y < 50 ? 16 : -16); ox = ob.x + (tx - ob.x) * v; oy = ob.y + (ty - ob.y) * v; } }
        px.circle(g, pocket.x, pocket.y, 6, '#ffb52e'); px.circle(g, pocket.x, pocket.y, 4, '#0d0b16');
        if (!(phase === 'anim' && res && anim > 0.6)) { px.circle(g, ox, oy, 3.5, '#d1423f'); px.pix(g, ox - 1, oy - 1, '#f4a0a0'); }
        px.circle(g, cx2, cy2, 3.5, '#f4efe6');
        if (phase !== 'aim') { const cur = phase === 'power' ? (Math.sin(t * sp * 1.6 - 1.57) + 1) / 2 : pw; g.fillStyle = '#16121f'; g.fillRect(40, 104, 120, 5); g.fillStyle = '#62d68c'; g.fillRect(40 + Math.round(120 * tp) - 8, 104, 16, 5); g.fillStyle = '#efe8d8'; g.fillRect(40 + Math.round(120 * cur) - 1, 103, 2, 7); }
        T(g, 'SHOT ' + Math.min(N, shot + 1) + '/' + N, 12, 1, '#efe8d8'); if (phase === 'anim') TC(g, res ? 'POTTED' : 'RATTLED OUT', 100, 50, res ? '#62d68c' : '#ff6464', { scale: 2, shadow: '#16121f' });
      });
      setup(); ctx.el.appendChild(cv);
    }
  });

  /* ---------- golf: three holes, aim then power ---------- */
  MG.def('lz_golf', {
    name: 'Aurelia links', help: 'Space (or click) to lock direction, then again to set power. Three holes, par 3 each.',
    setup(ctx) {
      const cv = LZ.cv(220, 120, 3), g = cv.g, MAXD = 150, sp = 1.3 + ctx.level * 0.25;
      let hole = 0, strokes = 0, total = 0, phase = 'aim', t = 0, aim = 0, ball, pin, fly = null, card = [];
      const tee = () => { ball = { x: 20, y: 60 + R(40) - 20 }; pin = { x: 150 + R(55), y: 20 + R(80) }; strokes = 0; phase = 'aim'; };
      const dist = () => Math.hypot(pin.x - ball.x, pin.y - ball.y);
      const done = () => { card.push(strokes); total += strokes; hole++; ctx.stats.strokes = total; ctx.stats.card = card.slice(); ctx.setScore(K(1 - (total - hole * 2) / (hole * 4), 0, 1)); if (hole >= 3) return ctx.finish(K(1 - (total - 6) / 12, 0, 1)); tee(); };
      const go = () => {
        if (phase === 'aim') { aim = Math.sin(t * sp * 1.2); phase = 'power'; t = 0; ctx.sfx('click'); }
        else if (phase === 'power') { const pw = (Math.sin(t * sp * 1.5 - 1.57) + 1) / 2, a = Math.atan2(pin.y - ball.y, pin.x - ball.x) + aim * 0.45, d = pw * MAXD; strokes++; fly = { x0: ball.x, y0: ball.y, x1: K(ball.x + Math.cos(a) * d, 4, 216), y1: K(ball.y + Math.sin(a) * d, 4, 116), u: 0 }; phase = 'fly'; ctx.sfx('swing'); }
      };
      ctx.onKey((k) => { if (k === ' ' || k === 'enter') go(); }); cv.addEventListener('mousedown', go);
      ctx.onTick((dt) => {
        t += dt;
        if (phase === 'fly') { fly.u += dt * 1.6; const u = Math.min(1, fly.u); ball.x = fly.x0 + (fly.x1 - fly.x0) * u; ball.y = fly.y0 + (fly.y1 - fly.y0) * u; if (u >= 1) { const d = dist(); if (d < 7) { ctx.sfx('good'); ctx.flash('good'); done(); } else if (d < 22) { strokes++; ctx.sfx('good'); done(); } else if (strokes >= 7) done(); else { phase = 'aim'; t = Math.random() * 3; } } }
        g.fillStyle = '#4f9647'; g.fillRect(0, 0, 220, 120); px.speckle(g, 0, 0, 220, 120, '#3f7d3d', 0.08, 5 + hole);
        g.fillStyle = '#7dbf5e'; px.ellipse(g, 110, 60, 104, 40, '#66ad53'); px.ellipse(g, pin.x, pin.y, 24, 18, '#8fd06a'); px.ellipse(g, 70 + hole * 20, 100 - hole * 30, 14, 8, '#dcc591');
        g.fillStyle = '#16121f'; g.fillRect(Math.round(pin.x) - 1, Math.round(pin.y) - 1, 3, 2); g.fillStyle = '#efe8d8'; g.fillRect(Math.round(pin.x), Math.round(pin.y) - 14, 1, 14); g.fillStyle = '#d1423f'; g.fillRect(Math.round(pin.x) + 1, Math.round(pin.y) - 14, 6, 4);
        if (phase !== 'fly') { const na = phase === 'aim' ? Math.sin(t * sp * 1.2) : aim, a = Math.atan2(pin.y - ball.y, pin.x - ball.x) + na * 0.45; g.strokeStyle = 'rgba(244,239,230,0.8)'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(ball.x, ball.y); g.lineTo(ball.x + Math.cos(a) * 60, ball.y + Math.sin(a) * 60); g.stroke(); g.setLineDash([]); }
        const arc = phase === 'fly' ? Math.sin(Math.min(1, fly.u) * 3.1416) * 14 : 0; g.fillStyle = 'rgba(14,10,26,0.3)'; g.fillRect(Math.round(ball.x) - 1, Math.round(ball.y), 3, 1); g.fillStyle = '#ffffff'; g.fillRect(Math.round(ball.x) - 1, Math.round(ball.y - arc) - 2, 3, 3);
        if (phase === 'power') { const cur = (Math.sin(t * sp * 1.5 - 1.57) + 1) / 2, want = Math.min(1, dist() / MAXD); g.fillStyle = '#16121f'; g.fillRect(50, 112, 120, 5); g.fillStyle = '#62d68c'; g.fillRect(50 + Math.round(120 * want) - 6, 112, 12, 5); g.fillStyle = '#efe8d8'; g.fillRect(50 + Math.round(120 * cur) - 1, 111, 2, 7); }
        T(g, 'HOLE ' + (hole + 1) + '  STROKE ' + (strokes + (phase === 'fly' ? 0 : 1)) + '  ' + Math.round(dist() * 1.2) + ' YD', 4, 3, '#16121f'); if (card.length) T(g, 'CARD ' + card.join(' '), 150, 3, '#16121f');
      });
      tee(); ctx.el.appendChild(cv);
    }
  });

  /* ---------- claw machine ---------- */
  MG.def('lz_claw', {
    name: 'Claw machine', help: 'Line the claw up with ←/→ (or A/D) and drop it with Space. One drop.',
    setup(ctx) {
      const cv = LZ.cv(140, 110, 3), g = cv.g, hk = held(ctx), caps = [], cols = ['#d1423f', '#3f74c9', '#f6d960', '#4f9a52', '#e56aa8', '#7a4fb8'];
      for (let i = 0; i < 6; i++) caps.push({ x: 20 + i * 20 + R(8) - 4, c: cols[i], got: false });
      let x = 20, y = 14, phase = 'move', grab = null, drift = 28 + ctx.level * 8, dir = 1;
      const drop = () => { if (phase === 'move') { phase = 'down'; ctx.sfx('click'); } };
      ctx.onKey((k) => { if (k === ' ' || k === 'enter') drop(); }); cv.addEventListener('mousedown', drop);
      ctx.onTick((dt) => {
        if (phase === 'move') { if (hk.left()) x -= 46 * dt; else if (hk.right()) x += 46 * dt; else { x += dir * drift * dt * 0.35; } if (x < 14) { x = 14; dir = 1; } if (x > 126) { x = 126; dir = -1; } if (ctx.timeLeft < 1.5) drop(); }
        else if (phase === 'down') { y += 70 * dt; if (y >= 80) { y = 80; const c = caps.find((q) => Math.abs(q.x - x) < 5.5); if (c && Math.random() < 0.72) { grab = c; c.got = true; ctx.sfx('good'); } else ctx.sfx('error'); phase = 'up'; } }
        else if (phase === 'up') { y -= 50 * dt; if (y <= 14) { y = 14; ctx.stats.won = !!grab; return ctx.finish(grab ? 1 : 0); } }
        g.fillStyle = '#2a2450'; g.fillRect(0, 0, 140, 110); g.fillStyle = '#9fd0ff'; g.globalAlpha = 0.12; g.fillRect(6, 6, 128, 92); g.globalAlpha = 1; px.frame(g, 5, 5, 130, 94, '#3ff0ff'); g.fillStyle = '#ff4fa3'; g.fillRect(5, 99, 130, 11);
        TC(g, 'GRAB-A-PRIZE', 70, 102, '#16121f');
        for (const c of caps) { if (c.got) continue; px.circle(g, c.x, 90, 6, c.c); px.rect(g, c.x - 6, 89, 12, 2, '#f4efe6'); px.pix(g, c.x - 2, 86, '#ffffff'); }
        g.fillStyle = '#c9d0d8'; g.fillRect(Math.round(x), 6, 1, Math.round(y) - 6); g.fillRect(Math.round(x) - 5, Math.round(y), 11, 2); g.fillRect(Math.round(x) - 5, Math.round(y) + 2, 2, 6); g.fillRect(Math.round(x) + 4, Math.round(y) + 2, 2, 6);
        if (grab) { px.circle(g, x, y + 8, 6, grab.c); px.rect(g, x - 6, y + 7, 12, 2, '#f4efe6'); }
      });
      ctx.el.appendChild(cv);
    }
  });

  /* ---------- arcade cabinets ---------- */
  const W = 160, H = 120;
  function cab(ctx, target) {
    const cv = LZ.cv(W, H, 3); ctx.el.appendChild(cv); ctx.stats.points = 0;
    /* a beat to find the keys before the cabinet starts */
    let ready = 1.3; const tick0 = ctx.onTick;
    ctx.onTick = (fn) => tick0((dt) => { if (ready > 0) { ready -= dt; fn(0); px.textC(cv.g, 'READY', W / 2, H / 2 - 5, '#ffb52e', { scale: 2, shadow: '#16121f' }); } else fn(dt); });
    const api = { g: cv.g, hk: held(ctx), pts: 0, add(n) { api.pts += n; ctx.stats.points = api.pts; ctx.setScore(Math.min(1, api.pts / target)); }, over() { ctx.stats.over = true; ctx.finish(); },
      hud(lives) { px.text(api.g, String(api.pts), 3, 2, '#efe8d8'); if (lives != null) for (let i = 0; i < lives; i++) px.text(api.g, '♥', W - 6 - i * 5, 2, '#ff6464'); } };
    return api;
  }
  LZ.ARCADE = [{ type: 'lz_arc0', name: 'Brick Harbor', target: 500, per: 25 }, { type: 'lz_arc1', name: 'Rush Hour', target: 400, per: 20 }, { type: 'lz_arc2', name: 'Neon Eel', target: 150, per: 8 }, { type: 'lz_arc3', name: 'Gull Invaders', target: 400, per: 20 }, { type: 'lz_arc4', name: 'Heron Pinball', target: 1500, per: 75 }];

  MG.def('lz_arc0', { name: 'Brick Harbor', help: '←/→ or A/D move the paddle. Three balls.', setup(ctx) {
    const a = cab(ctx, 500), g = a.g, COL = ['#d1423f', '#e2803a', '#f6d960', '#4f9a52', '#3f74c9'];
    let px0 = 80, ball, lives = 3, bricks = [], wave = 0;
    const wall = () => { bricks = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 10; i++) bricks.push({ x: 5 + i * 15, y: 14 + j * 7, c: COL[j], on: true }); wave++; };
    const serve = () => { ball = { x: px0, y: H - 14, vx: (Math.random() < 0.5 ? -1 : 1) * 50, vy: -(70 + wave * 10 + ctx.level * 6) }; };
    wall(); serve();
    ctx.onTick((dt) => {
      if (a.hk.left()) px0 -= 130 * dt; if (a.hk.right()) px0 += 130 * dt; px0 = K(px0, 14, W - 14);
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      if (ball.x < 2) { ball.x = 2; ball.vx = Math.abs(ball.vx); } if (ball.x > W - 2) { ball.x = W - 2; ball.vx = -Math.abs(ball.vx); } if (ball.y < 10) { ball.y = 10; ball.vy = Math.abs(ball.vy); }
      if (ball.vy > 0 && ball.y > H - 10 && ball.y < H - 5 && Math.abs(ball.x - px0) < 16) { ball.vy = -Math.abs(ball.vy) * 1.02; ball.vx = (ball.x - px0) * 7; ctx.sfx('tick'); }
      if (ball.y > H + 4) { lives--; ctx.sfx('error'); if (lives <= 0) return a.over(); serve(); }
      for (const b of bricks) if (b.on && ball.x > b.x - 1 && ball.x < b.x + 14 && ball.y > b.y - 1 && ball.y < b.y + 6) { b.on = false; ball.vy = -ball.vy; a.add(10); ctx.sfx('blip'); break; }
      if (!bricks.some((b) => b.on)) { wall(); a.add(50); }
      g.fillStyle = '#0d1a2e'; g.fillRect(0, 0, W, H); for (const b of bricks) if (b.on) { g.fillStyle = b.c; g.fillRect(b.x, b.y, 13, 5); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(b.x, b.y, 13, 1); }
      g.fillStyle = '#efe8d8'; g.fillRect(Math.round(px0) - 14, H - 8, 28, 3); g.fillStyle = '#3ff0ff'; g.fillRect(Math.round(ball.x) - 1, Math.round(ball.y) - 1, 3, 3); a.hud(lives);
    });
  } });

  MG.def('lz_arc1', { name: 'Rush Hour', help: '←/→ to change lanes. Do not hit anything.', setup(ctx) {
    const a = cab(ctx, 400), g = a.g, LX = [52, 80, 108]; let ln = 1, cars = [], sp = 70 + ctx.level * 8, spawn = 0.5, dist = 0, t = 0;
    ctx.onKey((k) => { if (k === 'arrowleft' || k === 'a') ln = Math.max(0, ln - 1); if (k === 'arrowright' || k === 'd') ln = Math.min(2, ln + 1); });
    ctx.onTick((dt) => {
      t += dt; sp += dt * 4; dist += sp * dt; spawn -= dt;
      if (spawn <= 0) { const l = R(3); if (!cars.some((c) => c.y < 30)) cars.push({ l, y: -20, c: ['#d1423f', '#f6d960', '#4f9a52', '#e56aa8', '#f4efe6'][R(5)] }); else if (cars.filter((c) => c.y < 30).length < 2) cars.push({ l: (cars[cars.length - 1].l + 1 + R(2)) % 3, y: -20, c: '#e2803a' }); spawn = Math.max(0.32, 60 / sp); }
      for (const c of cars) { c.y += sp * dt * 0.8; if (!c.p && c.y > H - 10) { c.p = true; a.add(10); } if (c.l === ln && c.y > H - 40 && c.y < H - 8) { ctx.sfx('crash'); return a.over(); } }
      cars = cars.filter((c) => c.y < H + 20); if (Math.floor(dist / 100) > Math.floor((dist - sp * dt) / 100)) a.add(2);
      g.fillStyle = '#4f9647'; g.fillRect(0, 0, W, H); g.fillStyle = '#3d3c47'; g.fillRect(36, 0, 88, H); g.fillStyle = '#d6d3cc'; g.fillRect(36, 0, 2, H); g.fillRect(122, 0, 2, H);
      for (let y = -16 + (dist % 16); y < H; y += 16) { g.fillStyle = '#d9b23a'; g.fillRect(65, Math.round(y), 2, 8); g.fillRect(93, Math.round(y), 2, 8); }
      const car = (x, y, c) => { g.fillStyle = '#16121f'; g.fillRect(x - 7, y, 14, 22); g.fillStyle = c; g.fillRect(x - 6, y + 1, 12, 20); g.fillStyle = '#5d86a8'; g.fillRect(x - 5, y + 5, 10, 4); g.fillRect(x - 5, y + 14, 10, 3); };
      for (const c of cars) car(LX[c.l], Math.round(c.y), c.c); car(LX[ln], H - 30, '#3ff0ff'); a.hud();
    });
  } });

  MG.def('lz_arc2', { name: 'Neon Eel', help: 'Arrow keys or WASD. Eat, grow, do not bite the wall or yourself.', setup(ctx) {
    const a = cab(ctx, 150), g = a.g, GW = 20, GH = 13; let body = [[6, 6], [5, 6], [4, 6]], dir = [1, 0], nd = dir, food = [12, 6], acc = 0, step = 0.15 - ctx.level * 0.012;
    const place = () => { do { food = [R(GW), R(GH)]; } while (body.some((b) => b[0] === food[0] && b[1] === food[1])); };
    ctx.onKey((k) => { const m = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] }[k]; if (m && !(m[0] === -dir[0] && m[1] === -dir[1])) nd = m; });
    ctx.onTick((dt) => {
      acc += dt;
      while (acc >= step) { acc -= step; dir = nd; const hd = [body[0][0] + dir[0], body[0][1] + dir[1]]; if (hd[0] < 0 || hd[1] < 0 || hd[0] >= GW || hd[1] >= GH || body.some((b) => b[0] === hd[0] && b[1] === hd[1])) { ctx.sfx('error'); return a.over(); } body.unshift(hd); if (hd[0] === food[0] && hd[1] === food[1]) { a.add(10); ctx.sfx('blip'); step = Math.max(0.06, step * 0.97); place(); } else body.pop(); }
      g.fillStyle = '#12101c'; g.fillRect(0, 0, W, H); px.frame(g, 0, 10, W, H - 6 - 10 + 8, '#3a3452');
      g.fillStyle = '#ff4fa3'; g.fillRect(food[0] * 8 + 2, 12 + food[1] * 8 + 2, 5, 5);
      body.forEach((b, i) => { g.fillStyle = i === 0 ? '#b6ff3d' : i % 2 ? '#3ff0ff' : '#2fb8c8'; g.fillRect(b[0] * 8 + 1, 12 + b[1] * 8 + 1, 7, 7); }); a.hud();
    });
  } });

  MG.def('lz_arc3', { name: 'Gull Invaders', help: '←/→ to move, Space to throw chips at the gulls. Three lives.', setup(ctx) {
    const a = cab(ctx, 400), g = a.g; let x = 80, cd = 0, shots = [], bombs = [], gulls = [], gx = 0, gd = 1, gy = 0, lives = 3, wave = 0, t = 0;
    const spawn = () => { gulls = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) gulls.push({ i, j, on: true }); gx = 0; gy = 0; wave++; };
    spawn();
    ctx.onTick((dt) => {
      t += dt; if (a.hk.left()) x -= 95 * dt; if (a.hk.right()) x += 95 * dt; x = K(x, 8, W - 8); cd -= dt;
      if (a.hk.fire() && cd <= 0) { shots.push({ x, y: H - 14 }); cd = 0.28; ctx.sfx('blip'); }
      gx += gd * (14 + wave * 5 + ctx.level * 2) * dt; if (gx > 30) { gd = -1; gy += 5; } if (gx < -6) { gd = 1; gy += 5; }
      for (const s of shots) s.y -= 150 * dt; for (const b of bombs) b.y += 60 * dt;
      const live = gulls.filter((q) => q.on);
      if (live.length && Math.random() < dt * (0.6 + wave * 0.25)) { const q = live[R(live.length)]; bombs.push({ x: 14 + q.i * 16 + gx + 5, y: 18 + q.j * 12 + gy + 6 }); }
      for (const q of live) { const qx = 14 + q.i * 16 + gx, qy = 18 + q.j * 12 + gy; for (const s of shots) if (!s.dead && s.x > qx - 1 && s.x < qx + 11 && s.y > qy && s.y < qy + 8) { q.on = false; s.dead = true; a.add(10); ctx.sfx('hit'); } if (qy > H - 22) { ctx.sfx('error'); return a.over(); } }
      for (const b of bombs) if (!b.dead && Math.abs(b.x - x) < 7 && b.y > H - 14 && b.y < H - 4) { b.dead = true; lives--; ctx.sfx('hurt'); ctx.flash('bad'); if (lives <= 0) return a.over(); }
      shots = shots.filter((s) => !s.dead && s.y > 8); bombs = bombs.filter((b) => !b.dead && b.y < H);
      if (!gulls.some((q) => q.on)) { a.add(40); spawn(); }
      g.fillStyle = '#1b2a4a'; g.fillRect(0, 0, W, H); g.fillStyle = '#23608f'; g.fillRect(0, H - 4, W, 4);
      for (const q of gulls) if (q.on) { const qx = Math.round(14 + q.i * 16 + gx), qy = Math.round(18 + q.j * 12 + gy), fl = Math.floor(t * 4 + q.i) % 2; g.fillStyle = '#f4efe6'; g.fillRect(qx + 3, qy + 3, 5, 3); g.fillRect(qx, qy + (fl ? 1 : 4), 4, 2); g.fillRect(qx + 7, qy + (fl ? 1 : 4), 4, 2); g.fillStyle = '#f0b443'; g.fillRect(qx + 5, qy + 6, 1, 1); }
      g.fillStyle = '#f6d960'; for (const s of shots) g.fillRect(Math.round(s.x), Math.round(s.y), 1, 4); g.fillStyle = '#e3d9c6'; for (const b of bombs) g.fillRect(Math.round(b.x), Math.round(b.y), 2, 3);
      g.fillStyle = '#d1423f'; g.fillRect(Math.round(x) - 6, H - 10, 12, 5); g.fillStyle = '#efe8d8'; g.fillRect(Math.round(x) - 1, H - 13, 2, 3); a.hud(lives);
    });
  } });

  MG.def('lz_arc4', { name: 'Heron Pinball', help: 'Left flipper: ← or A. Right flipper: → or D. Three balls.', setup(ctx) {
    const a = cab(ctx, 1500), g = a.g, X0 = 40, X1 = 120, bump = [[62, 34], [98, 34], [80, 56], [58, 70], [102, 70]]; let b, lives = 3, fl = [0, 0], t = 0;
    const serve = () => { b = { x: 76 + R(8), y: 14, vx: (Math.random() - 0.5) * 60, vy: 20 }; };
    serve();
    ctx.onKey((k) => { if (k === 'arrowleft' || k === 'a') { fl[0] = 0.16; ctx.sfx('tick'); } if (k === 'arrowright' || k === 'd') { fl[1] = 0.16; ctx.sfx('tick'); } });
    ctx.onTick((dt) => {
      t += dt; fl[0] -= dt; fl[1] -= dt; b.vy += 150 * dt; b.vx *= 1 - 0.1 * dt; const sp = Math.hypot(b.vx, b.vy); if (sp > 230) { b.vx *= 230 / sp; b.vy *= 230 / sp; }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < X0 + 3) { b.x = X0 + 3; b.vx = Math.abs(b.vx) * 0.85; } if (b.x > X1 - 3) { b.x = X1 - 3; b.vx = -Math.abs(b.vx) * 0.85; } if (b.y < 11) { b.y = 11; b.vy = Math.abs(b.vy) * 0.85; }
      for (const p of bump) { const dx = b.x - p[0], dy = b.y - p[1], d = Math.hypot(dx, dy); if (d < 8) { const n = d || 1; b.vx = (dx / n) * 150; b.vy = (dy / n) * 150; b.x = p[0] + (dx / n) * 8.5; b.y = p[1] + (dy / n) * 8.5; a.add(50); p[2] = 0.12; ctx.sfx('blip'); } if (p[2] > 0) p[2] -= dt; }
      /* slanted lower walls feed the flippers */
      if (b.y > 84 && b.y < 104) { const lw = X0 + (b.y - 84) * 0.9, rw = X1 - (b.y - 84) * 0.9; if (b.x < lw + 2) { b.x = lw + 2; b.vx = Math.abs(b.vx) * 0.5 + 25; } if (b.x > rw - 2) { b.x = rw - 2; b.vx = -Math.abs(b.vx) * 0.5 - 25; } }
      /* flippers span 58..76 (left) and 84..102 (right) at y~104 */
      if (b.vy > 0 && b.y > 101 && b.y < 108) {
        const onL = b.x >= 56 && b.x <= 77, onR = b.x >= 83 && b.x <= 104;
        if (onL || onR) { const i = onL ? 0 : 1; if (fl[i] > 0) { b.vy = -(170 + Math.random() * 40); b.vx = (onL ? 1 : -1) * (20 + Math.random() * 70) * (Math.random() < 0.25 ? -1 : 1); a.add(5); ctx.sfx('click'); } else { b.y = 101; b.vy = 0; b.vx += (onL ? 1 : -1) * 90 * dt * 4; } }
      }
      if (b.y > H + 6) { lives--; ctx.sfx('error'); if (lives <= 0) return a.over(); serve(); }
      g.fillStyle = '#12101c'; g.fillRect(0, 0, W, H); g.fillStyle = '#2a1a4a'; g.fillRect(X0, 8, X1 - X0, H - 8); px.frame(g, X0 - 1, 7, X1 - X0 + 2, H, '#e8b830');
      g.fillStyle = '#e8b830'; for (let y = 84; y < 104; y++) { g.fillRect(Math.round(X0 + (y - 84) * 0.9), y, 2, 1); g.fillRect(Math.round(X1 - (y - 84) * 0.9) - 2, y, 2, 1); }
      for (const p of bump) { px.circle(g, p[0], p[1], 6, p[2] > 0 ? '#ffffff' : '#ff4fa3'); px.circle(g, p[0], p[1], 3, p[2] > 0 ? '#ffb52e' : '#3ff0ff'); }
      g.strokeStyle = '#efe8d8'; g.lineWidth = 3; g.beginPath(); g.moveTo(58, 104); g.lineTo(76, fl[0] > 0 ? 100 : 108); g.moveTo(102, 104); g.lineTo(84, fl[1] > 0 ? 100 : 108); g.stroke();
      px.circle(g, b.x, b.y, 2.5, '#c9d0d8'); px.pix(g, b.x - 1, b.y - 1, '#ffffff'); px.textC(g, 'HERON', 80, 12, '#e8b830'); a.hud(lives);
      px.text(g, 'A', 44, 110, '#6c6585'); px.text(g, 'D', 113, 110, '#6c6585');
    });
  } });
})();

/* ===================================================================================================
   Part 3: the desks and fixtures that use the games above — arcade, bars, cinema, gigs, country club, auctions. */
(function () {
  'use strict';
  const HC = window.HC, h = HC.h, $ = HC.money, LZ = HC.lz, world = HC.world;
  const S = () => HC.state, P = () => HC.state.player, PL = HC.player, SV = HC.services;
  const price = (n) => SV.price(n), toast = (t, k) => HC.ui.toast(t, k), sfx = LZ.sfx, R = (n) => Math.floor(Math.random() * n);
  const F = () => HC.data.flavor || {};
  const sv = () => S().svc;
  const tired = (min) => { if (P().needs.energy < min) { toast('You are too tired for that.', 'bad'); return true; } return false; };
  const icon = (id, s) => { try { return HC.art.itemIcon ? HC.icon(HC.art.itemIcon(id), s || 2) : null; } catch (e) { return null; } };

  /* ---------- arcade ---------- */
  const arc = () => { const st = S(); return (st.arcade = st.arcade || { tokens: 0, tickets: 0, hi: {} }); };
  function buyTokens(then) {
    HC.ui.choose('Tokens', [[4, 2], [12, 5], [30, 10]].map((o) => ({ label: o[0] + ' tokens', sub: 'Arcadia brass, slightly sticky', right: $(price(o[1]), 'cents'), onPick: () => { const r = HC.bank.pay(price(o[1]), { desc: 'Pixel Palace tokens', cat: 'fun' }); if (!r.ok) return toast('Not enough for tokens.', 'bad'); arc().tokens += o[0]; sfx('coin'); if (then) then(); } })), { sub: 'You have ' + arc().tokens + ' tokens and ' + arc().tickets + ' tickets.' });
  }
  HC.svc.arcade = function (spot) {
    const a = arc(), G = LZ.ARCADE[(spot.game | 0) % LZ.ARCADE.length];
    if (a.tokens < 1) return buyTokens(() => HC.svc.arcade(spot));
    a.tokens--; sfx('coin');
    HC.minigames.start(G.type, { title: G.name + '  ·  high score ' + (a.hi[G.type] || 0), level: 2, secs: 150, quitLabel: 'Walk away' }, (res) => {
      const pts = res.stats.points | 0, tk = Math.floor(pts / G.per), best = pts > (a.hi[G.type] || 0);
      if (best) a.hi[G.type] = pts; a.tickets += tk; HC.stat('arcadePlays'); HC.time.skip(8);
      PL.applyEffects({ fun: 6 + 12 * res.score, stress: -4, energy: -2 });
      HC.ui.modal({ title: G.name, sub: best ? 'New high score!' : 'High score ' + (a.hi[G.type] || 0).toLocaleString(), body: [h('div.lz-big', pts.toLocaleString()), h('div.center.mut', '+' + tk + ' tickets · ' + a.tickets + ' total · ' + a.tokens + ' tokens left')], buttons: [{ label: 'Enough', cls: 'ghost' }, { label: 'One more go', cls: 'pri', onClick: () => setTimeout(() => HC.svc.arcade(spot), 50) }] });
      if (best) sfx('levelup');
    });
  };
  function cheapPrize(max) { let pool = []; try { pool = HC.catalog.search('', { maxPrice: max, minPrice: 3, legal: true }).filter((p) => (p.cat === 'collectible' || p.cat === 'gift' || /toy|plush|card|figure/.test(p.sub + ' ' + p.name.toLowerCase())) && !p.furn); } catch (e) { pool = []; } return pool; }
  HC.svc.claw = function () {
    const a = arc(); if (a.tokens < 2) return buyTokens(() => HC.svc.claw());
    a.tokens -= 2; sfx('coin');
    HC.minigames.start('lz_claw', { title: 'Claw machine', level: 2, secs: 18, quitLabel: 'Give up' }, (res) => {
      HC.time.skip(3); PL.need('fun', 4);
      if (!(res.stats.won || res.score >= 1)) return toast('The claw opens at the last second. It always does.');
      const pool = cheapPrize(45); if (!pool.length) { a.tickets += 30; return toast('The capsule holds 30 prize tickets.', 'good'); }
      const p = pool[R(pool.length)]; HC.inv.add(p.id, 1); sfx('levelup'); toast('You won ' + p.name + '!', 'good'); HC.stat('clawWins');
    });
  };
  HC.svc.prizes = function () {
    const a = arc(), rng = HC.RNG(HC.time.week * 97 + 5), pool = cheapPrize(170); rng.shuffle(pool);
    const list = pool.slice(0, 8).sort((x, y) => x.price - y.price), body = h('div.col');
    const draw = () => {
      body.textContent = '';
      body.appendChild(h('div.row.sb', [h('span', [h('b.acc', a.tickets + ' tickets'), ' · ' + a.tokens + ' tokens']), h('button.btn.sm', { onclick: () => buyTokens(draw) }, 'Buy tokens')]));
      body.appendChild(h('div.list', list.length ? list.map((p) => { const c = Math.ceil(p.price * 6); return h('div.li', [icon(p.id), h('div.grow', [h('div.t', p.name), h('div.s', (HC.catalog.brandName ? HC.catalog.brandName(p.brand) : '') || p.cat)]), h('button.btn.sm' + (a.tickets >= c ? '.pri' : ''), { disabled: a.tickets < c, onclick: () => { a.tickets -= c; HC.inv.add(p.id, 1); sfx('good'); toast('Prize claimed: ' + p.name, 'good'); draw(); } }, c + ' tickets')]); }) : [h('div.empty', 'The shelf is being restocked.')]));
      const hs = LZ.ARCADE.map((g) => h('div.kv', [h('span', g.name), h('span', String(a.hi[g.type] || 0))])); body.appendChild(h('div.card', [h('div.cap', 'Your high scores')].concat(hs)));
    };
    HC.ui.modal({ title: 'Prize counter', sub: 'Pixel Palace · new prizes every Monday', body, buttons: [{ label: 'Done', cls: 'pri' }] }); draw();
  };

  /* ---------- cinema + gigs ---------- */
  HC.svc.movie = function (spot) {
    const mv = F().movies || [], wk = HC.time.week, fee = price(spot.fee || 14);
    if (!mv.length) return toast('The projector is broken tonight.');
    const films = [0, 1, 2].map((i) => mv[(wk * 3 + i) % mv.length]);
    let partner = null; try { partner = HC.npc && HC.npc.partner && HC.npc.partner(); } catch (e) { partner = null; }
    HC.ui.choose('Starlight Cinema — now showing', films.map((f) => ({ label: f.title, sub: HC.cap(f.genre) + ' · ' + f.blurb, right: $(fee), onPick: () => {
      const go = (withDate) => { if (SV.activity({ kind: 'movie', title: f.title, sub: 'Starlight Cinema · ' + f.genre, mins: 125, cost: fee * (withDate ? 2 : 1), cat: 'fun', desc: 'Starlight Cinema — ' + f.title, effects: { fun: withDate ? 34 : 28, stress: -14, energy: -4, hunger: -4 }, scene: 'movie', text: f.blurb + (withDate ? ' ' + partner.name.split(' ')[0] + ' steals most of your popcorn.' : ' The credits roll and nobody moves for a second.') })) { HC.stat('movies'); if (withDate && HC.npc.addRel) HC.npc.addRel(partner.id, 6, 'movie date'); } };
      if (partner) HC.ui.choose('Two tickets?', [{ label: 'Bring ' + partner.name.split(' ')[0], sub: 'Two seats, one popcorn', right: $(fee * 2), onPick: () => go(true) }, { label: 'Go alone', right: $(fee), onPick: () => go(false) }]); else go(false);
    } })), { sub: 'New programme every Monday' });
  };
  HC.svc.gig = function (spot) {
    const bands = F().bands || ['The Night Ferry'], band = bands[(HC.time.day * 13 + 5) % bands.length], hr = HC.time.hour, fee = price(spot.fee || 25);
    if (hr < 19 && hr >= 3) return toast('Soundcheck. Doors at 7 PM — tonight: ' + band + '.');
    const blurb = F().gigs && HC.text ? HC.text.fill(F().gigs[HC.time.day % F().gigs.length], { band, venue: 'The Foghorn' }) : band + ' play The Foghorn tonight.';
    HC.ui.confirm('The Foghorn — tonight', blurb + '<br><span class="mut sm">Cover ' + $(fee) + ' · about two and a half hours</span>', () => { if (tired(12)) return; if (SV.activity({ kind: 'gig', title: band, sub: 'Live at The Foghorn', mins: 150, cost: fee, cat: 'fun', desc: 'The Foghorn — ' + band, effects: { fun: 34, stress: -12, energy: -12, hygiene: -6 }, scene: 'gig', text: 'Third song in, the room becomes one animal. Your ears will ring until Tuesday.' })) HC.stat('gigs'); }, 'Pay the cover');
  };

  /* ---------- bar games ---------- */
  HC.svc.dance = function () {
    if (tired(14)) return;
    HC.minigames.start('lz_dance', { title: 'The floor at VOLT', level: HC.clamp(1 + Math.floor(PL.level('fitness') / 3) + (HC.time.day % 2), 1, 5), secs: 45 }, (res) => {
      const s = res.score; let met = 0;
      try { if (HC.npc && HC.npc.near && HC.npc.addRel) { const sp = P(); for (const a of HC.npc.near(sp.x, sp.y, 130).slice(0, 3)) { const id = a.res ? a.res.id : a.id; if (id != null && s > 0.4) { HC.npc.addRel(id, Math.round(1 + 3 * s), 'danced'); met++; } } } } catch (e) { met = 0; }
      SV.activity({ kind: 'dance', title: s > 0.75 ? 'You owned the floor' : s > 0.4 ? 'A decent set' : 'Two left feet', sub: 'VOLT', mins: 40, effects: { fun: 12 + 26 * s, energy: -14, stress: -10 * s - 2, hygiene: -8 }, skill: { fitness: 8, charisma: Math.round(12 * s) }, scene: null, text: (s > 0.75 ? 'A circle opens up around you. Someone films it.' : s > 0.4 ? 'You found the beat about half the time, which is the club average.' : 'You apologise to four separate people.') + (met ? ' A few faces will remember you.' : '') });
    });
  };
  HC.svc.jukebox = function () {
    const st = (HC.audio && HC.audio.musicStyles ? HC.audio.musicStyles : ['jazz', 'rock']).filter((x) => x !== 'title' && x !== 'radio_talk'), c = price(0.5);
    HC.ui.choose('Jukebox', st.map((x) => ({ label: HC.cap(x), sub: world.cur.music === x ? 'Playing now' : 'One coin', right: $(c, 'cents'), onPick: () => { const r = HC.bank.pay(c, { desc: 'Jukebox', cat: 'fun' }); if (!r.ok) return toast('It only takes coins.', 'bad'); world.cur.music = x; HC.audio && HC.audio.music && HC.audio.music(x); sfx('coin'); PL.need('fun', 2); toast('The needle drops: ' + x + '.'); } })).concat([{ label: 'Pull the plug', sub: 'Silence, briefly', onPick: () => { world.cur.music = null; HC.audio && HC.audio.music && HC.audio.music(null); } }]), { sub: 'Wurlitzer-ish. Half the buttons stick.' });
  };
  HC.svc.pool = function () {
    const names = ['Slow Eddie', 'Marguerite', 'a dock worker called Bas', 'Nine-Ball Ruth', 'the off-duty bartender'], opp = names[(HC.time.day + (P().x | 0)) % names.length];
    HC.ui.choose('Rack ’em', [0, 5, 20, 50, 200].map((w) => ({ label: w ? 'Play for ' + $(price(w)) : 'Friendly game', sub: w >= 50 ? 'The sharks wake up at this price' : 'Best of six shots', disabled: w > 0 && !HC.bank.canAfford(price(w)), onPick: () => {
      const stake = w ? price(w) : 0, lvl = w >= 200 ? 5 : w >= 50 ? 4 : w >= 20 ? 3 : 2;
      if (stake) { const r = HC.bank.pay(stake, { desc: 'Pool wager vs ' + opp, cat: 'fun' }); if (!r.ok) return toast('Money on the rail first.', 'bad'); }
      HC.minigames.start('lz_pool', { title: 'Pool vs ' + opp, level: lvl, secs: 70 }, (res) => {
        const mine = res.stats.hits | 0; let theirs = 0; for (let i = 0; i < 6; i++) if (Math.random() < 0.38 + lvl * 0.075) theirs++;
        const win = mine > theirs, tie = mine === theirs;
        if (stake && win) HC.bank.earn(stake * 2, { desc: 'Pool winnings', cat: 'other', to: 'cash' }); else if (stake && tie) HC.bank.earn(stake, { desc: 'Pool wager returned', cat: 'other', to: 'cash' });
        SV.activity({ kind: 'pool', title: win ? 'You win, ' + mine + '–' + theirs : tie ? 'Dead level, ' + mine + '–' + theirs : opp + ' wins, ' + theirs + '–' + mine, sub: stake ? (win ? 'You pocket ' + $(stake) : tie ? 'Stakes returned' : 'You lose ' + $(stake)) : 'No money changed hands', mins: 25, effects: { fun: win ? 14 : 8, stress: win ? -8 : -2 }, skill: { charisma: 4 }, text: win ? 'The table goes quiet. Someone buys you a drink you did not ask for.' : tie ? 'You both pretend that was the plan.' : '"Good game," says ' + opp + ', already chalking for the next mark.' });
        HC.stat(win ? 'poolWins' : 'poolGames');
      });
    } })), { sub: 'Tonight’s opponent: ' + opp });
  };
  function mic(kind) {
    const kar = kind === 'karaoke', c = kar ? price(5) : 0;
    if (tired(10)) return;
    if (c) { const r = HC.bank.pay(c, { desc: 'Karaoke — one song', cat: 'fun' }); if (!r.ok) return toast('Songs are ' + $(c) + ' each.', 'bad'); }
    const words = kar ? ['LA', 'OOH', 'TONIGHT', 'HARBOUR', 'LIGHTS', 'BABY', 'DON\'T', 'GO', 'YEAH'] : ['SO', 'MY', 'LANDLORD', 'SAYS', '...', 'RENT', 'IS', 'A', 'VIBE', 'PAUSE', 'ANYWAY'];
    HC.minigames.start('lz_sing', { title: kar ? 'Kiss-Kiss Karaoke' : 'Open mic at The Laugh Track', level: HC.clamp(2 + (HC.time.day % 3), 1, 5), secs: 32, words }, (res) => {
      const s = res.score; let tip = 0; if (!kar && s > 0.8) { tip = 5 + R(21); HC.bank.earn(tip, { desc: 'Tip jar — open mic', cat: 'tips', to: 'cash' }); }
      SV.activity({ kind, title: s > 0.8 ? 'The room loved it' : s > 0.5 ? 'Polite applause' : 'A long three minutes', sub: kar ? 'Kiss-Kiss Karaoke' : 'The Laugh Track', mins: 20, effects: { fun: 10 + 20 * s, stress: s > 0.5 ? -8 : 6, energy: -5 }, skill: { charisma: Math.round((kar ? 10 : 15) + (kar ? 25 : 30) * s) }, text: (kar ? (s > 0.8 ? 'You hit the high note. A stranger hugs you.' : s > 0.5 ? 'Pitchy in the bridge, but you sold it.' : 'The screen said "TRY AGAIN" in six languages.') : (s > 0.8 ? 'The landlord bit kills. Somebody actually slaps the table.' : s > 0.5 ? 'Two real laughs and a cough. You will take it.' : 'You can hear the ice machine. The whole time.')) + (tip ? ' The tip jar comes to ' + $(tip) + '.' : '') });
    });
  }
  HC.svc.karaoke = () => mic('karaoke'); HC.svc.openmic = () => mic('openmic');

  /* ---------- Aurelia Country Club ---------- */
  HC.svc.clubdesk = function () {
    const v = sv(), nw = (() => { try { return HC.bank.netWorth().total; } catch (e) { return 0; } })(), ok = nw >= 250000 || v.clubInvite, join = price(5000), dues = price(450);
    if (v.club) return HC.ui.choose('Aurelia Country Club', [{ label: 'Member in good standing', sub: 'Dues ' + $(dues) + ' a week, billed Mondays', disabled: true }, { label: 'Resign membership', sub: 'The joining fee is not refunded', onPick: () => HC.ui.confirm('Resign?', 'You would have to pay the joining fee again to return.', () => { v.club = false; toast('Your locker has been cleared.'); }, 'Resign', 'bad') }], { sub: 'The links are through the glass door. The Nineteenth is open to members.' });
    HC.ui.modal({ title: 'Aurelia Country Club', sub: 'Membership enquiries', body: [h('div', { style: { lineHeight: '1.5' } }, ok ? 'The secretary has reviewed your standing and would be delighted to welcome you.' : 'The secretary smiles the way a door closes. Membership is offered to residents of standing — a net worth of $250,000 — or by a member’s invitation.'), h('div.card', [h('div.kv', [h('span', 'Your net worth'), h('span.' + (ok ? 'pos' : 'neg'), $(nw))]), h('div.kv', [h('span', 'Joining fee'), h('span', $(join))]), h('div.kv', [h('span', 'Weekly dues'), h('span', $(dues))])]), h('div.sm.mut', 'Members play the links, dine at The Nineteenth and meet the people who own the skyline.')], buttons: [{ label: 'Perhaps later', cls: 'ghost' }, { label: 'Join · ' + $(join), cls: 'pri', disabled: !ok, onClick: () => { const r = HC.bank.pay(join, { desc: 'Aurelia Country Club — joining fee', cat: 'fun' }); if (!r.ok) return toast('The payment did not clear. How awkward.', 'bad'); v.club = true; HC.stat('clubJoined'); sfx('levelup'); HC.bus.emit('purchaseBig', { name: 'Aurelia Country Club membership', price: join }); toast('Welcome to the club. Jackets after six.', 'good'); } }] });
  };
  HC.svc.golf = function () {
    if (!sv().club) return toast('Members and their guests only. Enquire at the desk.', 'bad');
    const hr = HC.time.hour; if (hr < 7 || hr > 18.5) return toast('The course is open from 7 until dusk.');
    if (tired(16)) return;
    HC.minigames.start('lz_golf', { title: 'Aurelia links — three holes', level: 2, secs: 140 }, (res) => {
      const s = res.score, card = (res.stats.card || []).join(' · '); let who = '';
      try { if (HC.npc && HC.npc.residents && HC.npc.addRel) { const rich = HC.npc.residents.filter((r) => r.wealth >= 4); for (let i = 0; i < 2 && rich.length; i++) { const r = rich[R(rich.length)]; HC.npc.addRel(r.id, 3 + Math.round(2 * s), 'golf'); if (!who) who = r.name; } } } catch (e) { who = ''; }
      SV.activity({ kind: 'golf', title: (res.stats.strokes || 'No') + ' strokes over ' + ((res.stats.card || []).length === 3 ? 'three holes' : (res.stats.card || []).length + ' of three holes'), sub: 'Aurelia Country Club' + (card ? ' · card ' + card : ''), mins: 180, effects: { stress: -20 - 25 * s, fun: 18 + 16 * s, energy: -14, hunger: -8 }, skill: { fitness: 12, charisma: 6 }, scene: 'golf', text: (s > 0.75 ? 'Under par. The caddie pretends not to be impressed.' : s > 0.45 ? 'Respectable. You lost one ball to the hedge and blamed the wind.' : 'The sand trap knows your name now.') + (who ? ' You played through with ' + who + ' and talked about nothing, which is how deals start.' : '') });
      HC.stat('golfRounds');
    });
  };

  /* ---------- Hallam's Auctions ---------- */
  const AUC = [2, 5];                                    // Wednesday and Saturday, 6-9 PM
  const nextAuc = (d) => { for (let i = 0; i < 8; i++) if (AUC.includes((d + i) % 7)) return d + i; return d; };
  const estOf = (p) => Math.round(Math.max(HC.catalog.value(p.id, 100), p.price * 0.6));
  function lotsFor(day) {
    const rng = HC.RNG(day * 7919 + 13), ok = { watch: 1, jewelry: 1, collectible: 1, decor: 1, furniture: 1, accessory: 1 };
    let pool = HC.catalog.all().filter((p) => p.price >= 1500 && ok[p.cat] && !p.contraband && !p.weapon && (p.rarity === 'rare' || p.rarity === 'epic' || p.rarity === 'legendary'));
    rng.shuffle(pool); pool = pool.slice(0, 6).sort((a, b) => a.price - b.price); return pool;
  }
  const aucState = (day) => { const a = sv().auction; if (a.day !== day) { a.day = day; a.sold = {}; } return a; };
  HC.svc.auction = function () {
    const today = HC.time.day, hr = HC.time.hour, live = AUC.includes(HC.time.dow) && hr >= 18 && hr < 21, day = live ? today : nextAuc(hr >= 21 ? today + 1 : today), lots = lotsFor(day), st = aucState(day);
    if (!live) {
      return HC.ui.modal({ title: 'Hallam’s Auctions — preview', sub: 'Next sale: ' + HC.time.date(day) + ', 6 PM', size: 'wide', body: [h('div.sm.mut', 'Lots on view. Sales are Wednesday and Saturday evenings; buyer’s premium is 10%.'), h('div.list', lots.map((p, i) => h('div.li', [icon(p.id, 2), h('div.grow', [h('div.t', 'Lot ' + (i + 1) + ' — ' + p.name), h('div.s', (HC.catalog.brandName ? HC.catalog.brandName(p.brand) : '') + ' · ' + p.rarity)]), h('span.num.sm', 'est. ' + $(estOf(p)))])))], buttons: [{ label: 'Close', cls: 'pri' }] });
    }
    const idx = lots.findIndex((_, i) => !st.sold[i]);
    if (idx < 0) return toast('The last lot has gone. The porters are stacking chairs.');
    runLot(lots, idx, st);
  };
  function runLot(lots, idx, st) {
    const p = lots[idx], est = estOf(p), rng = HC.RNG((st.day * 31 + idx) * 977 + 3), inc = niceInc(est);
    const names = ['Mrs. Castellane', 'a man in a camel coat', 'Paddle 44', 'the Aldermoor heir', 'a phone bidder', 'Dr. Okonjo', 'Lady Brume'];
    rng.shuffle(names);
    const bidders = [0, 1, 2, 3].map((i) => ({ name: names[i], max: est * (0.55 + rng.f() * 0.75), eager: 0.03 + rng.f() * 0.07, look: HC.art.randomLook ? HC.art.randomLook(rng, { wealth: 5 }) : null, el: null }));
    let bid = Math.round(est * 0.4 / inc) * inc || inc, leader = -1, clock = 6, done = false, timer = null;
    const amount = h('div.lz-big', $(bid)), call = h('div.lz-msg', 'Who will start me at ' + $(bid) + '?'), row = h('div.row', { style: { alignItems: 'stretch' } }), bar = h('i'), btn = h('button.btn.big.pri.wide', { onclick: () => myBid() }, '');
    bidders.forEach((b) => { let pt = null; try { pt = b.look ? HC.icon(HC.art.portrait(b.look, 32), 2) : null; } catch (e) { pt = null; } b.el = h('div.lz-bidder', [h('div.lz-paddle', 'BID'), pt, h('div.xs.center', b.name)]); row.appendChild(b.el); });
    const meEl = h('div.lz-bidder.you', [h('div.lz-paddle', 'YOU'), (() => { try { return HC.icon(HC.art.portrait(PL.look(), 32), 2); } catch (e) { return null; } })(), h('div.xs.center', 'You')]); row.appendChild(meEl);
    const mark = () => { bidders.forEach((b, i) => b.el.classList.toggle('up', leader === i)); meEl.classList.toggle('up', leader === 9); amount.textContent = $(bid); const nx = leader < 0 ? bid : bid + inc; btn.textContent = leader === 9 ? 'You hold the bid' : 'Bid ' + $(nx); btn.disabled = done || leader === 9 || !HC.bank.canAfford(nx * 1.1); };
    function raise(who) { bid = leader < 0 ? bid : bid + inc; leader = who; clock = 4.6; sfx(who === 9 ? 'good' : 'tick'); call.textContent = who === 9 ? 'With you at ' + $(bid) + '.' : $(bid) + ' with ' + bidders[who].name + '.'; mark(); }
    function myBid() { if (done || leader === 9) return; if (!HC.bank.canAfford((leader < 0 ? bid : bid + inc) * 1.1)) return toast('That is beyond your means tonight.', 'bad'); raise(9); }
    const ctl = HC.ui.modal({
      title: 'Lot ' + (idx + 1) + ' of ' + lots.length, sub: 'Hallam’s Auctions · estimate ' + $(est) + ' · 10% buyer’s premium', size: 'wide', closable: false,
      body: [h('div.lz-lot', [h('div.card', { style: { padding: '14px' } }, icon(p.id, 5)), h('div.col', [h('div.h1', p.name), h('div.mut.sm', (HC.catalog.brandName ? HC.catalog.brandName(p.brand) : '') + ' · ' + p.rarity + (p.desc ? ' · ' + p.desc : ''))])]), amount, call, h('div.bar', bar), row, btn],
      buttons: [{ label: 'Sit this one out', cls: 'ghost', keep: true, onClick: () => { if (leader === 9) return toast('You hold the bid. You cannot walk out on it.', 'bad'); finish(true); } }]
    });
    timer = setInterval(() => {
      if (done) return; clock -= 0.1; bar.style.width = Math.max(0, clock / 4.6) * 100 + '%';
      const cand = bidders.map((b, i) => i).filter((i) => i !== leader && bid + inc <= bidders[i].max);
      if (cand.length && Math.random() < 0.1) { const i = cand[R(cand.length)]; if (Math.random() < bidders[i].eager * 8 * (clock < 2.2 ? 1.6 : 1)) raise(i); }
      if (leader < 0 && clock < 3 && bid > inc * 2) { bid -= inc; clock = 5; call.textContent = 'Shall we say ' + $(bid) + '?'; mark(); }
      else if (clock <= 0) finish(false);
      else if (leader >= 0 || leader === 9) { if (clock < 1.4) call.textContent = 'Going twice…'; else if (clock < 2.8) call.textContent = 'Going once at ' + $(bid) + '…'; }
    }, 100);
    function finish(skipped) {
      if (done) return; done = true; clearInterval(timer); st.sold[idx] = true; HC.time.skip(12);
      const more = lots.some((_, i) => !st.sold[i]) && HC.time.hour < 21, next = () => { ctl.close(); if (more) setTimeout(() => runLot(lots, lots.findIndex((_, i) => !st.sold[i]), st), 60); };
      if (skipped) return next();
      if (leader === 9) {
        sfx('stamp'); call.innerHTML = '<span class="acc">Sold — to you.</span>'; btn.disabled = true; const prem = Math.round(bid * 0.1);
        setTimeout(() => HC.bank.checkoutUI({ title: 'Hallam’s — Lot ' + (idx + 1), sub: p.name, lines: [{ name: 'Hammer price', price: bid, q: 1 }, { name: 'Buyer’s premium 10%', price: prem, q: 1 }], total: bid + prem, cat: 'shopping', desc: 'Hallam’s Auctions — ' + p.name,
          onPaid: () => { HC.inv.add(p.id, 1); HC.stat('auctionWins'); HC.bus.emit('purchaseBig', { name: p.name, price: bid + prem }); toast(p.name + ' is yours. The porter wraps it in brown paper.', 'good'); next(); },
          onCancel: () => { const fee = Math.round(bid * 0.05); HC.bank.bill(fee, { desc: 'Hallam’s — default fee, lot ' + (idx + 1), cat: 'fees' }); toast('You defaulted on the lot. Hallam’s bills you ' + $(fee) + ' and remembers.', 'bad'); next(); } }), 900);
      } else {
        sfx('stamp'); call.textContent = leader < 0 ? 'No bid. The lot is passed.' : 'Sold to ' + bidders[leader].name + ' for ' + $(bid) + '.'; btn.textContent = more ? 'Next lot' : 'Leave the room'; btn.disabled = false; btn.onclick = next;
        ctl.setButtons([]);
      }
    }
    mark();
  }
  function niceInc(est) { const raw = est * 0.05, m = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / m; return (n < 1.5 ? 1 : n < 3.5 ? 2.5 : n < 7.5 ? 5 : 10) * m; }
  HC.svc.consign = function () {
    const p = P(), v = sv(), day = nextAuc(HC.time.hour >= 18 && AUC.includes(HC.time.dow) ? HC.time.day + 1 : HC.time.day);
    const own = p.inv.concat(p.storage || []).filter((it) => !HC.inv.isWorn(it.uid) && p.weapon !== it.uid).map((it) => ({ it, pr: HC.inv.product(it.id), val: HC.catalog.value(it.id, it.cond) })).filter((x) => x.pr && x.val >= 200 && !x.pr.contraband && !x.pr.weapon).sort((a, b) => b.val - a.val);
    const body = h('div.col');
    const draw = () => {
      body.textContent = '';
      if (v.consign.length) body.appendChild(h('div.card', [h('div.cap', 'With Hallam’s')].concat(v.consign.map((c) => { const pr = HC.inv.product(c.id); return h('div.kv', [h('span', pr ? pr.name : c.id), h('span', 'sells ' + HC.time.date(c.day))]); }))));
      body.appendChild(h('div.list.scroll', { style: { maxHeight: '320px' } }, own.length ? own.filter((x) => !x.gone).map((x) => h('div.li', [icon(x.it.id), h('div.grow', [h('div.t', x.pr.name), h('div.s', 'Guide ' + $(Math.round(x.val * 0.75)) + ' – ' + $(Math.round(x.val * 1.35)) + (x.it.stolen ? ' · no provenance' : ''))]), h('button.btn.sm', { disabled: !!x.it.stolen || v.consign.length >= 3, onclick: () => { HC.inv.remove(x.it.uid, 1); v.consign.push({ id: x.it.id, cond: x.it.cond, day }); x.gone = x.it.q <= 0 || true; sfx('stamp'); toast('Consigned for the ' + HC.time.date(day) + ' sale.', 'good'); draw(); } }, 'Consign')])) : [h('div.empty', 'Hallam’s only takes pieces worth $200 or more, with clean provenance.')]));
    };
    HC.ui.modal({ title: 'Consign with Hallam’s', sub: 'Commission 12% of the hammer · up to three pieces · next sale ' + HC.time.date(day), size: 'wide', body, buttons: [{ label: 'Done', cls: 'pri' }] }); draw();
  };
  HC.bus.on('hour', (hr) => {
    if (hr !== 21 || !S() || !S().svc || !S().svc.consign || !S().svc.consign.length) return;
    const v = sv(), today = HC.time.day, due = v.consign.filter((c) => c.day <= today); if (!due.length) return;
    v.consign = v.consign.filter((c) => c.day > today);
    for (const c of due) { const pr = HC.inv.product(c.id), val = HC.catalog.value(c.id, c.cond), hammer = Math.round(val * (0.75 + Math.random() * 0.6)), net = Math.round(hammer * 0.88); HC.bank.earn(net, { desc: 'Hallam’s — sale of ' + (pr ? pr.name : 'consigned lot'), cat: 'sale', to: 'bank' }); HC.notify({ app: 'bank', title: 'Hallam’s Auctions', body: (pr ? pr.name : 'Your lot') + ' sold for ' + $(hammer) + '. After commission: ' + $(net) + '.', kind: 'money' }); }
  });
})();
