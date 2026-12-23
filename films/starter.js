// Starter film: five short scenes and all five transitions. Copy it, rename it, change everything.
import * as THREE from 'three';
import { createFilm } from '../engine/film.js';
import { V, col, back, bump, clay, gloss, metal, text3, arrow, ring3, place, lerp, seg, out, inn, io, rnd, box, tex } from '../engine/light.js';
export default async function (env) {
  const F = await createFilm(env), { P, S, dur } = F, // scene starts follow the words: word number = share of the whole script
    N = F.words.length, cut = [0, 0.19, 0.35, 0.5, 0.69, 0.84].map((x, i) => (i ? S(Math.round(N * x)) - 0.12 : -1));

  // 1. letters slam down on a mirror
  { const s = F.stage('#ff1c0a', '#ff6a00', { halo: 0.7 }), w = text3('HELLO', P ? 1.15 : 1.9, 0.5, clay('#ffffff', { emissive: '#ffd9c0', emissiveIntensity: 0.35 })), L = w.userData.L, a = arrow(), r = ring3(s); s.add(w, a); r.rotation.x = -Math.PI / 2; F.cue(S(0) - 0.45, 'hit');
    F.scene({ at: cut[0], name: 'Hello', stage: s, draw: (t) => {
      L.forEach((l, i) => { const h = S(0) - 0.45 + i * 0.07, k = seg(t, h - 0.28, h), v = t - h; l.visible = k > 0; l.position.y = 0.05 + lerp(6, 0, inn(k)) + (v > 0 ? 0.3 * Math.abs(Math.sin(v * 9)) * Math.exp(-v * 7) : 0); l.rotation.set((1 - k) * 1.4, (1 - k) * 2 * (rnd(i) - 0.5), 0); });
      const o = t * 2.4; a.position.set(Math.cos(o) * 3, 2.6 + Math.sin(o * 0.7) * 0.4, Math.sin(o) * 1.6); a.scale.setScalar(0.7); a.rotation.y = -0.3; r.position.y = 0.3; r.userData.at(t, S(0) - 0.1, 8, 0.7);
      F.view(s, [0, 1.1, 0], lerp(-0.5, 0.35, io(seg(t, 0, cut[1]))), 0.2, 13, 6, 6.6, 8.6, { fov: 32 }); } });
    F.transition({ at: cut[1], kind: 'zoom', round: true, spot: () => F.letterHole(L[4]), color: '#b04cff', fly: 'cube' }); }

  // 2. a button gets clicked
  { const s = F.stage('#8a1cff', '#ff2a6a', { halo: 0.62 }), b = new THREE.Group(), body = box(5, 1.5, 0.9, 0.44, gloss('#ff1c0c', { emissive: '#ff1c0c', emissiveIntensity: 0.45 })), lab = text3('Make it', 0.6, 0.06, clay('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.2 })), sock = box(5.5, 2, 0.5, 0.5, gloss('#140a26')), a = arrow('#ffffff'), r = ring3(s, '#ff5a2a', 1.6), hit = cut[2] - 0.3; lab.position.set(0, -0.26, 0.48); body.add(lab); sock.position.z = -0.42; b.add(body, sock); s.add(b, a); F.cue(hit, 'click');
    F.scene({ at: cut[1], name: 'Click', stage: s, draw: (t) => { const pr = bump(t, hit, 0.16), m = io(seg(t, cut[1] + 0.1, hit)); b.position.y = 2.3; b.rotation.set(-0.1, lerp(-0.9, 0.12, back(seg(t, cut[1] - 0.25, cut[1] + 0.3))), 0); body.position.z = 0.1 - 0.4 * pr; a.position.set(lerp(5, 1.3, m), lerp(5, 2.3, m), lerp(4, 0.75, m) - 0.35 * pr); a.rotation.set(0.15, -0.35, 0.1); r.position.set(1.3, 2.3, 0.7); r.userData.at(t, hit, 5, 0.5); F.view(s, [0, 2.3, 0], lerp(0.5, 0.1, seg(t, cut[1], cut[2])), 0.12, 9, 4.6, 6.4, 8, { focus: 0.5 }); } });
    F.transition({ at: cut[2], kind: 'portal', spot: () => F.spot(r, 0.3), color: '#2aa0ff', fly: 'orb' }); }

  // 3. cards rush by, 4. a grid of tiles becomes a wave
  const card = (i) => { const t = tex(900, 560, (c) => { const g = c.createLinearGradient(0, 0, 900, 560); g.addColorStop(0, ['#ff2a6a', '#2a5aff', '#00c04a', '#ff7a1a'][i % 4]); g.addColorStop(1, '#120626'); c.fillStyle = g; c.fillRect(0, 0, 900, 560); c.fillStyle = '#fff'; c.font = '800 130px MR'; c.fillText(['Idea', 'Code', 'Light', 'Motion'][i % 4], 60, 470); }), g = new THREE.Group(), p = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 2.8), new THREE.MeshPhysicalMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 1, color: '#404040', clearcoat: 1 })); p.position.z = 0.09; g.add(box(4.6, 2.9, 0.16, 0.14, gloss('#140a26')), p); return g; };
  { const s = F.stage('#00a2ff', '#7a2cff', { halo: 0.6 }), C = Array.from({ length: 9 }, (_, i) => { const g = card(i); s.add(g); return g; });
    F.scene({ at: cut[2], name: 'Cards', stage: s, draw: (t) => { const m = 1.5 + io(seg(t, cut[2] - 0.2, cut[3] + 0.1)) * 5; C.forEach((g, i) => { const d = i - m; g.position.set(d * (P ? 2.7 : 3.6), 2.2 + Math.exp(-d * d) * 0.25, -Math.abs(d) * 0.7 + Math.exp(-d * d * 1.5)); g.rotation.y = Math.max(-0.95, Math.min(0.95, -d * 0.75)); }); F.view(s, [0, 2.2, 0], 0.12, 0.08, 10, 5.2, 6.4, 8.6, { focus: 1 }); } });
    F.transition({ at: cut[3], kind: 'flip', color: '#5aff5a', fly: 'cube' }); }
  { const s = F.stage('#2aff5a', '#c8ff1a', { halo: 0.4 }), N = 14, m = new THREE.InstancedMesh(box(0.9, 1, 0.9, 0.08, clay('#ffffff')).geometry, gloss('#1c9c10', { emissive: '#18ff08', emissiveIntensity: 0.08 }), N * N); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; s.add(m);
    F.scene({ at: cut[3], name: 'Wave', stage: s, draw: (t) => { let n = 0; for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) { const X = x - N / 2 + 0.5, Z = z - N / 2 + 0.5, h = 0.3 + 1.7 * Math.max(0, Math.sin(Math.hypot(X, Z) * 0.9 - t * 7)); place(m, n++, X, h / 2, Z, 0, 0, 0, 1, h, 1); } m.instanceMatrix.needsUpdate = true; F.view(s, [0, 0.8, 0], t * 0.5, 0.5, 13, 6.4, 7.4, 10); } });
    F.transition({ at: cut[4], kind: 'push', dir: [0, 1], color: '#ff3a8a', fly: 'orb' }); }

  // 5. product shot, 6. question
  { const s = F.stage('#ff2a8a', '#3a4cff', { halo: 0.7 }), k = new THREE.Mesh(new THREE.TorusKnotGeometry(1, 0.36, 260, 40), metal('#ffb060', { roughness: 0.16 })), pod = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.35, 90), gloss('#160a3a')); k.castShadow = pod.castShadow = pod.receiveShadow = true; pod.position.y = 0.18; s.add(k, pod);
    F.scene({ at: cut[4], name: 'Product', stage: s, draw: (t) => { k.position.y = 2.15 + Math.sin(t * 3) * 0.08; k.rotation.set(t * 1.2, t * 1.7, 0); k.scale.setScalar(0.9 * back(seg(t, cut[4] - 0.2, cut[4] + 0.25))); F.view(s, [0, 1.8, 0], lerp(-0.6, 0.6, io(seg(t, cut[4], cut[5]))), 0.16, 8.5, 4.6, 5.4, 7.4); } });
    F.transition({ at: cut[5], kind: 'shrink', color: '#7dffb0', fly: 'arrow' }); }
  { const s = F.stage('#7a1cff', '#ff2a4a', { halo: 0.62 }), w = text3('YOUR TURN', P ? 0.6 : 1.0, 0.35, gloss('#ffffff', { emissive: '#ffe4dc', emissiveIntensity: 0.42 })); s.add(w); F.cue(cut[5] + 0.4, 'hit'); F.flyby(cut[5] + 1.1, 'kettle'); F.flyby(dur - 0.5, 'orb');
    F.scene({ at: cut[5], name: 'You', stage: s, draw: (t) => { w.userData.L.forEach((l, i) => { const q = cut[5] - 0.05 + i * 0.05, k = back(seg(t, q, q + 0.4)); l.position.y = 1.2 + lerp(-2.5, 0, k) + Math.sin(t * 3 + i * 0.6) * 0.06; l.rotation.y = (1 - k) * 3; }); F.view(s, [0, 1.5, 0], -0.3 + Math.sin(t * 1.1) * 0.25, 0.12, 11.5, 5.6, 6.6, 9); } }); }
  return F.play();
}
