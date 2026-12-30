// Draws the map from land.png, edges.png and world.json with the art of the drafts.
// One metre is eight pixels. The ground is drawn in chunks when they come into view.
const M = 8, CHUNK = 256;
const CROPS = {
  wheat: ['#dcb045', '#efcb62', '#b88a30'], maize: ['#4f8f36', '#78b548', '#39702c'],
  beet: ['#8d6340', '#5da544', '#734d30'], furrow: ['#96673f', '#aa7b4e', '#7b5133'],
};
class GameMap {
  constructor(world, land, edges, walks, season = 'sommer') {
    Object.assign(this, { world, land, edges, walks, W: world.width, H: world.height });
    this.rows = new Map();
    const add = (o, y) => { const r = Math.floor(y / 32); (this.rows.get(r) || this.rows.set(r, []).get(r)).push(o); };
    this.solids = new Set();
    const block = (x, y, w, h) => { for (let j = Math.floor(y); j < y + h; j++) for (let i = Math.floor(x); i < x + w; i++) this.solids.add(j * this.W + i); };
    world.buildings.forEach((b, i) => { block(b.x, b.y, b.w, b.h); add({ b, i, base: (b.y + b.h) * M }, b.y + b.h); });
    for (const t of world.things) {
      const [a, b] = { car: [1.9, 3.6], table: [1.6, 1.2], trampoline: [2, 1.6], garden_shed: [2, 2], woodpile: [1.8, 1], laundry: [2.4, .5], swing: [2.2, .8], place_sign: [2.8, .5] }[t[0]] || [.3, .6];
      if (!['reeds', 'bush', 'flowerbed', 'vegetables'].includes(t[0])) block(t[1] - a, t[2] - b, a * 2, b);
      add({ t, base: t[2] * M }, t[2]);
    }
    for (const [kind, l] of world.barriers) for (let i = 1; i < l.length; i++) {
      const [ax, ay] = l[i - 1], [bx, by] = l[i], n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 1.5));
      for (let k = 0; k < n; k++) {
        const x = Math.round((ax + (bx - ax) * k / n) * M), y = Math.round((ay + (by - ay) * k / n) * M), dx = Math.round((ax + (bx - ax) * (k + 1) / n) * M) - x, dy = Math.round((ay + (by - ay) * (k + 1) / n) * M) - y;
        add({ f: [kind, x, y, dx, dy], base: Math.max(y, y + dy) }, Math.max(y, y + dy) / M); this.solids.add(Math.floor((y - 2) / M) * this.W + Math.floor(x / M));
      }
    }
    this.setSeason(season);
  }
  setSeason(s) { this.season = s; this.sprites = new Map(); this.chunks = new Map(); }

  /* Ground */
  edge(ch, x, y) { // Distance to an edge in pixels; negative is inside.
    const u = Math.max(0, Math.min(this.W - 1.001, x / M - .5)), v = Math.max(0, Math.min(this.H - 1.001, y / M - .5));
    const a = u | 0, b = v | 0, p = u - a, q = v - b, i = (b * this.W + a) * 4 + ch, d = this.edges, n = this.W * 4;
    return ((d[i] * (1 - p) + d[i + 4] * p) * (1 - q) + (d[i + n] * (1 - p) + d[i + n + 4] * p) * q - 128) * M / 20;
  }
  walk(x, y) { // The same for pavements.
    const u = Math.max(0, Math.min(this.W - 1.001, x / M - .5)), v = Math.max(0, Math.min(this.H - 1.001, y / M - .5)), a = u | 0, b = v | 0, p = u - a, q = v - b, i = (b * this.W + a) * 4, d = this.walks, n = this.W * 4;
    return ((d[i] * (1 - p) + d[i + 4] * p) * (1 - q) + (d[i + n] * (1 - p) + d[i + n + 4] * p) * q - 128) * M / 20;
  }
  water(x, y) { return this.edge(0, x, y) + (noise(x, y, 14, 5) - .5) * 5; }
  paved(x, y) { return this.edge(1, x, y) + (noise(x, y, 9, 2) - .5) * .8; }
  dirt(x, y) { return this.edge(2, x, y) + (noise(x, y, 9, 3) - .5) * 5; }
  cover(x, y) {
    const i = Math.max(0, Math.min(this.W * 2 - 1, x / 4 + (noise(x, y, 13, 21) - .5) * 5 | 0)), j = Math.max(0, Math.min(this.H * 2 - 1, y / 4 + (noise(x, y, 13, 22) - .5) * 5 | 0));
    return this.world.land[this.land[(j * this.W * 2 + i) * 4]];
  }
  near(lines, x, y, w, h, m) {
    const out = [];
    for (const l of lines) { let at = 0; for (let i = 1; i < l.length; i++) {
      const [a, b, c, d] = [...l[i - 1], ...l[i]].map(v => v * M), len = Math.hypot(c - a, d - b);
      if (Math.min(a, c) < x + w + m && Math.max(a, c) > x - m && Math.min(b, d) < y + h + m && Math.max(b, d) > y - m) out.push([a, b, (c - a) / len, (d - b) / len, len, at]);
      at += len;
    } }
    return out;
  }
  static along(segs, x, y) { // Distance across and position along the nearest line.
    let best = 1e9, at = 0;
    for (const [a, b, u, v, len, s] of segs) { const t = Math.max(0, Math.min(len, (x - a) * u + (y - b) * v)), d = Math.hypot(x - a - t * u, y - b - t * v); if (d < best) { best = d; at = s + t; } }
    return [best, at];
  }
  static rail(d, t) {
    if (d > 5 && d < 7) return d < 6 ? '#dfe3ea' : '#565260';
    if (d < 9.5 && ((t % 8) + 8) % 8 < 4) return ((t % 8) + 8) % 8 < 1 ? '#8a5a36' : '#6a4526';
    return null;
  }
  chunk(cx, cy) {
    const key = cx + ',' + cy, hit = this.chunks.get(key);
    if (hit) { this.chunks.delete(key); this.chunks.set(key, hit); return hit; }
    const [c, g] = mk(CHUNK, CHUNK), id = g.createImageData(CHUNK, CHUNK), D = id.data, S = SEASONS[this.season], win = this.season === 'winter', ox = cx * CHUNK, oy = cy * CHUNK;
    const list = a => a.map(rgb), G = list(S.g), P = list(S.path);
    const wa = list(win ? ['#7fb4d6', '#94c4e0', '#c4e2f0', '#5f92ba'] : ['#3f8fc4', '#4fa3d2', '#8fd0e6', '#2f74a8']), bank = list(win ? ['#8496b0', '#6a7d9a'] : ['#8a5f38', '#6a4526']);
    const as = list(win ? ['#7f8a9e', '#8a95a9', '#f4f7fb', '#a9b6c8', '#707b90'] : ['#67656d', '#6f6d75', '#eeeae0', '#5a5861', '#7b7982']), sl = list(win ? ['#d6e0ec', '#e6eef7', '#b3c0d2'] : ['#b7b2a8', '#c5c0b6', '#98938a']), kerb = list(win ? ['#eef4fb', '#9fb0c6'] : ['#d5d1c7', '#8b877f']);
    const ba = list(['#a39a8e', '#b5ac9f', '#877e74']), wood = list(['#b98550', '#a87442', '#6a4526']);
    const forest = win ? G : list({ fruehling: ['#4d8f3b', '#589b41', '#6fb04c', '#3a7331'], sommer: ['#3f7f34', '#498a39', '#5b9d43', '#2f652b'], herbst: ['#8a7434', '#98803a', '#b5953f', '#6a5828'] }[this.season]);
    const crops = {}; for (const k in CROPS) crops[k] = list(win ? ['#dfeaf6', '#fbfdff', '#c3d2e4'] : this.season === 'herbst' && k !== 'beet' ? ['#b08a4e', '#c6a05f', '#916f3d'] : CROPS[k]);
    const rails = this.near(this.world.rails, ox, oy, CHUNK, CHUNK, 30), main = this.near(this.world.mainRoads, ox, oy, CHUNK, CHUNK, 60), through = this.near(this.world.throughRoads, ox, oy, CHUNK, CHUNK, 60);
    const close = (l, m) => l.filter(z => Math.abs(z[0] * M - ox - CHUNK / 2) < CHUNK / 2 + m && Math.abs(z[1] * M - oy - CHUNK / 2) < CHUNK / 2 + m), zebras = close(this.world.zebras, 80), lights = close(this.world.lights, 80), fields = this.world.pitches.filter(f => Math.hypot(f[1] * M - ox - CHUNK / 2, f[2] * M - oy - CHUNK / 2) < f[5] * M / 2 + 300);
    for (let j = 0; j < CHUNK; j++) for (let i = 0; i < CHUNK; i++) {
      const x = ox + i, y = oy + j; let k = null;
      const w = this.water(x, y), r = this.paved(x, y), s = this.dirt(x, y);
      const [rd, rt] = rails.length ? GameMap.along(rails, x, y) : [99, 0];
      if (rd < 9.5) { const t = GameMap.rail(rd, rt); if (t) k = rgb(t); }
      const e = this.walk(x, y);
      if (!k && r < 0) {
        const [md, mt] = main.length ? GameMap.along(main, x, y) : [99, 0], [td, tt] = through.length ? GameMap.along(through, x, y) : [99, 0], h = hash(x >> 1, y >> 1, 4), big = md < 48;
        k = r > -1.2 ? as[3] : h < .07 ? as[4] : h < .2 ? as[1] : noise(x, y, 46, 12) > .72 ? as[3] : as[0];
        if (big ? r > -6 && r < -4.4 : false) k = as[2];
        if ((md < 1.1 || td < .9 && !big) && (big ? mt : tt) % (big ? 72 : 48) < (big ? 40 : 24)) k = as[2];
        for (const [a, b, u, v, wide] of zebras) { const p = (x - a * M) * u + (y - b * M) * v, q = (y - b * M) * u - (x - a * M) * v; if (Math.abs(p) < 14 && Math.abs(q) < wide * M / 2 + 4) k = ((q % 9) + 9) % 9 < 5 ? as[2] : as[0]; }
        for (const [a, b, u, v, wide] of lights) { const p = (x - a * M) * u + (y - b * M) * v, q = (y - b * M) * u - (x - a * M) * v; if (Math.abs(Math.abs(p) - 10) < 2 && p * q < 0 && Math.abs(q) > 2 && Math.abs(q) < wide * M / 2 - 3) k = as[2]; }
        if (win && r > -13 && noise(x, y, 16, 51) > .45 + Math.abs(r) / 40) k = G[0];
      }
      if (!k && r < 2.6 && e < 0) k = r < 1.6 ? kerb[0] : kerb[1];
      if (!k && e < 0) k = e > -1 ? sl[2] : x % 9 === 0 || y % 9 === 0 ? sl[2] : hash(x / 9 | 0, y / 9 | 0, 8) < .4 ? sl[1] : sl[0];
      if (!k && s < 0) {
        if (w < 0) k = x % 6 === 5 ? wood[2] : wood[(x / 6 | 0) % 2];
        else { const h = hash(x >> 1, y >> 1, 6); k = s > -1.6 ? P[3] : s > -4 ? P[1] : h < .05 ? P[3] : h < .12 ? P[2] : noise(x, y, 20, 7) > .6 ? P[2] : P[0]; }
      }
      if (!k && w < 0) { const up = this.water(x, y - 7); k = up >= 0 ? (this.water(x, y - 5) >= 0 ? bank[0] : bank[1]) : this.water(x, y - 9) >= 0 || w > -2 ? wa[2] : w < -11 && noise(x, y, 12, 8) > .4 ? wa[3] : noise(x + y * .3, y * 2.4, 10, 9) > .62 ? wa[1] : wa[0]; }
      if (!k && rd < 19 + noise(x, y, 8, 31) * 5) { const h = hash(x >> 1, y >> 1, 32); k = h < .25 ? ba[2] : h < .5 ? ba[1] : ba[0]; }
      if (!k) {
        const v = this.cover(x, y), n = noise(x, y, 34, 1) + (hash(x >> 1, y >> 1, 2) - .5) * .16, edge = Math.min(w, r, s, e) < 1.4;
        if (crops[v]) {
          const q = crops[v], rim = this.cover(x, y + 3) !== v || this.cover(x - 2, y) !== v || this.cover(x + 2, y) !== v;
          if (v === 'furrow') { const m = (y + (noise(x, y, 40, 40) * 6 | 0)) % 7; k = m === 0 ? q[2] : m === 2 ? q[1] : hash(x >> 1, y, 41) < .05 ? q[2] : q[0]; }
          else if (v === 'beet') { const m = y % 11, u = (x + (y / 11 | 0) * 5) % 10; k = m > 2 && m < 8 && u < 7 && hash(x, y, 42) < .85 ? (m < 5 ? q[1] : rgb('#3f8a35')) : m === 9 ? q[2] : q[0]; if (win) k = m === 9 ? q[2] : q[0]; }
          else { const m = x % 5, h = hash(x / 5 | 0, y >> 2, 43); k = m === 4 || x % 190 > 176 && x % 190 < 180 || x % 190 > 186 ? q[2] : (y + (h * 4 | 0)) % 4 === 0 ? q[1] : m === 1 && h < .5 ? q[1] : q[0]; }
          if (rim || edge) k = edge ? G[3] : q[2];
        } else if (v === 'yard') { const h = hash(x >> 1, y >> 1, 6), rim = this.cover(x, y - 3) !== v || this.cover(x, y + 3) !== v || this.cover(x - 3, y) !== v || this.cover(x + 3, y) !== v; k = rim ? P[1] : h < .03 ? P[3] : h < .08 ? P[2] : noise(x, y, 20, 7) > .6 ? P[2] : P[0]; }
        else if (v === 'gravel') { const h = hash(x >> 1, y >> 1, 32); k = h < .12 ? ba[2] : h < .3 ? ba[1] : ba[0]; }
        else if (v === 'sand') { const h = hash(x >> 1, y >> 1, 6); k = win ? G[0] : rgb(h < .1 ? '#d9c07f' : h < .2 ? '#f6e6b6' : '#ecd69a'); }
        else if (v === 'pitch') k = this.pitch(fields, x, y, G, win) || (edge ? G[3] : G[0]);
        else { const q = v === 'forest' ? forest : G; k = edge ? q[3] : n > (v === 'meadow' ? .45 : .62) ? q[1] : q[0]; if (hash(x, y >> 1, 11) < (v === 'forest' ? .03 : .012)) k = q[2]; }
      }
      const o = (j * CHUNK + i) * 4; D[o] = k[0]; D[o + 1] = k[1]; D[o + 2] = k[2]; D[o + 3] = 255;
    }
    g.putImageData(id, 0, 0);
    // Tufts, flowers, stones and leaves, on a grid of the world so that chunks fit together.
    g.save(); g.translate(-ox, -oy);
    const step = 15;
    for (let v = Math.floor((oy - 8) / step); v * step < oy + CHUNK + 8; v++) for (let u = Math.floor((ox - 8) / step); u * step < ox + CHUNK + 8; u++) {
      const x = u * step + hash(u, v, 20) * step | 0, y = v * step + hash(u, v, 21) * step | 0, k = hash(u, v, 22);
      if (this.water(x, y) < 6 || this.paved(x, y) < 5 || this.dirt(x, y) < 5 || this.walk(x, y) < 5 || rails.length && GameMap.along(rails, x, y)[0] < 26) continue;
      const cover = this.cover(x, y), q = cover === 'forest' && !win ? ['', '', ...['#6fb04c', '#2f652b']] : S.g; if (!['grass', 'meadow', 'forest'].includes(cover)) continue;
      const lush = cover === 'meadow' ? 1 : .55; if (hash(u, v, 23) > lush) continue;
      if (k < .72) { R(g, x, y, 1, 3, q[3]); R(g, x + 2, y - 1, 1, 4, q[3]); R(g, x + 4, y, 1, 3, q[3]); R(g, x + 1, y + 1, 1, 2, q[2]); R(g, x + 3, y, 1, 3, q[2]); }
      else if (S.fl && k < .93 && cover !== 'forest' && noise(x, y, 50, 30) > .45) { const f = S.fl[hash(x >> 5, y >> 5) * 4 | 0]; R(g, x + 1, y + 2, 1, 3, S.g[3]); R(g, x, y, 3, 1, f); R(g, x + 1, y - 1, 1, 3, f); R(g, x + 1, y, 1, 1, '#ffe88a'); }
      else if (k > .985) { disc(g, x, y, 3, 2, '#8b8f96'); R(g, x - 2, y - 2, 3, 1, '#c4c8cc'); }
      else if (this.season === 'herbst' && k > .8) { R(g, x, y, 3, 2, S.leaf[k > .9 ? 0 : 1][2]); R(g, x + 1, y - 1, 1, 1, S.leaf[0][1]); }
    }
    // Manhole covers, drains and cracks on the streets.
    for (let v = Math.floor(oy / 90) - 1; v * 90 < oy + CHUNK + 90; v++) for (let u = Math.floor(ox / 90) - 1; u * 90 < ox + CHUNK + 90; u++) {
      const x = u * 90 + hash(u, v, 60) * 90 | 0, y = v * 90 + hash(u, v, 61) * 90 | 0, r = this.edge(1, x, y), k = hash(u, v, 62); if (r > -14) continue;
      if (k < .45) { disc(g, x, y, 4, 3, '#4a4851'); disc(g, x, y, 3, 2, '#84818a'); R(g, x - 2, y, 5, 1, '#5a5861'); }
      else if (k < .8) { let a = x, b = y; for (let i = 0; i < 14; i++) { R(g, a, b, 2, 1, win ? '#707b90' : '#55535b'); a += 2; b += Math.round((hash(u, v, 70 + i) - .5) * 3); } }
      else if (r < -22) { R(g, x - 12, y - 7, 24, 14, win ? '#78839a' : '#5e5c64'); R(g, x - 12, y - 7, 24, 1, '#504e56'); }
    }
    // Shadows of what stands here.
    g.globalAlpha = .22;
    for (const o of this.between(oy - 20, oy + CHUNK + 20)) {
      if (o.f) continue;
      if (o.b) { const b = o.b; g.fillStyle = '#1a2040'; g.fillRect(b.x * M, o.base - 6, b.w * M + 7, 10); }
      else if (o.t[0] === 'flowerbed' || o.t[0] === 'vegetables') continue;
      else if (Math.abs(o.t[1] * M - ox - CHUNK / 2) < CHUNK) { const big = !['reeds', 'bush', 'street_lamp', 'waste_basket', 'bus_stop'].includes(o.t[0]); if (o.t[0] !== 'reeds') disc(g, o.t[1] * M | 0, o.base - 1 | 0, big ? 18 : 9, big ? 6 : 3, '#1a2040'); }
    }
    g.restore();
    this.chunks.set(key, c);
    if (this.chunks.size > 110) this.chunks.delete(this.chunks.keys().next().value);
    return c;
  }
  pitch(fields, x, y, G, win) { // Lines and surface of a sports ground
    for (const [sport, cx, cy, u, v, long, wide] of fields) {
      const p = Math.abs((x - cx * M) * u + (y - cy * M) * v), q = Math.abs((y - cy * M) * u - (x - cx * M) * v), a = long * M / 2 - 10, b = wide * M / 2 - 10, white = [240, 240, 232];
      if (p > a + 10 || q > b + 10) continue;
      const on = (c, d) => Math.abs(c - d) < 1, inside = p < a + 1 && q < b + 1;
      if (sport === 'tennis') {
        const c = Math.min(a, 96), d = Math.min(b, 44), h = hash(x >> 1, y >> 1, 6);
        if (p < c + 1 && q < d + 1 && (on(p, c) || on(q, d) || p < c && on(q, d * .75) || p < 51 && q < d * .75 && (on(p, 51) || q < 1))) return white;
        if (p < 1.5 && q < d + 5) return [60, 60, 66];
        return win ? G[h < .2 ? 1 : 0] : h < .1 ? [201, 110, 72] : h < .2 ? [170, 82, 52] : [186, 95, 61];
      }
      if (sport === 'basketball') { if (inside && (on(p, a) || on(q, b) || p < 1 || Math.abs(Math.hypot(p, q) - 14) < 1)) return white; return win ? G[1] : x % 8 === 0 || y % 8 === 0 ? [140, 72, 60] : [166, 88, 72]; }
      if (sport === 'table_tennis') return win ? G[1] : [152, 148, 140];
      const ring = Math.hypot(p, q), box = Math.min(132, a * .32), high = Math.min(161, b * .7);
      if (inside && (on(p, a) || on(q, b) || p < 1 || Math.abs(ring - Math.min(73, b * .3)) < 1 || ring < 2 || p > a - box && on(q, high) || on(p, a - box) && q < high)) return white;
      return Math.floor(((x - cx * M) * u + (y - cy * M) * v + 1e4) / 44) % 2 ? G[1] : G[0];
    }
    return null;
  }
  ready(cx, cy) { return this.chunks.has(cx + ',' + cy); }

  /* The railway bridge, drawn above cars and people */
  bridge() {
    if (this.deck && this.deck.season === this.season) return this.deck;
    const out = []; for (const [a, b] of this.world.railBridges) {
      const x0 = a * M, w = (b - a) * M, ys = this.near(this.world.rails, x0, -1e6, w, 2e6, 0).flatMap(([px, py, u, v, len]) => { const f = x => py + v * (x - px) / u; return [f(Math.max(x0, Math.min(px, px + u * len))), f(Math.min(x0 + w, Math.max(px, px + u * len)))]; });
      const y0 = Math.min(...ys) - 34 | 0, h = Math.max(...ys) + 40 - y0 | 0, [c, g] = mk(w, h), segs = this.near(this.world.rails, x0, y0, w, h, 60);
      // Between the outer edges of both tracks lies the deck.
      for (let i = 0; i < w; i++) {
        let top = 1e9, bottom = -1; for (let j = 0; j < h; j++) if (GameMap.along(segs, x0 + i, y0 + j)[0] < 17) { top = Math.min(top, j); bottom = j; }
        for (let j = top; j <= bottom; j++) { const [d, t] = GameMap.along(segs, x0 + i, y0 + j), h2 = hash(x0 + i >> 1, y0 + j >> 1, 32); R(g, i, j, 1, 1, GameMap.rail(d, t) || (h2 < .25 ? '#877e74' : h2 < .5 ? '#b5ac9f' : '#a39a8e')); }
        for (const [y, n] of [[top - 7, 8], [bottom, 16]]) { R(g, i, y, 1, n, (i + x0) % 11 === 0 ? '#76806a' : '#a8b295'); R(g, i, y, 1, 2, '#ccd3b8'); R(g, i, y + n, 1, 1, '#3a2118'); R(g, i, y - 1, 1, 1, '#3a2118'); if (n > 8) R(g, i, y + 8, 1, 1, '#76806a'); }
      }
      out.push({ c, x: x0, y: y0 });
    }
    out.season = this.season; return this.deck = out;
  }

  /* What stands on the ground */
  between(y0, y1) { const out = []; for (let r = Math.floor(y0 / M / 32); r <= Math.floor(y1 / M / 32); r++) for (const o of this.rows.get(r) || []) if (o.base >= y0 && o.base <= y1) out.push(o); return out; }
  sprite(key, make) { let s = this.sprites.get(key); if (!s) this.sprites.set(key, s = make()); return s; }
  building(b, i) {
    return this.sprite('b' + i, () => {
      const w = b.w * M, h = b.h * M, sn = this.season === 'winter', solid = ['weiss', 'creme', 'grau'].includes(b.wall) ? 'putz' : 'ziegel';
      const mat = b.wall === 'fach' ? undefined : 'ziegel', o = { w, season: this.season, roof: b.roof === 'anthrazit' ? 'schiefer' : b.roof, mat };
      if (b.form === 'garage' || b.form === 'halle') return shed(b.form, w, h, solid, sn);
      if (b.form === 'scheune' && w >= 92 && w < 190 && !b.wing) { const gh = Math.round(w * .36); return giebel({ ...o, wh: 42, D: Math.max(30, Math.min(150, h - gh - 8)), tor: 1 }); }
      return house(b, i, this.season);
    });
  }
  thing(kind, x, y) {
    const v = (x * 7 + y | 0) % 3, sn = this.season === 'winter', names = { tree: 'laub', spruce: 'tanne', willow: 'weide', blossom: this.season === 'fruehling' ? 'bluete' : this.season === 'herbst' ? 'gelb' : 'laub' };
    if (names[kind]) return this.sprite(kind + v, () => ({ c: tree(this.season, names[kind], v), dx: 30 }));
    if (kind === 'bush') return this.sprite('bush' + (x * 5 + y | 0) % 4, () => ({ c: bush(this.season, (x * 5 + y | 0) % 4), dx: 13 }));
    if (kind === 'reeds') return this.sprite(kind + v, () => { const [c, g] = mk(14, 24); for (let k = 0; k < 5; k++) { const h = 12 + hash(v, k) * 10 | 0; line(g, 2 + k * 2.5, 23, 1 + k * 2.6 + hash(k, v) * 2, 24 - h, 1, sn ? '#b09a70' : k % 2 ? '#5a9a3c' : '#3c7a34'); if (k % 2) R(g, 1 + k * 2.5, 24 - h, 2, 5, '#7a4a2a'); } return { c, dx: 7 }; });
    if (kind === 'car') return this.sprite('car' + (x * 3 + y * 7 | 0) % 6 + (y * 10 & 1), () => { const c = auto(PAINT[(x * 3 + y * 7 | 0) % 6], y * 10 & 1 ? 0 : 3, 0, false); return { c, dx: c.width >> 1 }; });
    if (kind === 'traffic_light') { const t = (performance.now() / 1000 + (x < 300 ? 5 : 0)) % 14, p = t < 6 ? 0 : t < 7 ? 1 : t < 12.5 ? 2 : 3; return this.sprite(kind + p, () => trafficLight(p, sn)); }
    if (PROPS[kind]) return this.sprite(kind, () => { const [c, g] = mk(60, 72), [w, h] = PROPS[kind](g, SEASONS[this.season], sn), [d, q] = mk(w, h); q.drawImage(c, 0, 0); return { c: outline(d, '#2f2a20'), dx: (w >> 1) + 1 }; });
    return this.sprite(kind, () => {
      if (kind === 'street_lamp') { const [c, g] = mk(11, 38); R(g, 4, 12, 3, 24, '#3a4454'); R(g, 4, 12, 1, 24, '#6a7890'); R(g, 2, 35, 7, 3, '#3a4454'); R(g, 2, 3, 7, 9, '#3a4454'); R(g, 3, 4, 5, 7, '#cfe0e4'); R(g, 1, 2, 9, 2, sn ? '#fff' : '#566276'); R(g, 4, 0, 3, 2, '#566276'); return { c: outline(c, '#1c2230'), dx: 6 }; }
      if (kind === 'bench') { const [c, g] = mk(30, 16); R(g, 0, 0, 30, 4, '#b98550'); R(g, 0, 5, 30, 2, '#a87442'); R(g, 0, 9, 30, 3, sn ? '#fff' : '#c98f58'); R(g, 2, 0, 2, 16, '#4a2a18'); R(g, 26, 0, 2, 16, '#4a2a18'); return { c: outline(c), dx: 16 }; }
      if (kind === 'bus_stop') { const [c, g] = mk(15, 40); R(g, 6, 13, 3, 27, '#9aa0a8'); disc(g, 7, 7, 7, 7, '#2f7d3c'); disc(g, 7, 7, 5, 5, '#ffd21f'); R(g, 5, 4, 1, 7, '#2f7d3c'); R(g, 9, 4, 1, 7, '#2f7d3c'); R(g, 6, 7, 3, 1, '#2f7d3c'); R(g, 2, 17, 11, 9, '#fff8e6'); R(g, 3, 19, 9, 1, '#8a8f98'); R(g, 3, 22, 7, 1, '#8a8f98'); return { c: outline(c, '#1c2230'), dx: 8 }; }
      if (kind === 'information') { const [c, g] = mk(26, 26); R(g, 3, 8, 3, 18, '#7a4a2a'); R(g, 20, 8, 3, 18, '#7a4a2a'); R(g, 0, 2, 26, 14, '#c98f58'); R(g, 2, 4, 22, 10, '#fff3dc'); for (let i = 0; i < 3; i++) R(g, 4, 6 + i * 3, 16 - i * 3, 1, '#8a5230'); return { c: outline(c), dx: 14 }; }
      if (kind === 'recycling') { const [c, g] = mk(30, 28); R(g, 0, 5, 30, 23, '#3c7a55'); R(g, 0, 5, 30, 4, '#5aa074'); R(g, 3, 0, 24, 5, '#5aa074'); disc(g, 9, 15, 3, 3, '#1f3d2b'); disc(g, 21, 15, 3, 3, '#1f3d2b'); return { c: outline(c, '#17332c'), dx: 16 }; }
      const [c, g] = mk(10, 14); R(g, 0, 2, 10, 12, '#566276'); R(g, 0, 0, 10, 3, '#8a96a8'); R(g, 2, 5, 1, 7, '#3a4454'); R(g, 6, 5, 1, 7, '#3a4454'); return { c: outline(c, '#1c2230'), dx: 6 };
    });
  }
  // Everything in view, from back to front. `extra` are the cars and people: { c, x, y, base }.
  draw(g, cx, cy, w, h, extra) {
    for (let v = Math.floor(cy / CHUNK); v * CHUNK < cy + h; v++) for (let u = Math.floor(cx / CHUNK); u * CHUNK < cx + w; u++)
      if (u >= 0 && v >= 0 && u < this.W * M / CHUNK && v < this.H * M / CHUNK) g.drawImage(this.chunk(u, v), u * CHUNK - cx, v * CHUNK - cy);
    const list = [...extra];
    for (const o of this.between(cy - 10, cy + h + 400)) {
      if (o.f) { const [k, x, y, dx, dy] = o.f; if (x < cx - 20 || x > cx + w + 20 || y > cy + h + 40) continue; const s = this.sprite(k + dx + ',' + dy, () => barrier(k, dx, dy, this.season)); list.push({ c: s.c, x: x - s.x, y: y - s.y, base: o.base }); continue; }
      if (o.b) { const b = o.b; if ((b.x + b.w) * M + 10 < cx || b.x * M - 10 > cx + w || b.y * M - 60 > cy + h) continue; const s = this.building(b, o.i); list.push({ c: s.c, x: b.x * M - s.ov - 1, y: o.base - s.c.height + 1, base: o.base }); }
      else { const [k, x, y] = o.t; if (x * M < cx - 40 || x * M > cx + w + 40 || o.base > cy + h + 80) continue; const s = this.thing(k, x, y); list.push({ c: s.c, x: x * M - s.dx, y: o.base - s.c.height + 1, base: o.base }); }
    }
    list.sort((a, b) => a.base - b.base);
    for (const o of list) g.drawImage(o.c, Math.round(o.x) - cx, Math.round(o.y) - cy);
    for (const d of this.bridge()) g.drawImage(d.c, d.x - cx, d.y - cy);
  }
  blocked(x, y) { // in pixels
    const i = Math.floor(x / M), j = Math.floor(y / M);
    if (i < 0 || j < 0 || i >= this.W || j >= this.H || this.solids.has(j * this.W + i)) return true;
    return this.edge(0, x, y) < -2 && this.edge(1, x, y) > 0 && this.edge(2, x, y) > 1;
  }
  street(x, y) {
    let name = '', near = 9; x /= M; y /= M;
    for (const [n, lines] of Object.entries(this.world.streets)) for (const l of lines) for (let i = 1; i < l.length; i++) {
      const [ax, ay] = l[i - 1], [bx, by] = l[i], u = bx - ax, v = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * u + (y - ay) * v) / (u * u + v * v || 1))), d = Math.hypot(ax + t * u - x, ay + t * v - y);
      if (d < near) { near = d; name = n; }
    }
    return name;
  }
  overview() { // one pixel per metre
    const [c, g] = mk(this.W, this.H), id = g.createImageData(this.W, this.H), S = SEASONS[this.season], col = { grass: S.g[0], meadow: S.g[1], pitch: S.g[2], forest: '#3f7f34', yard: S.path[0], sand: '#ecd69a', gravel: '#a39a8e' };
    for (const k in CROPS) col[k] = this.season === 'winter' ? '#c3d2e4' : CROPS[k][0]; const C = Object.fromEntries(Object.entries(col).map(([k, v]) => [k, rgb(v)]));
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) { const i = (y * this.W + x) * 4, e = this.edges; const k = e[i + 1] < 134 ? [244, 241, 234] : e[i + 2] < 128 ? rgb(S.path[2]) : e[i] < 134 ? [63, 143, 196] : C[this.world.land[this.land[(y * 2 * this.W * 2 + x * 2) * 4]]]; id.data.set([...k, 255], i); }
    g.putImageData(id, 0, 0);
    g.strokeStyle = '#4a4048'; g.lineWidth = 4; for (const l of this.world.rails) { g.beginPath(); l.forEach(p => g.lineTo(...p)); g.stroke(); }
    for (const t of this.world.things) if (['tree', 'spruce', 'willow', 'blossom'].includes(t[0])) R(g, t[1] - 3, t[2] - 7, 6, 6, S.leaf ? S.leaf[0][1] : '#a9bfd8');
    const roofs = { rot: '#b84a30', braun: '#8b5a3f', anthrazit: '#4c5362' }; for (const b of this.world.buildings) R(g, b.x, b.y, b.w, b.h, b.form === 'halle' || b.form === 'garage' ? '#8d8f9a' : roofs[b.roof]);
    return c;
  }
}
const PAINT = [...LACK, { m: '#e4e4e0', r: '#fbfbf8', d: '#a9aaa8' }, { m: '#9aa0a8', r: '#c0c5cc', d: '#666c76' }, { m: '#3c4250', r: '#5a6274', d: '#23272f' }];
// Garages and halls: a flat roof with a gate below.
function shed(form, w, h, mat, sn) {
  const hall = form === 'halle', wh = hall ? 40 : 24, D = Math.max(12, h - (hall ? 24 : 12)), ov = 2, W = w + 4, [c, g] = mk(W, D + wh);
  R(g, 0, 0, W, D, sn ? '#e8f0f9' : hall ? '#8f93a0' : '#9d978c');
  for (let i = 0; i < W * D / 60; i++) R(g, hash(i, w, 1) * W, hash(i, h, 2) * D, 3, 1, sn ? '#fff' : hall ? '#a2a6b2' : '#b0a99d');
  if (hall) for (let x = 24; x < W; x += 48) R(g, x, 0, 1, D, sn ? '#c3d2e4' : '#7a7e8b');
  R(g, 0, 0, W, 3, sn ? '#fff' : '#c4c0b6'); R(g, 0, 0, 3, D, sn ? '#fff' : '#c4c0b6'); R(g, W - 3, 0, 3, D, '#6f6b66'); R(g, 0, D - 3, W, 4, '#6f6b66');
  if (hall) { R(g, ov, D + 1, w, wh, '#c9ced6'); for (let x = 0; x < w; x += 6) R(g, ov + x, D + 1, 1, wh, '#aab0bb'); R(g, ov, D + wh - 8, w, 8, '#7b8494'); } else wall(g, ov, D + 1, w, wh, mat);
  R(g, ov, D + 1, w, 3, 'rgba(60,30,20,.35)');
  const gate = (x, a, b) => { R(g, x - 1, D + wh - b - 1, a + 2, b + 1, '#4a3a34'); R(g, x, D + wh - b, a, b, hall ? '#e4e0d6' : '#e9dfca'); for (let y = 4; y < b; y += 4) R(g, x, D + wh - b + y, a, 1, '#b9ae98'); };
  if (hall) { const n = Math.max(1, Math.floor(w / 90)); for (let i = 0; i < n; i++) { const x = ov + Math.round((i + .5) * w / n); gate(x - 14, 28, 28); if (w / n > 80) win(g, x + 24, D + 12, 0, null, sn, 14, 9); } }
  else { const a = Math.min(24, w - 6), n = Math.max(1, Math.floor(w / 32)); for (let i = 0; i < n; i++) gate(ov + Math.round((i + .5) * w / n - a / 2), a, 17); }
  return { c: outline(c), ov };
}
