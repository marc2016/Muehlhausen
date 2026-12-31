// The preview: the map of the game on a plain canvas, with a car to drive, an overview, seasons and feasts.
import { momentOf, wallClock } from '../../../frontend/src/map/calendar.ts';
import { Fireworks } from '../../../frontend/src/map/fireworks.ts';
import { CHUNK, CROPS, GameMap, M } from '../../../frontend/src/map/map.ts';
import { LACK, P, R, SEASONS, auto, disc, half, mk, person, put, raw, rgb } from '../../../frontend/src/map/art.ts';

// The village from above, one pixel per metre.
function overview(map) {
  // one pixel per metre
  const [c, g] = raw(map.W, map.H),
    id = g.createImageData(map.W, map.H),
    S = SEASONS[map.season],
    col = {
      grass: S.g[0],
      meadow: S.g[1],
      pitch: S.g[2],
      forest: '#3f7f34',
      yard: S.path[0],
      sand: '#ecd69a',
      gravel: '#a39a8e',
      concrete: '#b0aba0',
    }
  for (const k in CROPS)
    col[k] = map.season === 'winter' ? '#c3d2e4' : CROPS[k][0]
  const C = Object.fromEntries(
    Object.entries(col).map(([k, v]) => [k, rgb(v)]),
  )
  for (let y = 0; y < map.H; y++)
    for (let x = 0; x < map.W; x++) {
      const i = (y * map.W + x) * 4,
        e = map.images.edges
      const k =
        e[i + 1] < 134
          ? [244, 241, 234]
          : e[i + 2] < 128
            ? rgb(S.path[2])
            : e[i] < 134
              ? [63, 143, 196]
              : C[
                  map.world.land[map.images.land[y * 2 * map.W * 2 + x * 2]]
                ]
      const l =
        1 +
        Math.max(
          -0.25,
          Math.min(
            0.25,
            (((map.height(x * M + 48, y * M) -
              map.height(x * M - 48, y * M)) *
              0.6 +
              map.height(x * M, y * M + 48) -
              map.height(x * M, y * M - 48)) /
              96) *
              18,
          ),
        )
      id.data.set([...k.map((z) => z * l), 255], i)
    }
  g.putImageData(id, 0, 0)
  g.strokeStyle = '#4a4048'
  g.lineWidth = 4
  for (const l of map.world.rails) {
    g.beginPath()
    l.forEach((p) => g.lineTo(...p))
    g.stroke()
  }
  for (const t of map.world.things)
    if (['tree', 'spruce', 'willow', 'blossom'].includes(t[0]))
      R(g, t[1] - 3, t[2] - 7, 6, 6, S.leaf ? S.leaf[0][1] : '#a9bfd8')
  const roofs = {
    rot: '#b84a30',
    braun: '#8b5a3f',
    anthrazit: '#4c5362',
    grau: '#83868e',
    hell: '#c2c4c1',
    gruen: '#62ad86',
  }
  for (const b of map.world.buildings)
    R(
      g,
      b.x,
      b.y,
      b.w,
      b.h,
      b.form === 'halle' || b.form === 'garage' ? '#8d8f9a' : roofs[b.roof],
    )
  return c
}

// The pieces of the ground that were drawn so far.
const pieces = new Map()
function piece(map, u, v) {
  const key = u + ',' + v + ',' + map.season
  let c = pieces.get(key)
  if (!c) {
    pieces.set(key, (c = map.ground(u * CHUNK, v * CHUNK, CHUNK)))
    if (pieces.size > 160) pieces.delete(pieces.keys().next().value)
  }
  return c
}

// Everything in view, from back to front. `extra` are the cars and people: { c, x, y, base }.
function drawMap(map, g, cx, cy, w, h, extra) {
  for (let v = Math.max(0, Math.floor(cy / CHUNK)); v * CHUNK < Math.min(cy + h, map.H * M); v++)
    for (let u = Math.max(0, Math.floor(cx / CHUNK)); u * CHUNK < Math.min(cx + w, map.W * M); u++) put(g, piece(map, u, v), u * CHUNK - cx, v * CHUNK - cy);
  map.ripples(performance.now() / 1000, cx, cy, w, h, (x, y, dx, dy, a) => {
    g.globalAlpha = a * .75;
    for (let i = 0; i < 6; i++) R(g, half(x + dx * i) - cx, half(y + dy * i) - cy, i === 2 || i === 3 ? 1.5 : 1, .5, '#e6f7fc');
    g.globalAlpha = 1;
  });
  const list = [...map.view(cx, cy, w, h), ...extra].sort((a, b) => a.base - b.base);
  for (const o of [...list, ...map.bridge()]) put(g, o.c, half(o.x) - cx, half(o.y) - cy);
}

(async () => {
  const $ = id => document.getElementById(id), view = $('view'), out = view.getContext('2d');
  const pixels = async (src, bytes = 4) => { const i = new Image(); i.src = src; await i.decode(); const [c, g] = raw(i.width, i.height); g.drawImage(i, 0, 0); const { data } = g.getImageData(0, 0, i.width, i.height); return bytes === 4 ? data : data.filter((_, n) => n % 4 === 0); };
  const [world, land, edges, walks, heights] = await Promise.all([fetch('world.json').then(r => r.json()), pixels('land.png', 1), pixels('edges.png'), pixels('walks.png', 1), pixels('height.png')]);
  const today = momentOf(wallClock(new Date())), fireworks = new Fireworks();
  // The feasts to choose from; it begins with the one of today.
  const feasts = [['Alltag', false, 0, 0], ['Advent', true, 0, 0], ['Silvester', true, 1.5, 1]];
  let feast = today.night || today.rockets ? 2 : today.advent ? 1 : 0;
  const map = new GameMap(world, { land, edges, walks, heights }, today.season, feasts[feast][1]), start = { x: world.car.x * M, y: world.car.y * M };
  const car = { ...start, vx: 0, vy: 0, d: 0, f: 0 }, man = { x: 0, y: 0, d: 0, f: 0 }, puffs = [];
  let seen = { x: 0, y: 0, w: 0, h: 0 }, driving = true, zoom = 2, w = 0, h = 0, scene, g, small = overview(map);
  const seasons = Object.keys(SEASONS), touch = matchMedia('(pointer: coarse)').matches;
  function resize() {
    const r = devicePixelRatio || 1; view.width = innerWidth * r; view.height = innerHeight * r;
    zoom = 2 * Math.max(1, Math.round(Math.max(view.width / 640, view.height / 420) / 2)); // whole pixels
    w = Math.ceil(view.width / zoom); h = Math.ceil(view.height / zoom); [scene, g] = mk(w, h);
  }
  addEventListener('resize', resize); resize();
  // The car stands between its wheels; so much room it needs around that point.
  const fits = (x, y) => [[-15, -9], [0, -9], [15, -9], [-15, 0], [15, 0], [0, 0]].every(([a, b]) => !map.blocked(x + a, y + b));
  const free = (x, y) => [[-5, -4], [5, -4], [-5, 0], [5, 0]].every(([a, b]) => !map.blocked(x + a, y + b));
  function toggle() {
    if (driving) {
      if (Math.hypot(car.vx, car.vy) > 30) return;
      for (const [a, b] of [[0, 14], [-36, 0], [36, 0], [0, -26]]) if (free(car.x + a, car.y + b)) { Object.assign(man, { x: car.x + a, y: car.y + b, d: 0 }); car.vx = car.vy = 0; driving = false; break; }
    } else if (Math.hypot(man.x - car.x, man.y - car.y) < 60) driving = true;
    labels();
  }
  function labels() {
    $('act').textContent = driving ? 'Aussteigen' : 'Einsteigen';
    $('help').textContent = touch ? (driving ? 'Finger ziehen zum Fahren' : 'Finger ziehen zum Laufen, am Auto einsteigen') : (driving ? 'Pfeiltasten: fahren. E: aussteigen. M: Karte.' : 'Pfeiltasten: laufen. E: am Auto einsteigen. M: Karte.');
  }
  labels();
  const big = () => $('map').classList.toggle('big');
  $('map').onclick = e => { big(); e.currentTarget.blur(); }; $('act').onclick = e => { toggle(); e.currentTarget.blur(); };
  $('season').textContent = SEASONS[map.season].n; $('feast').textContent = feasts[feast][0];
  $('feast').onclick = e => { feast = (feast + 1) % 3; map.setSeason(map.season, feasts[feast][1]); $('feast').textContent = feasts[feast][0]; e.currentTarget.blur(); };
  $('season').onclick = e => { map.setSeason(seasons[(seasons.indexOf(map.season) + 1) % 4]); small = overview(map); $('season').textContent = SEASONS[map.season].n; e.currentTarget.blur(); };
  const names = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }, keys = new Set(), stick = { id: null, x: 0, y: 0 };
  addEventListener('keydown', e => { if (names[e.code]) { keys.add(names[e.code]); e.preventDefault(); } else if (!e.repeat && e.code === 'KeyE') toggle(); else if (!e.repeat && e.code === 'KeyM') big(); });
  addEventListener('keyup', e => keys.delete(names[e.code])); addEventListener('blur', () => keys.clear());
  view.addEventListener('pointerdown', e => { Object.assign(stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); view.setPointerCapture(e.pointerId); });
  view.addEventListener('pointermove', e => { if (e.pointerId === stick.id) { const x = e.clientX - stick.ox, y = e.clientY - stick.oy, l = Math.max(50, Math.hypot(x, y)); stick.x = x / l; stick.y = y / l; } });
  for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; } });

  const side = (o, x, y) => { if (Math.abs(x) > Math.abs(y) * 1.15) o.d = x < 0 ? 1 : 2; else if (Math.abs(y) > Math.abs(x) * 1.15) o.d = y < 0 ? 3 : 0; };
  function update(t) {
    let x = keys.has('r') - keys.has('l') + stick.x, y = keys.has('d') - keys.has('u') + stick.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } if (l < .15) x = y = 0;
    if (!driving) {
      if (x || y) { const a = man.x + x * 78 * t, b = man.y + y * 78 * t; if (free(a, man.y)) man.x = a; if (free(man.x, b)) man.y = b; side(man, x, y); man.f += t * 8; } else man.f = 0;
      return;
    }
    const road = map.edge(1, car.x, car.y) < 4 || map.edge(2, car.x, car.y) < 4, top = road ? 190 : 80, k = 1 - Math.exp(-t * (x || y ? 2.6 : 3.4));
    car.vx += (x * top - car.vx) * k; car.vy += (y * top - car.vy) * k;
    const a = car.x + car.vx * t, b = car.y + car.vy * t;
    if (fits(a, car.y)) car.x = a; else car.vx *= -.25;
    if (fits(car.x, b)) car.y = b; else car.vy *= -.25;
    const v = Math.hypot(car.vx, car.vy); if (v > 8 && (x || y)) side(car, car.vx, car.vy); car.f += v * t / 6;
    if (v > 20 && Math.random() < t * 14) puffs.push({ x: car.x - car.vx / v * 24, y: car.y - 4 - car.vy / v * 14, a: 1 });
  }
  function draw() {
    const me = driving ? car : man, clamp = (v, m) => half(Math.max(0, Math.min(m, v))), cx = clamp(me.x - w / 2, map.W * M - w), cy = clamp(me.y - 12 - h / 2, map.H * M - h);
    const extra = [], c = auto(LACK[0], car.d, car.f, driving);
    extra.push({ c, x: car.x - c.w / 2, y: car.y + 6 - c.h, base: car.y + 4 });
    if (!driving) { const p = person(P.du, man.d, Math.floor(man.f) % 4); extra.push({ c: p, x: man.x - p.w / 2, y: man.y + 1 - p.h, base: man.y }); }
    for (const p of puffs) extra.push({ c: puff, x: p.x - 3, y: p.y - 4 - (1 - p.a) * 8, base: p.y });
    map.setNight(!!feasts[feast][3]); drawMap(map, g, cx, cy, w, h, extra);
    seen = { x: cx, y: cy, w, h };
    if (feasts[feast][3]) {
      g.fillStyle = 'rgba(11,19,56,.68)'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
      for (const { x, y, size } of map.lamps(cx - 50, cy - 50, w + 100, h + 100)) for (const r of [1, .8, .6, .4, .2]) { g.fillStyle = 'rgba(255,197,106,.09)'; g.beginPath(); g.arc(x - cx, y - cy, size * r, 0, 7); g.fill(); }
      fireworks.draw((x, y, s, c, a) => { g.globalAlpha = a; g.fillStyle = '#' + c.toString(16).padStart(6, '0'); g.fillRect(half(x - s / 2 - cx), half(y - s / 2 - cy), s, s); });
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    out.imageSmoothingEnabled = false; out.drawImage(scene, 0, 0, w * zoom, h * zoom);
    // Prepare what comes next, one piece per frame.
    const dx = driving ? Math.sign(Math.round(car.vx / 30)) : 0, dy = driving ? Math.sign(Math.round(car.vy / 30)) : 0;
    if (dx || dy) ahead: for (let v = Math.floor((cy + dy * CHUNK) / CHUNK); v * CHUNK < cy + dy * CHUNK + h; v++) for (let u = Math.floor((cx + dx * CHUNK) / CHUNK); u * CHUNK < cx + dx * CHUNK + w; u++)
      if (u >= 0 && v >= 0 && u < map.W * M / CHUNK && v < map.H * M / CHUNK && !pieces.has(u + ',' + v + ',' + map.season)) { piece(map, u, v); break ahead; }
  }
  const puff = (() => { const [c, q] = mk(7, 7); q.globalAlpha = .5; disc(q, 3, 3, 3, 3, '#f4f0e6'); return c; })();
  $('mini').width = map.W / 4; $('mini').height = map.H / 4;
  const mini = $('mini').getContext('2d');
  function hud() {
    const me = driving ? car : man; $('street').textContent = map.street(me.x, me.y) || 'Mühlhausen'; $('high').textContent = Math.round(map.height(me.x, me.y)) + ' m ü. NN';
    mini.imageSmoothingEnabled = true; mini.drawImage(small, 0, 0, map.W / 4, map.H / 4);
    const r = $('map').classList.contains('big') ? 5 : 11, x = me.x / M / 4, y = me.y / M / 4; disc(mini, x | 0, y | 0, r, r, '#fff'); disc(mini, x | 0, y | 0, r - 2, r - 2, '#d2432f');
  }
  let last = performance.now(), next = 0;
  function frame(now) {
    let t = Math.min(.1, (now - last) / 1000); last = now;
    fireworks.update(t, seen, feasts[feast][2]);
    for (const p of puffs) p.a -= t * 1.6; while (puffs.length && puffs[0].a <= 0) puffs.shift();
    for (; t > 0; t -= 1 / 60) update(Math.min(t, 1 / 60));
    draw(); if (now > next) { hud(); next = now + 200; } requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.preview = { map, car, man, toggle, get driving() { return driving; } };
})().catch(e => { document.getElementById('street').textContent = 'Die Karte konnte nicht geladen werden: ' + e.message; });
