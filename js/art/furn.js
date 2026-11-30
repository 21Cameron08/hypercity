/* HYPERCITY — furniture / fixture sprite registry.
   Artist modules call HC.art.defFurn(kind, def); everything else calls HC.art.furn(kind, opts).

   def = {
     w, d        footprint in tiles (16px). Scalable kinds honour o.w / o.d overrides (def.scalable = true).
     rise        px the object stands above the top edge of its footprint (image height = d*16 + rise).
     wall        true => hangs on a north wall: image is w*16 wide and `rise` px tall, no footprint.
     flat        true => lies on the floor (rugs, dance floor): drawn under everything, not solid.
     solid       blocks movement (default true unless wall/flat).
     rot         true => draw() honours o.rot 0..3 (0 faces south/the camera, 1 west, 2 east, 3 north);
                 for rot 1|2 the footprint is transposed (W/H passed to draw already reflect that).
     frames      n>1 => animated; draw() is called once per frame with o.frame.
     fps         animation speed (default 4).
     draw(g, o, W, H)   paint the sprite. W = footprint width px, H = full image height px.
     glow(g, o, W, H)   optional emissive overlay (screens, bulbs, neon) — only the lit pixels.
     light       optional {x, y, r, c} soft light it casts (px from image top-left, radius, colour).
     label       human name (used by build mode + tooltips).
   }
   o = { c, c2, c3 (hex colours), v (variant int), tier 1..5, rot, w, d, frame, item (product id to show) } */
(function () {
  'use strict';
  const HC = window.HC, px = HC.px, art = HC.art;
  art.furnDefs = {};
  art.defFurn = function (kind, def) {
    if (def.solid == null) def.solid = !(def.wall || def.flat);
    def.kind = kind; def.rise = def.rise || 0; art.furnDefs[kind] = def; return def;
  };
  const cache = new Map();
  /* -> { img, glow, frames:[canvas], glows:[canvas], w, d, def, fps, light } (w,d = footprint tiles after rotation) */
  art.furn = function (kind, o) {
    o = o || {};
    const key = kind + '|' + (o.c || '') + (o.c2 || '') + (o.c3 || '') + '|' + (o.v || 0) + '|' + (o.tier || 0) + '|' + (o.rot || 0) + '|' + (o.w || 0) + 'x' + (o.d || 0) + '|' + (o.item || '');
    let r = cache.get(key); if (r) return r;
    let def = art.furnDefs[kind];
    if (!def) def = art.furnDefs._missing;
    let w = (def.scalable && o.w) || def.w || 1, d = (def.scalable && o.d) || def.d || 1;
    const rot = def.rot ? (o.rot || 0) & 3 : 0;
    if (rot === 1 || rot === 2) { const t = w; w = d; d = t; }
    const W = w * 16, H = def.wall ? def.rise || 16 : d * 16 + def.rise;
    const n = def.frames || 1, frames = [], glows = [];
    for (let f = 0; f < n; f++) {
      const oo = Object.assign({ v: 0, tier: 1 }, o, { rot, frame: f });
      frames.push(px.sprite(W, H, (g) => { try { def.draw(g, oo, W, H); } catch (e) { console.error('[furn:' + kind + ']', e); px.rect(g, 0, 0, W, H, '#f0f'); } }));
      if (def.glow) glows.push(px.sprite(W, H, (g) => { try { def.glow(g, oo, W, H); } catch (e) { console.error('[furn glow:' + kind + ']', e); } }));
    }
    r = { img: frames[0], glow: glows[0] || null, frames, glows, w, d, def, fps: def.fps || 4, light: typeof def.light === 'function' ? def.light(Object.assign({}, o, { rot }), W, H) : def.light || null };
    cache.set(key, r); return r;
  };
  art.defFurn('_missing', { w: 1, d: 1, rise: 6, label: '?', draw(g, o, W, H) { px.box(g, 1, 1, W - 2, H - 2, '#5b4a6e', '#16121f'); px.text(g, '?', W / 2 - 1, H / 2 - 2, '#efe8d8'); } });
})();
