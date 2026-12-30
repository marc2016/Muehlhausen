// Houses as they stand in Mühlhausen today: brick or plaster, one to three storeys, gabled,
// hipped or flat roofs, white windows with roller shutters. Uses the helpers of art.js.
const BRICK = { rot: ['#8a4634', '#a95a43', '#b7664c', '#c67a5c'], dunkel: ['#5c332c', '#74433a', '#824c41', '#965c4e'], sand: ['#a88a62', '#c4a67a', '#d0b387', '#ddc49b'] };
const PLASTER = { weiss: ['#f3f0e8', '#e2ddd0'], creme: ['#f1e3bd', '#dfcd9f'], grau: ['#cfd0cf', '#b9bbbc'] };
const TILES = { rot: ['#8f3626', '#ab4630', '#c25a3c', '#6b2519'], braun: ['#5f3c2f', '#765040', '#8f6650', '#432820'], anthrazit: ['#3d4350', '#4c5362', '#626a7b', '#2a2e39'], snow: ROOF.snow };
function facade(g, x, y, w, h, kind) {
  const b = BRICK[kind], p = PLASTER[kind];
  if (b) {
    R(g, x, y, w, h, b[0]);
    for (let r = 0; r * 3 < h; r++) for (let i = -1; i * 6 < w; i++) { const a = Math.max(x, x + i * 6 + (r % 2) * 3), e = Math.min(x + i * 6 + (r % 2) * 3 + 5, x + w), k = hash(i, r, w); if (e > a) R(g, a, y + r * 3, e - a, Math.min(2, h - r * 3), k < .2 ? b[3] : k < .75 ? b[2] : b[1]); }
  } else if (p) { R(g, x, y, w, h, p[0]); for (let i = 0; i < w * h / 26; i++) R(g, x + hash(i, w) * (w - 2), y + hash(w, i) * h, 2, 1, p[1]); }
  else { wall(g, x, y, w, h, 'fach'); timber(g, x, y, w, h, 16); return; }
  R(g, x, y, 1, h, 'rgba(255,255,255,.18)'); R(g, x + w - 2, y, 2, h, 'rgba(40,20,20,.18)');
}
function pane(g, x, y, w, h, sn, shut) {
  R(g, x - 1, y - 1, w + 2, h + 2, '#4a4540'); R(g, x, y, w, h, '#fbfaf5');
  R(g, x + 1, y + 1, w - 2, h - 2, '#5c86a0'); R(g, x + 1, y + 1, w - 2, Math.max(2, h * .35 | 0), '#8fb9cf');
  line(g, x + 3, y + h - 3, x + 5, y + h - 6, 1, '#c6e2ee');
  if (w > 9) R(g, x + (w >> 1), y, 1, h, '#fbfaf5');
  if (shut) { R(g, x + 1, y + 1, w - 2, shut, '#d9d5ca'); for (let i = 2; i < shut; i += 2) R(g, x + 1, y + i, w - 2, 1, '#bdb8ab'); }
  R(g, x - 2, y + h + 1, w + 4, 2, sn ? '#fff' : '#b9b4a8');
}
const DOORS = ['#f4f2ea', '#6b3f28', '#3f4a58', '#3f6b4b', '#8c2f2a', '#2f5570'];
function entrance(g, x, y, c, sn) { // x is the middle, y the ground
  R(g, x - 8, y - 24, 16, 24, '#4a4540'); R(g, x - 7, y - 23, 14, 23, '#fbfaf5'); R(g, x - 5, y - 22, 10, 22, c);
  R(g, x - 3, y - 19, 6, 8, '#8fb9cf'); R(g, x - 3, y - 19, 6, 2, '#c6e2ee'); R(g, x + 3, y - 9, 1, 3, '#d8d3c0'); R(g, x - 5, y - 1, 10, 1, 'rgba(0,0,0,.35)');
  R(g, x - 11, y - 29, 22, 3, sn ? '#fff' : '#555b66'); R(g, x - 11, y - 26, 22, 1, '#2f333b'); R(g, x + 10, y - 19, 2, 4, '#f2d98a');
  R(g, x - 9, y - 1, 18, 2, '#c4c0b6');
}
function house(b, id, season) {
  const M_ = 8, w = b.w * M_, h = b.h * M_, sn = season === 'winter', r = n => hash(id, n, 77), ov = 5, W = w + ov * 2, p = TILES[sn ? 'snow' : b.roof];
  const wh = 10 + b.floors * 23, flat = b.shape === 'flat', front = b.ridge === 'front' && !flat, gh = front ? Math.round(w * .34) : 0, top = 14;
  const D = front ? Math.max(22, h - gh - Math.round(wh * .45)) : Math.max(flat ? 16 : 26, h - Math.round(wh * .5) + (flat ? 0 : 6));
  const H = top + D + gh + wh, [c, g] = mk(W, H), y0 = top + D + gh, cx = W / 2, shutter = i => r(i + 40) < .16 ? 6 : r(i + 40) < .3 ? 3 : 0;
  const slope = x => Math.round(Math.abs(x + .5 - cx) * .68);
  facade(g, ov, front ? top + D : y0 - 2, w, H - (front ? top + D : y0 - 2), b.wall);
  R(g, ov, H - 5, w, 5, BRICK[b.wall] ? '#6f6a66' : '#8d8b88'); R(g, ov, H - 5, w, 1, '#a5a29c');
  // Doors and windows, floor by floor.
  const doors = b.wing ? [] : front ? [w / 2] : b.doors === 2 ? [w / 2 - 13, w / 2 + 13] : [w * .32], gap = 24;
  for (let f = 0; f < b.floors; f++) {
    const y = H - 24 - f * 23, n = Math.max(1, Math.floor((w - 8) / gap));
    for (let i = 0; i < n; i++) {
      const x = ov + Math.round((i + .5) * w / n), wide = f === 0 && r(i + 9) < .3 && w / n > 26 ? 18 : 12;
      if (f === 0 && doors.some(d => Math.abs(ov + d - x) < 11 + wide / 2)) continue;
      pane(g, x - (wide >> 1), y, wide, 13, sn, shutter(i + f * 9));
      if (f === 0 && !sn && r(i + 60) < .16) flowers(g, x - 7, y + 14, 14, SEASONS[season].fl);
    }
  }
  if (b.floors > 1 && BRICK[b.wall]) for (let f = 1; f < b.floors; f++) R(g, ov, H - 5 - f * 23 + 1, w, 1, BRICK[b.wall][0]);
  doors.forEach((d, i) => entrance(g, ov + Math.round(d), H - 1, DOORS[(id + i * 2) % DOORS.length], sn));
  if (front) {
    if (gh > 24) pane(g, cx - 6, top + D + gh - 12, 12, 12, sn, shutter(3)); if (gh > 38) for (const s of [-1, 1]) pane(g, cx + s * 24 - 5, top + D + gh - 9, 10, 10, sn, 0);
    for (let x = 0; x < W; x++) g.clearRect(x, 0, 1, top + D + slope(x));
    for (let x = 0; x < W; x++) {
      const Y = top + D + slope(x), left = x < cx, q = left ? p : [p[3], p[0], p[1], p[3]];
      for (let y = Y - D; y < Y; y++) R(g, x, y, 1, 1, rpix(left ? x : W - x, y - Y + D * 4 + 6, q));
      R(g, x, Y, 1, 2, sn ? '#fff' : '#e8e4da'); R(g, x, Y + 2, 1, 1, '#8c887e'); if (x >= ov && x < W - ov) R(g, x, Y + 3, 1, 2, 'rgba(40,25,25,.3)');
    }
    R(g, cx - 1, top, 2, D, p[2]);
  } else if (flat) {
    R(g, 1, top, W - 2, D, sn ? '#e8f0f9' : '#8f8d8c'); for (let i = 0; i < W * D / 30; i++) R(g, 2 + hash(i, id) * (W - 6), top + hash(id, i) * D, 2, 1, sn ? '#fff' : hash(i, 3) < .5 ? '#a19f9c' : '#7d7b7b');
    R(g, 1, top, W - 2, 2, sn ? '#fff' : '#c9c7c2'); R(g, 1, top, 2, D, '#c9c7c2'); R(g, W - 3, top, 2, D, '#6c6a6b'); R(g, 1, y0 - 4, W - 2, 5, '#dedbd3'); R(g, 1, y0, W - 2, 1, '#6c6a6b'); if (w > 60) { R(g, W * .6, top + D * .3, 12, 8, '#dfeef4'); R(g, W * .6, top + D * .3, 12, 2, '#fff'); }
  } else {
    const hip = b.shape === 'hipped' ? Math.min(W * .28, D * .8) : 0;
    for (let y = 0; y < D; y++) { const inset = Math.round(hip * (1 - y / D)); for (let x = inset; x < W - inset; x++) { const side = hip && (x < hip * (1 - y / D) + 0 || x >= W - hip * (1 - y / D)); R(g, x, top + y, 1, 1, side ? p[3] : rpix(x, y, p)); } if (hip) { R(g, inset, top + y, 2, 1, p[2]); R(g, W - inset - 2, top + y, 2, 1, p[3]); } }
    R(g, hip, top, W - hip * 2, 2, p[2]); if (!hip) { R(g, 0, top, 1, D, sn ? '#fff' : '#d8d4ca'); R(g, W - 1, top, 1, D, '#6a655f'); }
    R(g, 0, y0 - 1, W, 1, sn ? '#fff' : '#cfd2d6'); R(g, 0, y0, W, 2, '#8a8f97'); R(g, ov, y0 + 2, w, 3, 'rgba(40,25,25,.35)'); // gutter
    // Dormers, roof windows and solar panels.
    const k = r(5), room = W - hip * 2 - 40;
    if (D > 38 && b.floors < 3 && k < .3 && room > 30) { const n = room > 90 ? 2 : 1; for (let i = 0; i < n; i++) dormer(g, Math.round(hip + 20 + (i + .5) * room / n) - 11, y0 - 27, p, b.wall, sn); }
    else if (k < .58 && D > 32) { for (let x = hip + 16; x < W - hip - 40; x += 34) { R(g, x, y0 - 24, 9, 12, '#2f333b'); R(g, x + 1, y0 - 23, 7, 10, sn ? '#eef5fc' : '#7fa9c0'); R(g, x + 1, y0 - 23, 7, 3, '#b9d8e6'); } }
    else if (k < .84 && D > 30 && !sn && room > 30) { const n = Math.floor(Math.min(room, 96) / 11), m = Math.min(3, Math.floor((D - 14) / 10)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = Math.round(hip + 12 + i * 11), y = top + 7 + j * 10; R(g, x, y, 11, 10, '#8a93a5'); R(g, x + 1, y + 1, 9, 8, '#1f2c4c'); R(g, x + 1, y + 1, 9, 1, '#3c5284'); R(g, x + 5, y + 1, 1, 8, '#31446f'); } }
  }
  if (!flat && !b.wing) { const x = Math.round(front ? cx + 9 : W * (.68 + r(6) * .12)), y = front ? Math.round(top + D * .25) - 6 : 2; R(g, x, y, 9, 17, sn ? '#7a5148' : '#6d4a42'); R(g, x + 6, y, 3, 17, '#523530'); for (let i = 4; i < 17; i += 4) R(g, x, y + i, 9, 1, '#4c312c'); R(g, x - 1, y, 11, 3, sn ? '#fff' : '#9a9692'); R(g, x + 3, y, 3, 1, '#2a2020'); }
  if (!front && r(7) < .3) { const x = W - 20, y = y0 - 13; disc(g, x, y, 4, 4, '#d9dbde'); disc(g, x + 1, y, 2, 2, '#b3b7bd'); R(g, x, y + 4, 1, 4, '#6a6f78'); }
  R(g, ov + 1, y0, 2, H - y0 - 1, '#9aa0a8'); R(g, ov + 2, y0, 1, H - y0 - 1, '#6f757e'); // downpipe
  return { c: outline(c, '#2f2220'), ov };
}
function dormer(g, x, y, p, kind, sn) {
  R(g, x, y + 6, 23, 18, BRICK[kind] ? '#e9e5da' : (PLASTER[kind] || ['#f4e8cc'])[0]); R(g, x, y + 6, 23, 1, 'rgba(0,0,0,.25)'); pane(g, x + 5, y + 9, 13, 11, sn, 0);
  R(g, x - 3, y, 29, 6, p[1]); R(g, x - 3, y, 29, 2, p[2]); R(g, x - 3, y + 6, 29, 1, sn ? '#cfdeee' : '#e8e4da');
}
/* Fences, hedges and walls: one piece from (0, 0) to (dx, dy) */
const BARRIERS = { fence: 11, white: 11, mesh: 13, pasture: 12, hedge: 13, low_wall: 8, stone: 12, noise: 26 };
function barrier(kind, dx, dy, season) {
  const up = BARRIERS[kind], pad = 5, w = Math.abs(dx) + pad * 2, h = Math.abs(dy) + up + 6, [c, g] = mk(w, h), sn = season === 'winter';
  const n = Math.max(Math.abs(dx), Math.abs(dy), 1), X = i => pad + (dx < 0 ? -dx : 0) + dx * i / n | 0, Y = i => up + 2 + (dy < 0 ? -dy : 0) + dy * i / n | 0;
  const order = [...Array(n + 1).keys()]; if (dy < 0) order.reverse();
  const flat = Math.abs(dx) >= Math.abs(dy);
  for (const i of order) {
    const x = X(i), y = Y(i), post = i === 0 || i === (n >> 1);
    if (kind === 'fence' || kind === 'white') { const a = kind === 'white' ? ['#f4f2ea', '#c9c6bb', '#fff'] : ['#a87442', '#7a4a2a', '#d8a56a']; R(g, x, y - 8, 1, 2, a[1]); R(g, x, y - 4, 1, 2, a[1]); if (i % 4 < 2) { R(g, x, y - 10, 1, 10, i % 4 ? a[1] : a[0]); R(g, x, y - 11, 1, 1, sn ? '#fff' : a[2]); } if (!flat && i % 4 < 2) R(g, x - 1, y - 10, 2, 9, a[0]); }
    else if (kind === 'mesh') { R(g, x, y - 11, 1, 1, '#4f7a5c'); R(g, x, y - 1, 1, 1, '#4f7a5c'); if (i % 3 === 0) R(g, x, y - 11, 1, 11, '#6f9a7caa'); R(g, x, y - 6, 1, 1, '#6f9a7c'); if (post) R(g, x - 1, y - 13, 2, 14, '#3d6349'); }
    else if (kind === 'pasture') { R(g, x, y - 9, 1, 1, '#d8d2c4'); R(g, x, y - 5, 1, 1, '#d8d2c4'); if (i === 0) { R(g, x - 1, y - 12, 3, 13, '#7a5636'); R(g, x - 1, y - 12, 1, 13, '#a8794c'); R(g, x - 1, y - 12, 3, 1, sn ? '#fff' : '#c99a66'); } }
    else if (kind === 'hedge') { const q = sn ? ['#a9bfd8', '#cddcec', '#fff'] : season === 'herbst' ? ['#6a5a28', '#8a7a34', '#b09a48'] : ['#23562f', '#34783a', '#58a045'], k = hash(i, dx, 3); R(g, x - 4, y - 11 + (k < .3 ? 1 : 0), 8, 12, q[0]); R(g, x - 4, y - 11, 7, 8, q[1]); R(g, x - 4, y - 12 + (k < .4 ? 1 : 0), 7, 4, k < .5 ? q[2] : q[1]); if (k > .7) R(g, x - 2, y - 6, 2, 2, q[2]); }
    else if (kind === 'low_wall') { R(g, x - 2, y - 6, 4, 7, i % 6 === 0 ? '#7a4335' : '#a35d47'); R(g, x - 2, y - 3, 4, 1, '#7a4335'); R(g, x - 3, y - 8, 5, 2, sn ? '#fff' : '#cfcabd'); }
    else if (kind === 'stone') { R(g, x - 2, y - 10, 4, 11, i % 7 === 0 ? '#6f6c68' : '#96928b'); R(g, x - 2, y - 11, 4, 2, '#c4c0b6'); }
    else { R(g, x - 1, y - 24, 3, 25, i % 5 === 0 ? '#7c8a72' : '#a5b29a'); R(g, x - 1, y - 25, 3, 2, '#c9d1c0'); if (post) R(g, x - 1, y - 26, 3, 27, '#5f6a5a'); }
  }
  return { c: outline(c, kind === 'mesh' || kind === 'pasture' ? 'rgba(40,40,30,.25)' : '#2f2a20'), x: X(0) + 1, y: Y(0) + 1 };
}
/* Things in gardens and streets; the last row is the ground */
const PROPS = {
  flowerbed(g, S, sn) { disc(g, 13, 10, 13, 5, sn ? '#cddcec' : '#6d4a30'); if (S.fl) for (let i = 0; i < 16; i++) { const x = 3 + hash(i, 1) * 20 | 0, y = 5 + hash(i, 2) * 7 | 0; R(g, x, y, 1, 4, '#3f8a35'); R(g, x - 1, y - 2, 3, 3, S.fl[i % 4]); R(g, x, y - 1, 1, 1, '#ffe88a'); } return [28, 16]; },
  vegetables(g, S, sn) { R(g, 0, 0, 36, 22, sn ? '#cddcec' : '#7b5133'); for (let r = 0; r < 4; r++) { R(g, 0, r * 6 + 4, 36, 1, sn ? '#b7cbe2' : '#5f3c26'); if (!sn) for (let i = 0; i < 6; i++) { R(g, 2 + i * 6, r * 6, 4, 4, r % 2 ? '#58a045' : '#7cc24c'); R(g, 3 + i * 6, r * 6, 2, 1, '#b5e07a'); if (r === 1) R(g, 3 + i * 6, r * 6 + 2, 1, 1, '#e2572f'); } } return [36, 22]; },
  table(g, S, sn) { for (const x of [2, 30]) { R(g, x, 26, 6, 3, '#d9d5ca'); R(g, x, 29, 1, 5, '#8a8f98'); R(g, x + 5, 29, 1, 5, '#8a8f98'); } R(g, 11, 24, 16, 5, '#c98f58'); R(g, 18, 10, 2, 24, '#8a8f98'); const c = sn ? '#fff' : ['#d2432f', '#f4f2ea']; for (let i = 0; i < 6; i++) for (let y = 0; y < 9; y++) { const a = 18 * (y + 2) / 10; R(g, 19 - a + i * a / 3, 2 + y, a / 3 + 1, 1, sn ? c : c[i % 2]); } return [38, 34]; },
  trampoline(g) { for (const x of [3, 18, 33]) R(g, x, 14, 2, 14, '#5a6270'); disc(g, 18, 17, 17, 7, '#2f63a8'); disc(g, 18, 17, 14, 5, '#23262e'); for (const x of [2, 11, 25, 34]) R(g, x, 0, 1, 17, '#6a7280'); R(g, 2, 1, 33, 1, '#2f63a8'); return [38, 28]; },
  laundry(g, S, sn) { for (const x of [0, 40]) R(g, x, 0, 2, 26, '#8a8f98'); R(g, 0, 2, 42, 1, '#e8e4da'); if (!sn) [['#fff', 9, 12], ['#5a88b8', 7, 9], ['#e0a83c', 8, 13], ['#d2643f', 7, 8]].reduce((x, [c, w, h]) => (R(g, x, 3, w, h, c), R(g, x, 3, w, 1, 'rgba(0,0,0,.2)'), x + w + 1), 4); return [42, 26]; },
  woodpile(g, S, sn) { for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { R(g, i * 5, 3 + r * 4, 4, 4, '#a8794c'); R(g, i * 5 + 1, 4 + r * 4, 2, 2, '#e0b47c'); } R(g, -1, 0, 32, 3, sn ? '#fff' : '#5f6d5a'); return [30, 19]; },
  garden_shed(g, S, sn) { R(g, 2, 14, 30, 22, '#9a6a40'); for (let x = 2; x < 32; x += 4) R(g, x, 14, 1, 22, '#7a4f2c'); R(g, 0, 0, 34, 14, sn ? '#eef5fc' : '#4c5362'); R(g, 0, 0, 34, 2, sn ? '#fff' : '#6a7284'); R(g, 0, 13, 34, 1, '#2a2e39'); R(g, 7, 18, 9, 18, '#6b4528'); R(g, 14, 26, 1, 2, '#ffd75e'); R(g, 20, 19, 8, 8, '#f4f2ea'); R(g, 21, 20, 6, 6, '#7fa9c0'); return [34, 36]; },
  swing(g) { line(g, 5, 0, 0, 28, 2, '#c0503a'); line(g, 33, 0, 38, 28, 2, '#c0503a'); R(g, 4, 0, 32, 2, '#c0503a'); for (const x of [11, 23]) { R(g, x, 2, 1, 18, '#8a8f98'); R(g, x + 6, 2, 1, 18, '#8a8f98'); R(g, x - 1, 20, 9, 2, '#3f6f8a'); } return [40, 30]; },
  vending_machine(g) { R(g, 0, 0, 18, 32, '#3f7fc0'); R(g, 2, 2, 14, 17, '#dfeef4'); for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) R(g, 3 + i * 4, 4 + r * 5, 3, 3, ['#fff', '#f2c14a', '#d2432f'][(i + r) % 3]); R(g, 3, 22, 12, 5, '#23262e'); R(g, 0, 30, 18, 2, '#23262e'); return [18, 32]; },
  siren(g) { R(g, 7, 10, 3, 60, '#9aa0a8'); R(g, 1, 0, 15, 4, '#c4c8d0'); R(g, 3, 4, 11, 6, '#8a8f98'); return [17, 70]; },
  bollard(g) { R(g, 0, 0, 4, 11, '#f4f2ea'); R(g, 0, 3, 4, 3, '#d2432f'); return [4, 11]; },
  bicycle_parking(g) { for (let i = 0; i < 4; i++) { R(g, i * 9, 4, 1, 10, '#8a8f98'); R(g, i * 9 + 5, 4, 1, 10, '#8a8f98'); R(g, i * 9, 3, 6, 1, '#c4c8d0'); } disc(g, 6, 11, 4, 4, '#26242c'); disc(g, 18, 11, 4, 4, '#26242c'); disc(g, 6, 11, 2, 2, '#c4c8d0'); disc(g, 18, 11, 2, 2, '#c4c8d0'); line(g, 6, 10, 12, 5, 2, '#d2432f'); line(g, 12, 5, 18, 10, 2, '#d2432f'); return [36, 16]; },
  gate(g) { for (let y = 2; y < 12; y += 4) R(g, 0, y, 30, 1, '#9aa0a8'); for (const x of [0, 15, 29]) R(g, x, 0, 2, 14, '#6a7280'); return [31, 14]; },
  place_sign(g, S, sn) { R(g, 6, 16, 3, 16, '#9aa0a8'); R(g, 41, 16, 3, 16, '#9aa0a8'); R(g, 0, 0, 50, 19, '#2a2018'); R(g, 1, 1, 48, 17, '#ffd21f'); text(g, 'MÜHLHAUSEN', 5, 4, '#2a2018'); R(g, 13, 13, 24, 1, '#2a2018'); if (sn) R(g, 0, 0, 50, 2, '#fff'); return [50, 32]; },
};
function trafficLight(phase, sn) { // 0 red, 1 red and amber, 2 green, 3 amber
  const [c, g] = mk(11, 46); R(g, 4, 22, 3, 24, '#8a8f98'); R(g, 4, 22, 1, 24, '#c4c8d0'); R(g, 0, 0, 11, 24, '#23262e'); if (sn) R(g, 0, 0, 11, 2, '#fff');
  const on = [phase < 2, phase % 2 === 1, phase === 2], a = ['#ff4a3a', '#ffc02e', '#4be06a'], b = ['#5a2522', '#5c4a20', '#1f4a2c'];
  for (let i = 0; i < 3; i++) { disc(g, 5, 5 + i * 7, 3, 3, on[i] ? a[i] : b[i]); if (on[i]) R(g, 4, 3 + i * 7, 2, 1, '#fff'); }
  return { c: outline(c, '#15171c'), dx: 6 };
}
