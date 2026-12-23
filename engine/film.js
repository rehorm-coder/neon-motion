// Film builder: scenes, flowing transitions, objects flying past the camera, captions, frame counter.
// Usage: const F = await createFilm(env); F.scene(...); F.transition(...); return F.play();
import * as THREE from 'three';
import { rig, V, col, gloss, metal, box, text3, arrow, kettle, clamp, lerp, seg, out, io, rnd } from './light.js';
export async function createFilm({ W, H, words = [], dur, fps = 30, renderer, title = '', headline = '' }) {
  const R = rig(W, H, renderer), { P, stage, view } = R, asp = W / H, scenes = [], TR = [], cues = [];
  await Promise.all(['800 40px MR', 'italic 40px IS', '700 40px JB', '400 40px AB'].map((f) => document.fonts.load(f)));
  const S = (i) => words[Math.min(i, words.length - 1)]?.s ?? 0, E = (i) => words[Math.min(i, words.length - 1)]?.e ?? 0;
  // scene: { at, name, stage, draw(t) } — draw() moves things and must call F.view(...)
  const scene = (o) => { scenes.push(o); scenes.sort((a, b) => a.at - b.at); return o; };
  const cue = (t, kind) => cues.push({ t, kind }); // kind: hit | click | fly — the sound script reads these

  // ---- projecting 3D points to the screen, so a transition can start from a real object ----
  const pj = (v) => { const q = v.clone().project(R.cam); return [(q.x / 2) * asp, q.y / 2]; };
  // spot(object, half width, half height, local x, local y) → place on screen the camera dives into
  const spot = (o, hx, hy = hx, lx = 0, ly = 0) => { o.updateWorldMatrix(true, false); const c = pj(V(lx, ly, 0).applyMatrix4(o.matrixWorld)), a = pj(V(lx + hx, ly, 0).applyMatrix4(o.matrixWorld)), b = pj(V(lx, ly + hy, 0).applyMatrix4(o.matrixWorld)); return { p: c, h: [Math.max(0.004, Math.hypot(a[0] - c[0], a[1] - c[1])), Math.max(0.004, Math.hypot(b[0] - c[0], b[1] - c[1]))] }; };
  // hole of a 3D letter such as O, 0, D: spot for kind 'zoom' with round: true
  const letterHole = (letter) => { const m = letter.children[0]; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, r = (b.max.x - b.min.x) * 0.17; return spot(m, r, r * 1.5, 0, (b.min.y + b.max.y) / 2); };

  // ---- things that fly past the lens ----
  const FO = new THREE.Scene(), fc = new THREE.PerspectiveCamera(48, asp, 0.05, 60), pal = ['#ff2a6a', '#6a1cff', '#2a5aff', '#ff8a1a'];
  { const l = new THREE.DirectionalLight('#fff', 2.4), l2 = new THREE.DirectionalLight('#a04cff', 3); l.position.set(-4, 6, 8); l2.position.set(6, -2, -3); FO.add(l, l2); FO.environment = stage('#ff2a6a', '#3a4cff', { floor: false }).environment; FO.environmentIntensity = 1.1; }
  const makers = { cube: (i) => box(0.8, 0.8, 0.8, 0.1, metal(['#ff5a2a', '#5a4a58', '#ff2a12'][i % 3])), orb: (i) => new THREE.Mesh(new THREE.SphereGeometry(0.4, 40, 28), gloss(pal[i % 4])), arrow: (i) => arrow(pal[i % 4]), kettle: (i) => { const g = new THREE.Group(), k = kettle({ body: gloss(pal[i % 4]), trim: metal('#f0b45a'), grip: gloss('#0b0912'), plate: gloss('#0b0912') }); k.scale.setScalar(0.5); k.position.y = -0.5; g.add(k); return g; } };
  // F.maker('name', (i) => Object3D) adds your own flying object, about 1 unit big
  const maker = (name, fn) => { makers[name] = fn; };
  const swarm = (x, n) => { x.L = Array.from({ length: n }, (_, i) => { const o = makers[x.fly](i); o.traverse((m) => { m.castShadow = false; m.frustumCulled = false; }); o.visible = false; FO.add(o); return o; }); };
  // transition: { at, kind, color, fly, spot(), round, dir, before, after }
  //  push   both scenes travel together, dir [x,y] = where the content moves
  //  zoom   dive into spot() of the old scene; the new scene waits inside
  //  portal a neon ring opens from spot(), good for clicks
  //  flip   the picture turns over in tiles
  //  shrink the old scene shrinks into the middle of the new one
  const DEF = { push: [0.2, 0.2], zoom: [0.3, 0.2], portal: [0.2, 0.24], flip: [0.26, 0.3], shrink: [0.22, 0.34] };
  const transition = (o) => { const [a, b] = DEF[o.kind], x = { a: o.before ?? a, b: o.after ?? b, dir: [-1, 0], color: '#a04cff', ...o, T: o.at }; x.rim = col(x.color, 1); TR.push(x); cues.push({ t: o.at, kind: o.kind }); if (x.fly) swarm(x, 9); return x; };
  // a few objects flying by without a scene change
  const flyby = (at, fly, n = 6) => { const x = { T: at, a: -1, b: -1, kind: 'zoom', wide: 1.75, fly }; TR.push(x); cues.push({ t: at, kind: 'fly' }); swarm(x, n); };
  const flyers = (t) => { let any = false; for (const [n, x] of TR.entries()) (x.L || []).forEach((o, i) => { const st = x.T - 0.34 + rnd(n * 31 + i) * 0.34, k = seg(t, st, st + 0.42 + rnd(i + n) * 0.16); o.visible = k > 0 && k < 1; if (!o.visible) return; any = true; const a = rnd(n * 17 + i * 3) * 6.283, side = rnd(i * 7 + n) * 2 - 1, z = -3.2 - rnd(i * 5 + n) * 5, hh = Math.tan(0.419) * -z, ww = hh * asp, e = k + 0.1 * Math.sin(k * 6.283);
    if (x.kind === 'push') { const q = (e - 0.5) * 2.7; o.position.set(x.dir[0] * q * (ww + 0.8) + (x.dir[1] ? side * ww : 0), x.dir[1] * q * (hh + 0.8) + (x.dir[0] ? side * hh : 0), z); }
    else { const w = x.kind === 'shrink' ? 1 - k : k, r = (0.9 + rnd(i + n * 3) * 1.4) * (0.4 + w * 0.6) * (x.wide || 1), g = a + w * 0.9; o.position.set(Math.cos(g) * r * Math.max(0.75, Math.min(1.4, asp)), (Math.sin(g) * r) / Math.min(1, Math.max(0.6, asp)), lerp(-16, -0.6, w ** 0.8)); }
    o.rotation.set(a + t * 7 * (rnd(i) - 0.3), a * 2 + t * 8 * (rnd(i + 5) - 0.5), t * 5 * (rnd(i + 2) - 0.5)); o.scale.setScalar(0.65 + rnd(i + n * 9) * 0.5); }); return any; };
  const setup = (x, k) => {
    const m = { k, rim: x.rim.clone().multiplyScalar(2.2) }; if (x.kind === 'push') return { ...m, mode: 1, d: x.dir }; if (x.kind === 'flip') return { ...m, mode: 2, n: P ? [6, 10] : [12, 7] };
    const full = [asp / 2 + 0.03, 0.53], ex = (a, b, q) => Math.exp(lerp(Math.log(a), Math.log(b), q)); m.rim.multiplyScalar(Math.sin(Math.min(1, (1 - k) * 4) * 1.5708));
    if (x.kind === 'shrink') { const q = 1 - k, e = P ? [0.075, 0.129] : [0.15, 0.0872], h = [ex(e[0], full[0], q), ex(e[1], full[1], q)]; return { ...m, mode: 0, swap: true, c: [0, 0], cB: [0, 0], h, rad: Math.min(0.03, h[1] * 0.12), sA: ex(1, 3.2, q), pA: [0, 0], sB: Math.max(h[0] / full[0], h[1] / full[1]), fade: 1 - seg(k, 0.86, 1) }; }
    const { p, h: h0 } = x.spot ? x.spot() : { p: [0, 0], h: [0.05, 0.05] }, R1 = 0.5 * Math.hypot(asp, 1) + 0.04;
    if (x.kind === 'portal') { const r = lerp(0.001, R1 + Math.hypot(...p), k ** 1.3); return { ...m, mode: 0, c: p, pA: p, h: [r, r], rad: r, sA: 1 + k * 1.6, cB: [p[0] * (1 - k) * 0.6, p[1] * (1 - k) * 0.6], sB: lerp(1.7, 1, out(k)) }; }
    const c = [p[0] * (1 - k), p[1] * (1 - k)], h = x.round ? [ex(h0[0], R1, k), ex(h0[1], R1, k)] : [ex(h0[0], full[0], k), ex(h0[1], full[1], k)]; return { ...m, mode: 0, c, cB: c, pA: p, h, rad: x.round ? Math.min(...h) : Math.min(0.05, h[1] * 0.2) * (1 - k), sA: h[0] / h0[0], sB: x.round ? Math.min(1, Math.max(h[0] / (asp / 2), h[1] / 0.5)) : Math.max(h[0] / full[0], h[1] / full[1]) }; };

  // ---- captions (words with em: true are italic), frame counter, headline ----
  const over = new THREE.Scene(), oc = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -10, 10), U = (P ? W : H) / 1080;
  const layer = (h, y) => { const c = document.createElement('canvas'); c.width = W; c.height = Math.ceil(h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; const m = new THREE.Mesh(new THREE.PlaneGeometry(W, c.height), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false })); m.position.y = y; over.add(m); return { c, g: c.getContext('2d'), t, key: '' }; };
  const cap = layer(190 * U, P ? -H * 0.26 : -H * 0.385), hud = layer(70 * U, H / 2 - (P ? 250 : 52) * U), head = P && headline ? layer(260 * U, H / 2 - 370 * U) : null, SZ = P ? 68 : 52, total = Math.round(dur * fps);
  if (head) { const g = head.g; g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = `italic ${108 * U}px IS`; g.fillText(headline, W / 2, 130 * U); }
  const font = (w) => (w.em ? `italic ${SZ * 1.24 * U}px IS` : `700 ${SZ * U}px MR`), gap = SZ * 0.27 * U, groups = []; // a caption line breaks after punctuation, a pause or when it is too wide
  { const g = cap.g; let cur = [], w = 0; words.forEach((x, i) => { g.font = font(x); const q = g.measureText(x.w).width + gap; if (cur.length && w + q > W * 0.84) { groups.push(cur); cur = []; w = 0; } cur.push(i); w += q; if (/[.!?,:;]$/.test(x.w) || i === words.length - 1 || words[i + 1].s - x.e > 0.45) { groups.push(cur); cur = []; w = 0; } }); }
  const text = (t, name) => {
    const gi = groups.findIndex((q, i) => t >= S(q[0]) - 0.06 && t < Math.min(groups[i + 1] ? S(groups[i + 1][0]) - 0.06 : 1e9, E(q.at(-1)) + 0.5)), q = groups[gi] || [], st = q.map((i) => Math.round(out(seg(t, S(i) - 0.06, S(i) + 0.14)) * 20)), key = gi + ':' + st;
    if (key !== cap.key) { cap.key = key; const g = cap.g; g.clearRect(0, 0, W, cap.c.height); let w = -gap; for (const i of q) { g.font = font(words[i]); w += g.measureText(words[i].w).width + gap; } let x = (W - w) / 2; q.forEach((i, j) => { const k = st[j] / 20; g.font = font(words[i]); g.globalAlpha = k; g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 20 * U; g.fillStyle = '#fff'; g.fillText(words[i].w, x, (110 + (1 - k) * 16) * U); x += g.measureText(words[i].w).width + gap; }); g.globalAlpha = 1; cap.t.needsUpdate = true; }
    const n = Math.min(total, Math.floor(t * fps + 0.01) + 1), k2 = name + n; if (k2 !== hud.key) { hud.key = k2; const g = hud.g; g.clearRect(0, 0, W, hud.c.height); g.font = `600 ${(P ? 25 : 17) * U}px JB`; g.fillStyle = 'rgba(255,255,255,.85)'; g.textAlign = 'left'; g.fillText(`${title} / ${name}`, 50 * U, 42 * U); g.textAlign = 'right'; g.fillText(`frame ${String(n).padStart(4, '0')} of ${total}`, W - 50 * U, 42 * U); hud.t.needsUpdate = true; } };

  // ---- playback ----
  const play = () => {
    const own = (q) => { if (R.cam.parent !== q.stage) { q.stage.add(R.cam); R.cam.updateMatrixWorld(true); } }, before = (T) => scenes.filter((q) => q.at < T - 0.001).pop(), from = (T) => scenes.filter((q) => q.at <= T + 0.001).pop();
    const film = (t, i = 0, n = 1, T = t) => { const q = from(T) || scenes[0], x = TR.find((x) => x.a > 0 && T > x.T - x.a && T < x.T + x.b), a = x ? before(x.T) : q; R.jitter(i, n); const r = a.draw(Math.max(t, 0)) || {}; own(a); let mix;
      if (x) { const k = io(seg(t, x.T - x.a, x.T + x.b)), b = from(x.T); mix = { ...setup(x, k), next: () => { const z = b.draw(Math.max(t, 0)) || {}; own(b); return { scene: b.stage, camera: R.cam, bloom: 0.22, vig: 0.28, ...z }; } }; }
      if (i === 0) text(T, q.name); return { sat: 1.22, deep: 1, bloom: 0.22, vig: 0.28, scene: a.stage, camera: R.cam, overlay: over, overlayCam: oc, mix, over: flyers(t) ? { scene: FO, camera: fc } : null, ...r }; };
    film.cues = cues; return film; };
  return { P, S, E, words, dur, stage, view, scene, transition, flyby, maker, spot, letterHole, cue, play, cam: R.cam };
}
