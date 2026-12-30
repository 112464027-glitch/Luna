// 模組化角色零件。parts(config) 回傳 { 骨頭名稱: 幾何 }；每個部位獨立，任何組合都由零件拼出，不需要另做人物。
import * as THREE from 'three';
import { Kit, ball, box, cone, cyl, extrude, heart, torus } from '../world/kit.js';

const H = Math.PI / 2, { sin, cos, sqrt, max, min } = Math;
const shade = (hex, k) => `#${new THREE.Color(hex).multiplyScalar(k).getHexString()}`;
const lathe = (pts, n = 24, a = 0, len = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(max(r, 0.0001), y)), n, a, len);
// 旋轉體輪廓要由下往上，法線才會朝外
const shell = (pts, t, a, len) => lathe([...pts, ...pts.map(([r, y]) => [r - t, y]).reverse(), pts[0]], 36, a, len);
const limb = (k, r1, r2, len, color, y0 = 0) => k.add(cyl(r1, r2, len, 14), color, [0, y0 - len / 2, 0]).add(ball(r1, 14, 10), color, [0, y0, 0]).add(ball(r2, 14, 10), color, [0, y0 - len, 0]);
const sleeve = (k, r1, r2, len, color) => k.add(ball(r1, 14, 10), color, [0, 0, 0]).add(cyl(r1, r2, len, 14), color, [0, -len / 2, 0]);

const BODY = { slim: [0.9, 0.9, 0.88], average: [1, 1, 1], curvy: [1.12, 1.2, 1.16], broad: [1.17, 1.06, 1.14] }; // 胸、臀、四肢
const GENDER = { feminine: [0.95, 0.9, 1.04], neutral: [1, 0.97, 1], masculine: [1.1, 1.04, 0.95] }; // 肩、腰、臀
export function sizes(a) {
  const [bx, hx, lx] = BODY[a.body], [gs, gw, gh] = GENDER[a.gender];
  return { chest: 0.165 * bx * (0.6 + 0.4 * gs), waist: 0.142 * bx * gw, hip: 0.158 * hx * gh, shoulder: 0.196 * (0.55 + 0.45 * bx) * gs, arm: 0.047 * lx * (0.7 + 0.3 * gs), leg: 0.071 * lx * (0.6 + 0.4 * gh), legX: 0.082 * (0.4 + 0.6 * hx) };
}

// ── 頭 ──
const HEAD = [0.34, 0.33, 0.315], CY = 0.29;
const FACE = { round: [1.04, 0.98, 0.1, 1.6], oval: [0.96, 1.05, 0.2, 1.4], heart: [1.03, 1.01, 0.3, 1.3], square: [1.03, 0.98, -0.1, 1.2] };
function face(shape) {
  const [w, h, jaw, pow] = FACE[shape];
  const fx = (y) => w * (1 - jaw * max(0, -y) ** pow), fz = (y) => 1 - max(jaw, 0) * 0.35 * max(0, -y) ** pow;
  const at = (x, y, z, pad = 1) => [x * fx(y) * HEAD[0] * pad, y * h * HEAD[1] * pad, z * fz(y) * HEAD[2] * pad];
  return {
    at,
    skin(pad = 1, n = 52, m = 40) {
      const g = ball(1, n, m), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setXYZ(i, ...at(p.getX(i), p.getY(i), p.getZ(i), pad));
      g.computeVertexNormals();
      return g;
    },
    // 臉部正面 (x,y) 對應的表面深度
    z(x, y) { const Y = y / (h * HEAD[1]), X = x / (fx(Y) * HEAD[0]); return sqrt(max(0, 1 - X * X - Y * Y)) * fz(Y) * HEAD[2]; },
    chin: -h * HEAD[1],
  };
}
const EYE = { round: [1, 1, 0], almond: [1.12, 0.78, 0.16], large: [1.18, 1.22, 0], gentle: [1.06, 0.86, -0.16] };

function eyes(a, f) {
  const k = new Kit(), [sx, sy, tilt] = EYE[a.eyes], y = -0.035;
  for (const s of [-1, 1]) {
    const x = s * 0.122, z = f.z(x, y), yaw = s * 0.34, off = (dx, dy, dz) => [x + dx * cos(yaw) + dz * sin(yaw), dy, z - dx * sin(yaw) + dz * cos(yaw)];
    k.add(ball(0.05, 18, 12), '#fffdf8', off(0, 0, -0.004), [0, yaw, s * tilt], [sx, sy * 1.18, 0.32])
      .add(ball(0.036, 16, 12), a.eyeColor, off(-s * 0.003, -0.002, 0.007), [0, yaw, 0], [1, min(1.25, sy * 1.25), 0.3])
      .add(ball(0.021, 12, 10), '#1c1218', off(-s * 0.003, -0.002, 0.014), [0, yaw, 0], [1, min(1.25, sy * 1.25), 0.3])
      .add(ball(0.0105, 8, 6), '#ffffff', off(0.012, 0.017, 0.019), [0, yaw, 0], [1, 1, 0.4]);
    // 上睫毛線
    const lash = a.gender === 'masculine' ? 0.0055 : 0.0085;
    k.add(torus(0.051, lash, Math.PI * 0.86, 14), '#2a1b22', off(0, 0.002, 0.006), [0, yaw, s * tilt + 0.22], [sx, sy * 1.18, 0.8]);
    if (a.gender === 'feminine') k.add(cone(0.008, 0.032, 6), '#2a1b22', off(s * 0.052 * sx, 0.03 * sy + s * 0 + tilt * 0.04, 0.0), [0, yaw, -s * 1.05]);
  }
  return k.build();
}
function mouth(type, f) {
  const k = new Kit(), y = -0.158, z = f.z(0, y);
  if (type === 'cheerful') k.add(new THREE.CircleGeometry(0.047, 20, Math.PI, Math.PI), '#8e2f3e', [0, 0.014, 0.012]).add(new THREE.CircleGeometry(0.026, 14), '#f0828c', [0, -0.012, 0.0135], [0, 0, 0], [1, 0.55, 1]).add(box(0.07, 0.011, 0.004, 0.002), '#ffffff', [0, 0.009, 0.013]).add(torus(0.047, 0.0055, Math.PI, 18), '#7b2736', [0, 0.014, 0.011], [0, 0, Math.PI]);
  else if (type === 'gentle') k.add(torus(0.042, 0.0068, Math.PI * 0.8, 16), '#b04a55', [0, 0.024, 0.008], [0, 0, Math.PI * 1.1]);
  else if (type === 'calm') k.add(torus(0.075, 0.0066, Math.PI * 0.34, 14), '#a8505a', [0, 0.07, 0.008], [0, 0, Math.PI * 1.33]);
  else k.add(torus(0.045, 0.0068, Math.PI * 0.78, 16), '#a8424f', [0.012, 0.026, 0.008], [0, 0, Math.PI * 1.11 + 0.28]).add(ball(0.017, 10, 8), '#f0828c', [0.022, -0.02, 0.008], [0, 0, 0.2], [1, 1.15, 0.5]);
  return { geo: k.build(), at: [0, CY + y, z] };
}

function hair(k, a, f, hatOn) {
  const c = a.hairColor, d = shade(c, 0.82), s = a.hair, cap = f.skin(1.1);
  if (s === 'hijab') return hijab(k, a, f);
  // 髮帽往後上方偏移，露出來的交線就是髮際線
  k.add(cap, c, [0, CY + 0.045, -0.052]);
  const bang = (x, y, rz, w = 0.1, h = 0.05) => k.add(ball(1, 18, 12), c, [x, CY + y, f.z(x, y) - 0.012], [-0.42, x * 1.6, rz], [w, h, 0.05]);
  if (s === 'short') { bang(-0.09, 0.2, 0.35, 0.12, 0.055); bang(0.07, 0.215, -0.15, 0.14, 0.055); bang(0.18, 0.165, -0.75, 0.08, 0.045); }
  else if (s === 'curly') { for (const [x, y] of [[-0.2, 0.15], [-0.12, 0.2], [-0.03, 0.215], [0.07, 0.21], [0.16, 0.175], [0.22, 0.12]]) k.add(ball(0.062, 10, 8), c, [x, CY + y, f.z(x, y) - 0.015]); }
  else if (s === 'bob') for (const x of [-0.2, -0.135, -0.068, 0, 0.068, 0.135, 0.2]) bang(x, 0.17 - x * x * 1.2, -x * 1.4, 0.055, 0.09);
  else { bang(-0.13, 0.19, 0.5, 0.17, 0.085); bang(0.14, 0.185, -0.62, 0.15, 0.08); bang(0.02, 0.24, -0.1, 0.12, 0.06); }
  const R = HEAD[0] * FACE[a.face][0];
  // 兩側與後方的髮片
  const curtain = (bottom, flare, open = 1.15) => k.add(shell([[R * (0.9 + flare), bottom], [R * (1.08 + flare * 0.7), bottom + 0.05], [R * 1.1, CY - 0.1], [R * 1.08, CY + 0.06]], 0.06, open, Math.PI * 2 - open * 2), c, [0, 0, -0.03], [0, 0, 0], [1, 1, 0.92]);
  const locks = (bottom, r = 0.05, z = 0.105) => { for (const q of [-1, 1]) k.add(ball(1, 14, 12), c, [q * R * 0.985, (CY + 0.1 + bottom) / 2, z], [0, 0, q * 0.03], [r, (CY + 0.12 - bottom) / 2, r * 1.15]); };
  if (s === 'bob') { curtain(0.04, 0.04); locks(0.035, 0.052); }
  else if (s === 'long') { curtain(-0.3, -0.1); locks(-0.2, 0.052); }
  else if (s === 'ponytail') { k.add(torus(0.055, 0.022), '#e8477f', [0, CY + 0.2, -0.35], [0.5, 0, 0]).add(ball(1, 16, 12), c, [0, CY + 0.06, -0.47], [0.3, 0, 0], [0.095, 0.24, 0.1]).add(ball(1, 12, 10), d, [0, CY - 0.2, -0.45], [-0.15, 0, 0], [0.06, 0.13, 0.065]); }
  else if (s === 'bun') { const y = hatOn ? CY + 0.02 : CY + 0.38, z = hatOn ? -0.4 : -0.1; k.add(ball(0.135, 18, 14), c, [0, y, z], [0, 0, 0], [1, 0.9, 1]).add(torus(0.085, 0.024), d, hatOn ? [0, y, z + 0.09] : [0, y - 0.09, z], hatOn ? [0, 0, 0] : [H, 0, 0]); locks(0.16, 0.026, 0.075); }
  else if (s === 'braids') for (const q of [-1, 1]) { for (let i = 0; i < 6; i++) k.add(ball(0.062 - i * 0.005, 12, 10), i % 2 ? d : c, [q * (R * 0.93 - 0.008 * i), CY - 0.12 - i * 0.075, 0.03 + 0.022 * i], [0, 0, q * 0.3], [1.05, 0.85, 1]); k.add(torus(0.034, 0.014, Math.PI * 2, 14), '#e8477f', [q * (R * 0.93 - 0.045), CY - 0.56, 0.155], [H, 0, 0]).add(ball(1, 10, 8), c, [q * (R * 0.93 - 0.045), CY - 0.6, 0.158], [0, 0, 0], [0.034, 0.05, 0.034]); }
  else if (s === 'curly') { let i = 0; for (let y = -0.24; y < 0.33; y += 0.105) { const n = 11, rr = sqrt(max(0.02, 1 - (y / 0.42) ** 2)); for (let j = 0; j < n; j++, i++) { const t = 1.0 + ((j + (i % 2) * 0.4) / (n - 1)) * (Math.PI * 2 - 2.0); k.add(ball(0.088, 10, 8), (i * 7) % 3 ? c : d, [sin(t) * R * 1.1 * rr, CY + y + 0.03, cos(t) * R * rr - 0.04]); } } if (!hatOn) for (const [x, z] of [[0, 0], [0.12, 0.05], [-0.12, 0.05], [0.07, -0.13], [-0.07, -0.13], [0, 0.13]]) k.add(ball(0.09, 10, 8), c, [x, CY + 0.36, z - 0.04]); }
  else if (s === 'short') for (const q of [-1, 1]) k.add(ball(1, 10, 8), c, [q * R * 0.98, CY - 0.03, 0.06], [0, 0, 0], [0.026, 0.1, 0.055]);
}
function hijab(k, a, f) {
  const c = a.hijabColor, d = shade(c, 0.86);
  // 外層：把臉部開口的三角面拿掉，再用滾邊蓋住邊緣
  const g = f.skin(1.13, 72, 56).toNonIndexed(), p = g.attributes.position, keep = [];
  const ox = 0.245, oy = 0.265, cy = -0.03;
  for (let i = 0; i < p.count; i += 3) {
    let x = 0, y = 0, z = 0;
    for (let j = 0; j < 3; j++) { x += p.getX(i + j) / 3; y += p.getY(i + j) / 3; z += p.getZ(i + j) / 3; }
    if (z > 0 && (x / ox) ** 2 + ((y - cy) / oy) ** 2 < 1) continue;
    for (let j = 0; j < 3; j++) keep.push(p.getX(i + j), p.getY(i + j), p.getZ(i + j));
  }
  const cut = new THREE.BufferGeometry();
  cut.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3)); cut.computeVertexNormals();
  k.add(cut, c, [0, CY + 0.01, -0.015]);
  const rim = new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * Math.PI * 2, x = cos(t) * ox, y = cy + sin(t) * oy; return new THREE.Vector3(x, CY + y, f.z(x / 1.05, y / 1.05) + 0.016); }), true);
  k.add(new THREE.TubeGeometry(rim, 72, 0.027, 8, true), d);
  // 肩上的垂巾
  k.add(lathe([[0.285, -0.2], [0.29, -0.175], [0.262, -0.07], [0.235, 0.04], [0.27, 0.14]], 30), c, [0, 0, 0.005], [0, 0, 0], [1.02, 1, 0.92]);
  k.add(ball(1, 16, 12), d, [0.045, -0.055, 0.205], [0.25, 0, 0.55], [0.2, 0.05, 0.03]).add(ball(0.018, 10, 8), '#f3c64b', [-0.09, -0.005, 0.238]);
}
function hat(k, w, a, f) {
  const c = w.hatColor, d = shade(c, 0.8), big = a.hair === 'curly' ? 1.13 : 1.03, half = (r) => new THREE.SphereGeometry(r, 28, 12, 0, Math.PI * 2, 0, H), W = FACE[a.face][0] * big;
  const y = CY + 0.13;
  if (w.hat === 'cap') k.add(half(0.385), c, [0, y - 0.01, -0.035], [-0.1, 0, 0], [W, 0.86, 1.02]).add(torus(0.38, 0.014), d, [0, y - 0.005, -0.035], [H - 0.1, 0, 0], [W, 1.02, 1]).add(cyl(0.25, 0.25, 0.024, 28), d, [0, y + 0.025, 0.33], [0.22, 0, 0], [1, 1, 0.95]).add(ball(0.024, 10, 8), d, [0, y + 0.335, -0.06]);
  else if (w.hat === 'beret') k.add(ball(0.4, 28, 16), c, [0.045, y + 0.13, -0.05], [-0.14, 0, -0.2], [W, 0.38, 1]).add(cyl(0.012, 0.016, 0.06, 8), d, [0.085, y + 0.3, -0.07], [0, 0, -0.2]).add(torus(0.35, 0.028), d, [0, y + 0.045, -0.035], [H - 0.14, 0, 0], [W, 1, 1]);
  else if (w.hat === 'sunhat') k.add(half(0.385), '#f0d59a', [0, y + 0.01, -0.035], [-0.08, 0, 0], [W, 0.84, 1]).add(cyl(0.64, 0.66, 0.022, 36), '#f0d59a', [0, y + 0.025, -0.03], [-0.08, 0, 0]).add(cyl(0.392, 0.395, 0.07, 32), c, [0, y + 0.065, -0.035], [-0.08, 0, 0], [W, 1, 1]);
  else if (w.hat === 'beanie') k.add(half(0.39), c, [0, y, -0.035], [-0.12, 0, 0], [W, 0.98, 1]).add(torus(0.375, 0.045), d, [0, y + 0.015, -0.03], [H - 0.12, 0, 0], [W, 1, 1]).add(ball(0.075, 14, 10), '#fff8ee', [0, y + 0.41, -0.085]);
}
function glasses(k, type, f, arms) {
  if (type === 'none') return;
  const c = type === 'round' ? '#a8703c' : '#2b2433', y = -0.035, zs = f.z(0.122, y) + 0.05;
  for (const s of [-1, 1]) {
    const x = s * 0.122, yaw = s * 0.2;
    if (type === 'round') k.add(torus(0.082, 0.0095), c, [x, CY + y, zs], [0, yaw, 0]);
    else {
      for (const q of [-1, 1]) k.add(box(0.165, 0.016, 0.014, 0.005), c, [x, CY + y + q * 0.062, zs], [0, yaw, 0]).add(box(0.016, 0.135, 0.014, 0.005), c, [x + q * 0.078 * cos(yaw), CY + y, zs - q * 0.078 * sin(yaw)], [0, yaw, 0]);
      if (type === 'sun') k.add(box(0.15, 0.12, 0.012, 0.005), '#3d3350', [x, CY + y, zs], [0, yaw, 0]);
    }
    if (arms) k.add(box(0.012, 0.014, 0.22, 0.004), c, [s * 0.262, CY + y + 0.01, zs - 0.105], [0, -s * 0.6, 0]);
  }
  k.add(box(0.075, 0.013, 0.013, 0.005), c, [0, CY + y + 0.012, zs + 0.018]);
}

// ── 衣服 ──
const LONG = ['blouse', 'hoodie', 'cardigan', 'tunic'];
export function parts(cfg) {
  const a = cfg.appearance, w = cfg.clothing, m = sizes(a), skin = a.skin, f = face(a.face), out = {};
  const dress = w.dress !== 'none', topC = dress ? (w.dress === 'pinafore' ? '#fff8ee' : w.dressColor) : w.topColor, long = dress ? w.dress === 'gamis' : LONG.includes(w.top);
  const kit = (n) => (out[n] ||= new Kit());
  const pad = !dress && w.top === 'hoodie' ? 0.034 : !dress && w.top === 'cardigan' ? 0.026 : 0.016;

  // 軀幹
  const tucked = dress || w.bottom.includes('skirt'), S = kit('Spine'), prof = [[tucked ? m.waist * 1.02 : m.hip + 0.012, tucked ? -0.07 : -0.13], [m.waist, 0.05], [m.chest, 0.2], [m.chest * 0.99, 0.28], [m.shoulder * 0.74, 0.355], [0.075, 0.395]];
  const Z = [1, 1, 0.8], torso = (p2) => lathe(prof.map(([r, y], i) => [r + p2 * (i === 5 ? 0.5 : 1), y]), 28);
  S.add(cyl(0.056, 0.066, 0.12, 14), skin, [0, 0.42, 0]);
  if (!dress && w.top === 'stripe') {
    const at = (y) => { let i = 0; while (i < 4 && prof[i + 1][1] < y) i++; const [r0, y0] = prof[i], [r1, y1] = prof[i + 1]; return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0) + pad; };
    const lo = prof[0][1], st = (0.394 - lo) / 10; for (let i = 0; i < 10; i++) { const y0 = lo + i * st, y1 = y0 + st; S.add(lathe([[at(y0), y0], [at((y0 + y1) / 2), (y0 + y1) / 2], [at(min(y1, 0.394)), min(y1, 0.394)]], 28), i % 2 ? topC : '#fff8ee', [0, 0, 0], [0, 0, 0], Z); }
  } else if (!dress && w.top === 'cardigan') { const open = 0.36, sh = prof.map(([r, y], i) => [r + pad * (i === 5 ? 0.6 : 1), y]); S.add(torso(0.008), '#fff8ee', [0, 0, 0], [0, 0, 0], Z).add(shell(sh, 0.02, open, Math.PI * 2 - open * 2), topC, [0, 0, 0], [0, 0, 0], Z); for (const s of [-1, 1]) S.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sh.slice(0, 5).map(([r, y]) => new THREE.Vector3(s * sin(open) * r, y, cos(open) * r * 0.8))), 16, 0.012, 8), shade(topC, 0.84)); }
  else S.add(torso(pad), topC, [0, 0, 0], [0, 0, 0], Z);
  if (!tucked) S.add(torus(m.hip + 0.012 + pad - 0.004, 0.009, Math.PI * 2, 30), shade(topC, 0.88), [0, -0.128, 0], [H, 0, 0], [1, 0.8, 1]);
  const front = () => (m.chest + pad) * 0.8;
  if (!dress) {
    if (w.top === 'blouse') { for (const s of [-1, 1]) S.add(box(0.085, 0.045, 0.02, 0.008), shade(topC, 0.93), [s * 0.045, 0.378, 0.083], [0.5, s * 0.35, s * -0.5]); for (const y of [0.29, 0.2, 0.11]) S.add(ball(0.0105, 8, 6), '#8a6f9c', [0, y, front(y) + 0.006]); }
    if (w.top === 'hoodie') { S.add(torus(0.105, 0.045, Math.PI * 2, 24), shade(topC, 0.92), [0, 0.385, -0.02], [H - 0.35, 0, 0], [1, 0.95, 0.9]).add(box(0.17, 0.085, 0.03, 0.025), shade(topC, 0.9), [0, 0.06, (m.waist + pad) * 0.8 + 0.004]); for (const s of [-1, 1]) S.add(cyl(0.006, 0.006, 0.09, 6), '#fff8ee', [s * 0.035, 0.29, front(0.29) - 0.004], [-0.12, 0, 0]); }
    if (w.top === 'tunic') S.add(torus(0.082, 0.013, Math.PI * 2, 22), '#f3c64b', [0, 0.388, 0], [H, 0, 0]);
  } else if (w.dress === 'pinafore') { S.add(torso(pad + 0.01), w.dressColor, [0, -0.13, 0], [0, 0, 0], [1, 0.72, 0.8]); for (const s of [-1, 1]) S.add(box(0.04, 0.2, 0.02, 0.008), w.dressColor, [s * 0.075, 0.27, front(0.27) - 0.004], [-0.16, 0, 0]).add(ball(0.016, 8, 6), '#f3c64b', [s * 0.075, 0.2, front(0.2) + 0.012]); }
  else if (w.dress === 'gamis') S.add(box(0.05, 0.3, 0.02, 0.008), shade(w.dressColor, 0.82), [0, 0.2, front(0.2) + 0.002], [-0.05, 0, 0]);

  // 手臂
  for (const [side, s] of [['Left', 1], ['Right', -1]]) {
    const U = kit(`${side}Arm`), F = kit(`${side}ForeArm`), D = kit(`${side}Hand`), r = m.arm, q = pad * 0.75;
    limb(U, r, r * 0.86, 0.2, skin); limb(F, r * 0.86, r * 0.72, 0.18, skin);
    D.add(ball(1, 14, 10), skin, [0, -0.04, 0], [0, 0, 0], [0.036, 0.055, 0.046]).add(ball(1, 8, 6), skin, [-s * 0.004, -0.028, 0.042], [-0.5, 0, 0], [0.015, 0.032, 0.016]);
    if (long) { sleeve(U, r + q + 0.006, r + q, 0.2, topC); F.add(ball(r + q, 14, 10), topC).add(cyl(r + q, r * 0.8 + q + (w.dress === 'gamis' && dress ? 0.022 : 0.004), 0.18, 14), topC, [0, -0.09, 0]); F.add(torus(r * 0.78 + q + (dress ? 0.018 : 0), 0.0095, Math.PI * 2, 16), shade(topC, 0.86), [0, -0.178, 0], [H, 0, 0]); }
    else { sleeve(U, r + q + 0.008, r + q + 0.014, 0.115, topC); U.add(torus(r + q + 0.008, 0.008, Math.PI * 2, 16), shade(topC, 0.88), [0, -0.115, 0], [H, 0, 0]); }
  }

  // 髖部與腿
  const P = kit('Hips'), bot = dress ? w.dressColor : w.bottomColor, kind = dress ? (w.dress === 'gamis' ? 'longskirt' : 'skirt') : w.bottom;
  P.add(ball(1, 24, 16), bot, [0, 0.0, 0], [0, 0, 0], tucked ? [m.hip + 0.012, 0.115, m.hip * 0.86 + 0.012] : [m.hip, 0.115, m.hip * 0.78]);
    const K = kit('Skirt');
  if (kind.includes('skirt')) {
    const L = kind === 'skirt' ? 0.27 : 0.5, flare = kind === 'skirt' ? 0.13 : 0.15, wav = [[m.hip + flare, -L], [m.hip + flare + 0.004, -L + 0.02], [m.hip + 0.045, -0.1], [m.hip + 0.018, 0], [m.waist + 0.016, 0.075]];
    K.add(shell(wav, 0.012, 0, Math.PI * 2), bot, [0, 0, 0], [0, 0, 0], [1, 1, 0.94]).add(torus(m.hip + flare - 0.002, 0.01, Math.PI * 2, 36), shade(bot, 0.84), [0, -L + 0.012, 0], [H, 0, 0], [1, 0.94, 1]);
    P.add(cyl(m.waist + 0.02, m.waist + 0.024, 0.035, 24), shade(bot, 0.8), [0, 0.075, 0], [0, 0, 0], [1, 1, 0.82]);
  }
  if (!dress && w.top === 'tunic') K.add(shell([[m.hip + 0.072, -0.17], [m.hip + 0.045, -0.05], [m.waist + 0.024, 0.075]], 0.012, 0, Math.PI * 2), topC, [0, 0, 0], [0, 0, 0], [1, 1, 0.9]).add(torus(m.hip + 0.07, 0.009, Math.PI * 2, 34), '#f3c64b', [0, -0.165, 0], [H, 0, 0], [1, 0.9, 1]);
  for (const side of ['Left', 'Right']) {
    const U = kit(`${side}UpLeg`), L = kit(`${side}Leg`), F = kit(`${side}Foot`), r = m.leg;
    limb(U, r, r * 0.82, 0.27, skin); limb(L, r * 0.82, r * 0.6, 0.23, skin);
    if (kind === 'jeans') { sleeve(U, r + 0.012, r * 0.84 + 0.012, 0.27, bot); L.add(ball(r * 0.84 + 0.012, 14, 10), bot).add(cyl(r * 0.84 + 0.012, r * 0.66 + 0.012, 0.225, 14), bot, [0, -0.112, 0]).add(torus(r * 0.66 + 0.012, 0.009, Math.PI * 2, 16), shade(bot, 1.2), [0, -0.22, 0], [H, 0, 0]); }
    if (kind === 'wide') { sleeve(U, r + 0.014, r + 0.024, 0.27, bot); L.add(ball(r + 0.024, 14, 10), bot).add(cyl(r + 0.024, r + 0.05, 0.225, 16), bot, [0, -0.112, 0]); }
    if (kind === 'shorts') { sleeve(U, r + 0.016, r + 0.026, 0.17, bot); U.add(torus(r + 0.018, 0.009, Math.PI * 2, 16), shade(bot, 0.85), [0, -0.17, 0], [H, 0, 0]); }
    if (kind === 'skirt') sleeve(U, r + 0.014, r * 0.84 + 0.02, 0.2, bot);
    if (kind === 'longskirt') { sleeve(U, r + 0.016, r + 0.02, 0.27, bot); L.add(ball(r + 0.02, 14, 10), bot).add(cyl(r + 0.02, r + 0.03, 0.19, 16), bot, [0, -0.095, 0]); }
    // 鞋
    const c = w.shoesColor, d = shade(c, 0.78), sole = (col, y = -0.071) => F.add(box(0.105, 0.026, 0.2, 0.012), col, [0, y, 0.036]);
    if (w.shoes === 'sneakers') { sole(c === '#fff8ee' ? '#e8477f' : '#fff8ee'); F.add(ball(1, 16, 12), c, [0, -0.044, 0.04], [0, 0, 0], [0.055, 0.044, 0.1]).add(ball(1, 12, 10), c, [0, -0.02, -0.012], [0, 0, 0], [0.05, 0.045, 0.052]); for (const z of [0.05, 0.075]) F.add(box(0.05, 0.008, 0.009, 0.003), d, [0, -0.0035 - (z - 0.05) * 0.35, z], [0.3, 0, 0]); }
    else if (w.shoes === 'boots') { sole(d); F.add(ball(1, 16, 12), c, [0, -0.044, 0.04], [0, 0, 0], [0.056, 0.047, 0.1]).add(cyl(0.063, 0.055, 0.13, 16), c, [0, 0.02, -0.004]).add(torus(0.061, 0.011, Math.PI * 2, 18), d, [0, 0.085, -0.004], [H, 0, 0]); }
    else if (w.shoes === 'flats') { F.add(ball(1, 14, 10), skin, [0, -0.035, 0.024], [0, 0, 0], [0.044, 0.04, 0.08]).add(ball(1, 16, 12), c, [0, -0.058, 0.036], [0, 0, 0], [0.053, 0.027, 0.1]).add(ball(1, 12, 10), c, [0, -0.045, 0.1], [0, 0, 0], [0.043, 0.03, 0.042]).add(ball(0.012, 8, 6), d, [0, -0.02, 0.115]); }
    else { sole(d); F.add(ball(1, 14, 10), skin, [0, -0.042, 0.036], [0, 0, 0], [0.043, 0.034, 0.09]); for (const z of [0.085, 0.02]) F.add(torus(0.044, 0.0115, Math.PI, 14), c, [0, -0.052, z], [0, 0, 0], [1.02, 1.05 - z * 2.5, 1.6]); }
  }

  // 頭、臉、髮、配件
  const N = kit('Head'), ears = !['hijab', 'bob', 'long', 'curly'].includes(a.hair);
  N.add(f.skin(), skin, [0, CY, 0]).add(ball(1, 12, 10), shade(skin, 0.95), [0, CY - 0.088, f.z(0, -0.088) + 0.004], [0, 0, 0], [0.021, 0.017, 0.018]);
  for (const s of [-1, 1]) {
    const bx = s * 0.122, by = 0.068 + (a.eyes === 'large' ? 0.012 : 0);
    N.add(box(a.gender === 'masculine' ? 0.095 : 0.082, a.gender === 'masculine' ? 0.021 : 0.014, 0.014, 0.006), a.hair === 'hijab' ? '#3a2824' : shade(a.hairColor, 0.72), [bx, CY + by, f.z(bx, by) + 0.003], [-0.2, s * 0.36, -s * -0.1 - s * 0.16]);
    N.add(ball(1, 12, 10), new THREE.Color(skin).lerp(new THREE.Color('#ee5f78'), 0.38).getStyle(), [s * 0.185, CY - 0.108, f.z(0.185, -0.108) - 0.004], [0, s * 0.6, 0], [0.04, 0.024, 0.009]);
    if (cfg.profile.age >= 50) N.add(torus(0.05, 0.0035, Math.PI * 0.42, 10), shade(skin, 0.76), [s * 0.068, CY - 0.135, f.z(0.1, -0.13) + 0.004], [0, s * 0.3, s > 0 ? -0.7 : Math.PI + 0.7 - Math.PI * 0.42]); // 50 歲以上加上淺淺的笑紋
    if (ears) N.add(ball(1, 12, 10), skin, [s * HEAD[0] * FACE[a.face][0] * 0.99, CY - 0.045, 0.01], [0, 0, 0], [0.03, 0.056, 0.042]);
  }
  hair(N, a, f, w.hat !== 'none');
  hat(N, w, a, f); glasses(N, w.glasses, f, a.hair !== 'hijab');
  const ac = w.accessoryColor;
  if (w.accessory === 'earrings') for (const s of [-1, 1]) N.add(torus(0.026, 0.0075, Math.PI * 2, 16), ac, [s * (0.345 * FACE[a.face][0] + (ears ? 0.01 : 0.052)), CY - 0.135, a.hair === 'hijab' ? 0.09 : 0.05]);
  if (w.accessory === 'necklace') S.add(torus(0.108, 0.0078, Math.PI * 2, 28), ac, [0, 0.362, 0.022], [H - 0.42, 0, 0]).add(extrude(heart(0.05), 0.012, 0.006), ac, [0, 0.29, front(0.29) + 0.014]);
  if (w.accessory === 'scarf') S.add(torus(0.105, 0.042, Math.PI * 2, 26), ac, [0, 0.405, 0.005], [H - 0.1, 0, 0], [1.05, 1, 0.95]).add(box(0.075, 0.24, 0.032, 0.014), shade(ac, 0.92), [0.065, 0.27, front(0.27) + 0.022], [-0.06, 0, 0.1]);
  if (w.accessory === 'flower') { const [x, y] = [m.chest * 0.55, 0.3], z = front(0.27) * 0.94 + 0.01; for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2; S.add(ball(0.023, 10, 8), ac, [x + cos(t) * 0.028, y + sin(t) * 0.028, z], [0, 0, 0], [1, 1, 0.6]); } S.add(ball(0.018, 10, 8), ac === '#f3c64b' ? '#e8477f' : '#f3c64b', [x, y, z + 0.012]); }
  // 包包
  const bc = w.bagColor, bd = shade(bc, 0.78), back = -(m.chest + pad) * 0.8;
  if (w.bag === 'backpack') { S.add(box(0.27, 0.32, 0.15, 0.06), bc, [0, 0.18, back - 0.075]).add(box(0.2, 0.13, 0.05, 0.025), bd, [0, 0.11, back - 0.155]).add(torus(0.035, 0.01, Math.PI, 12), bd, [0, 0.335, back - 0.07]); for (const s of [-1, 1]) S.add(torus(0.13, 0.017, Math.PI, 16), bd, [s * m.shoulder * 0.62, 0.25, 0], [0, -H, 0], [0.98 * ((m.chest + pad) * 0.8 + 0.02) / 0.13, 1.1, 1]).add(box(0.034, 0.2, 0.02, 0.008), bd, [s * m.shoulder * 0.62, 0.16, front(0.16) - 0.006], [0.02, 0, 0]); }
  if (w.bag === 'crossbody') { const g = new THREE.TorusGeometry(1, 0.05, 8, 44).scale((m.chest + pad) * 0.8 + 0.014, 0.26, 0.3).rotateY(H); S.add(g, bd, [0.03, 0.16, 0], [0, 0, 0.62]); P.add(box(0.17, 0.13, 0.065, 0.028), bc, [m.hip + 0.045, 0.0, 0.03], [0, H - 0.25, 0]).add(box(0.174, 0.055, 0.07, 0.02), bd, [m.hip + 0.046, 0.042, 0.03], [0, H - 0.25, 0]).add(ball(0.013, 8, 6), '#f3c64b', [m.hip + 0.083, 0.012, 0.02]); }
  if (w.bag === 'tote') { const T = kit('LeftForeArm'); T.add(box(0.055, 0.2, 0.2, 0.02), bc, [0.0, -0.36, 0.0]).add(extrude(heart(0.07), 0.01, 0.004), '#fff8ee', [0.034, -0.36, 0], [0, H, 0]); for (const s of [-1, 1]) T.add(torus(0.055, 0.0085, Math.PI, 14), bd, [s * 0.018, -0.265, 0], [0, H, 0], [1, 1.1, 1]); }

  const geos = {};
  for (const [n, k] of Object.entries(out)) if (k.parts.length) geos[n] = k.build();
  geos.Eyes = eyes(a, f);
  const mo = mouth(cfg.personality.type, f);
  geos.Mouth = mo.geo;
  return { geos, sizes: m, mouthAt: mo.at, eyesAt: [0, CY - 0.035, 0] };
}
