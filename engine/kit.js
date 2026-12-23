// Small toolbox: easing, materials, rounded boxes, canvas textures, labels.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TTFLoader } from 'three/addons/loaders/TTFLoader.js';
export const C = { ink: '#0b0c14', lime: '#C6F135', violet: '#4B3BFF', coral: '#FF5A36', cream: '#F3E9DA', sky: '#4C7DFF', pink: '#FF5FA8', gold: '#FFC933' };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => clamp((t - a) / (b - a));
export const out = (k) => 1 - Math.pow(1 - k, 4), inn = (k) => k * k * k, io = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2), spring = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.exp(-6 * k) * Math.cos(10 * k));
export const rnd = (n) => { const s = Math.sin(n * 91.7 + 13.3) * 43758.5453; return s - Math.floor(s); };
export const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.55, ...o });
export const glow = (color, k = 3) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });
export const box = (w, h, d, r, m) => { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 5, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m); x.castShadow = x.receiveShadow = true; return x; };
const ttf = await new TTFLoader().loadAsync('/fonts/ArchivoBlack.ttf'); export const font = new FontLoader().parse(ttf);
export function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export function label(text, bg, fg, h = 0.5) {
  const m = document.createElement('canvas').getContext('2d'); m.font = '800 90px MR'; const pw = Math.ceil(m.measureText(text).width) + 110, t = tex(pw, 150, (c) => { c.fillStyle = bg; c.beginPath(); c.roundRect(0, 0, pw, 150, 44); c.fill(); c.fillStyle = fg; c.font = '800 90px MR'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText(text, pw / 2, 80); });
  return new THREE.Mesh(new THREE.PlaneGeometry((h * pw) / 150, h), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
}
export function pill(text, bg, fg, h) { const l = label(text, bg, fg, h), w = l.geometry.parameters.width, g = new THREE.Group(), b = box(w + h * 0.24, h * 1.16, h * 0.42, h * 0.2, mat(bg, { clearcoat: 1 })); l.position.z = h * 0.22; g.add(b, l); g.userData.w = w + h * 0.24; return g; }
