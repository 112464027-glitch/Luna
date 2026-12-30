import * as THREE from 'three';
import { C, Kit, ball, box, cone, crescent, cyl, dome, extrude, heart, roof, torus } from './kit.js';

const H = Math.PI / 2;
const windowAt = (k, x, y, z, ry = 0, s = 0.42) => {
  k.add(box(s + 0.14, s + 0.18, 0.1), C.white, [x, y, z], [0, ry, 0]);
  k.add(box(s, s, 0.12, 0.03), C.glass, [x + Math.sin(ry) * 0.02, y, z + Math.cos(ry) * 0.02], [0, ry, 0]);
};
const lamp = (k, x, z, color = C.yellow) => {
  k.add(cyl(0.05, 0.08, 1.5, 8), C.navy, [x, 0.75, z]).add(ball(0.18, 12, 8), color, [x, 1.6, z]).add(cone(0.2, 0.14, 8), C.navy, [x, 1.8, z]);
};
const bench = (k, x, z, ry = 0) => {
  const at = (dx, y, dz) => [x + dx * Math.cos(ry) + dz * Math.sin(ry), y, z - dx * Math.sin(ry) + dz * Math.cos(ry)];
  k.add(box(1.1, 0.09, 0.4), C.wood, at(0, 0.36, 0), [0, ry, 0]).add(box(1.1, 0.34, 0.08), C.wood, at(0, 0.62, -0.2), [0, ry, 0]);
  for (const s of [-0.42, 0.42]) k.add(box(0.08, 0.36, 0.36), C.navy, at(s, 0.18, 0), [0, ry, 0]);
};
const bush = (k, x, z, s = 1, color = C.grassDark) => k
  .add(ball(0.42 * s, 12, 8), color, [x, 0.25 * s, z]).add(ball(0.3 * s, 10, 7), color, [x + 0.35 * s, 0.18 * s, z + 0.1]).add(ball(0.28 * s, 10, 7), color, [x - 0.34 * s, 0.16 * s, z + 0.05]);
const awning = (k, x, y, z, w, a, b, n = 6) => {
  for (let i = 0; i < n; i++) k.add(box(w / n, 0.07, 0.62, 0.03), i % 2 ? a : b, [x - w / 2 + (w / n) * (i + 0.5), y, z], [0.5, 0, 0]);
};
// 條紋圓錐篷頂
const tent = (k, r, h, y, a, b, n = 12, pos = [0, 0]) => {
  for (let i = 0; i < n; i++) {
    k.add(new THREE.ConeGeometry(r, h, 2, 1, true, (i / n) * Math.PI * 2, (Math.PI * 2) / n), i % 2 ? a : b, [pos[0], y + h / 2, pos[1]]);
    const t = ((i + 0.5) / n) * Math.PI * 2;
    k.add(ball(r * 0.135, 8, 6), i % 2 ? a : b, [pos[0] + Math.sin(t) * r * 0.95, y, pos[1] + Math.cos(t) * r * 0.95], [0, 0, 0], [1, 0.8, 1]);
  }
};

export function plaza() {
  const k = new Kit();
  k.add(cyl(4.1, 4.2, 0.12, 40), C.pathEdge, [0, 0.04, 0]).add(cyl(3.85, 3.85, 0.12, 40), C.path, [0, 0.07, 0]);
  for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; k.add(cyl(0.34, 0.34, 0.05, 12), i % 2 ? '#ffc4d8' : '#ffd98a', [Math.sin(t) * 3.2, 0.13, Math.cos(t) * 3.2]); }
  // 入口拱門
  for (const s of [-1, 1]) {
    k.add(cyl(0.62, 0.72, 2.9, 16), C.lilac, [s * 2.6, 1.45, -2.5]).add(cyl(0.76, 0.76, 0.24, 16), C.white, [s * 2.6, 2.95, -2.5])
      .add(cone(0.86, 1.5, 16), C.rose, [s * 2.6, 3.8, -2.5]).add(ball(0.14), C.yellow, [s * 2.6, 4.62, -2.5]);
    k.add(box(0.42, 0.66, 0.1, 0.2), C.navy, [s * 2.6, 1.7, -1.85]);
    k.add(box(1.0, 1.1, 0.5, 0.15), C.cream, [s * 3.7, 0.55, -2.5]);
    bush(k, s * 3.7, -1.5, 0.8);
    lamp(k, s * 3.3, 2.0);
    bench(k, s * 2.9, 0.6, -s * H);
  }
  k.add(torus(2.6, 0.28, Math.PI, 28), C.pink, [0, 2.35, -2.5], [0, 0, 0], [0.86, 0.72, 1]).add(torus(2.6, 0.14, Math.PI, 28), C.yellow, [0, 2.6, -2.42], [0, 0, 0], [0.88, 0.78, 1]);
  k.add(extrude(crescent(0.62), 0.22), C.yellow, [0.05, 5.05, -2.45], [0, 0, -0.35]);
  // Luna 的小舞台
  k.add(cyl(1.25, 1.4, 0.34, 28), C.pink, [0, 0.27, 0.9]).add(cyl(1.1, 1.1, 0.12, 28), C.white, [0, 0.48, 0.9]);
  return k.build();
}

// 分區大門：獨立的門框與雙開門，門朝 +z
export function gate(color) {
  const k = new Kit();
  k.add(box(2.1, 0.12, 1.0, 0.05), C.white, [0, 0.06, 0.18]).add(box(1.5, 1.98, 0.1, 0.04), '#fff6e2', [0, 1.05, -0.06]);
  for (const s of [-1, 1]) {
    k.add(box(0.24, 2.2, 0.34, 0.08), C.white, [s * 0.82, 1.15, 0]).add(ball(0.17), C.yellow, [s * 0.82, 2.72, 0]);
    k.add(box(0.66, 1.86, 0.12, 0.05), color, [s * 0.345, 1.03, 0.04]).add(box(0.44, 0.66, 0.05, 0.05), '#fff6e2', [s * 0.345, 1.45, 0.1]).add(box(0.44, 0.56, 0.05, 0.05), '#fff6e2', [s * 0.345, 0.62, 0.1]).add(ball(0.07, 12, 8), C.yellow, [s * 0.08, 1.02, 0.15]);
  }
  return k.add(box(2.1, 0.4, 0.46, 0.12), color, [0, 2.38, 0]).add(extrude(crescent(0.26), 0.12, 0.03), C.yellow, [0.02, 2.88, -0.05], [0, 0, -0.35]).build();
}

export function house(i) {
  const wall = ['#ffd9e4', '#fff1c9', '#cdeffd', '#e4dbff', '#ffe0c4', '#d5f3d8'][i];
  const top = [C.rose, C.orange, C.blue, C.purple, C.coral, C.teal][i];
  const k = new Kit(), tall = i % 2 ? 1.75 : 1.45, w = i % 3 === 1 ? 1.7 : 1.95;
  k.add(box(w + 0.3, 0.16, 2.1), C.stone, [0, 0.08, 0]).add(box(w, tall, 1.7, 0.1), wall, [0, tall / 2 + 0.1, 0]);
  if (i % 3 === 2) k.add(cone(1.62, 1.45, 4), top, [0, tall + 0.8, 0], [0, Math.PI / 4, 0], [1, 1, 0.92]);
  else k.add(roof(w, 1.15, 1.7), top, [0, tall + 0.08, 0]);
  k.add(box(0.56, 0.95, 0.14, 0.06), C.woodDark, [-0.36, 0.6, 0.86]).add(ball(0.05, 8, 6), C.yellow, [-0.18, 0.58, 0.96]);
  windowAt(k, 0.45, 0.95, 0.85);
  windowAt(k, w / 2, 0.95, 0, H);
  k.add(box(0.62, 0.16, 0.22), C.wood, [0.45, 0.56, 0.98]);
  for (const d of [-0.18, 0, 0.18]) k.add(ball(0.1, 8, 6), d ? C.pink : C.yellow, [0.45 + d, 0.7, 1.0]);
  if (i % 2) awning(k, -0.36, 1.28, 1.05, 0.95, C.white, top, 4);
  else k.add(box(0.28, 0.75, 0.28), C.cream, [0.5, tall + 0.85, -0.35]).add(box(0.36, 0.12, 0.36), top, [0.5, tall + 1.24, -0.35]);
  bush(k, w / 2 + 0.35, 0.9, 0.7);
  return k.build();
}
export function villageBase() {
  const k = new Kit();
  k.add(cyl(1.0, 1.05, 0.3, 20), C.stone, [0, 0.15, 0.5]).add(cyl(0.82, 0.82, 0.06, 20), C.water, [0, 0.3, 0.5]);
  for (const s of [-1, 1]) k.add(cyl(0.06, 0.06, 1.3, 8), C.wood, [s * 0.85, 0.8, 0.5]);
  k.add(roof(1.7, 0.6, 1.0), C.coral, [0, 1.4, 0.5]);
  lamp(k, -1.7, 2.7); lamp(k, 2.7, -0.7);
  bench(k, 0, -1.3);
  return k.build();
}

export function station() {
  const k = new Kit();
  k.add(box(5.4, 0.3, 3, 0.12), C.stone, [0, 0.15, -0.9]).add(box(5.4, 0.08, 0.28, 0.03), C.yellow, [0, 0.32, 0.42]);
  k.add(box(3.6, 1.7, 1.7, 0.1), '#fff1c9', [-0.5, 1.15, -1.3]);
  k.add(roof(1.9, 0.95, 3.8), C.teal, [-0.5, 1.98, -1.3], [0, H, 0]);
  k.add(box(0.7, 1.15, 0.14, 0.06), C.woodDark, [-0.5, 0.88, -0.44]);
  windowAt(k, -1.65, 1.15, -0.45, 0, 0.5); windowAt(k, 0.65, 1.15, -0.45, 0, 0.5);
  // 鐘塔
  k.add(box(1.15, 3.3, 1.15, 0.1), C.cream, [1.9, 1.9, -1.4]).add(cone(1.05, 1.3, 4), C.coral, [1.9, 4.2, -1.4], [0, Math.PI / 4, 0]);
  k.add(cyl(0.42, 0.42, 0.1, 24), C.white, [1.9, 2.95, -0.8], [H, 0, 0]).add(torus(0.42, 0.06), C.navy, [1.9, 2.95, -0.76]);
  k.add(box(0.05, 0.28, 0.05, 0.01), C.navy, [1.9, 3.06, -0.72]).add(box(0.2, 0.05, 0.05, 0.01), C.navy, [1.98, 2.95, -0.72]);
  // 探索用放大鏡
  k.add(torus(0.72, 0.14, Math.PI * 2, 28), C.rose, [-2.6, 3.35, -1.1]).add(cyl(0.68, 0.68, 0.05, 28), C.glass, [-2.6, 3.35, -1.1], [H, 0, 0]);
  k.add(cyl(0.12, 0.15, 2.4, 10), C.woodDark, [-2.6, 1.5, -1.1]);
  bench(k, -2.0, 0.0); lamp(k, 2.4, 0.1);
  // 環形鐵軌
  const [rx, rz, cz] = TRACK;
  for (let i = 0; i < 40; i++) {
    const t = (i / 40) * Math.PI * 2;
    k.add(box(0.7, 0.07, 0.16, 0.02), C.wood, [Math.cos(t) * rx, 0.07, cz + Math.sin(t) * rz], [0, -Math.atan2(rz * Math.sin(t), rx * Math.cos(t)), 0]);
  }
  for (const d of [-0.2, 0.2]) k.add(torus(1, 0.022, Math.PI * 2, 56), '#8c8aa5', [0, 0.13, cz], [H, 0, 0], [rx + d, rz + d, 1.6]);
  bush(k, 0, cz, 1.2, C.grassDark); bush(k, 1.1, cz + 0.2, 0.9, C.pink);
  return k.build();
}
export const TRACK = [3.3, 1.35, 2.35];
export function trainCar(first) {
  const k = new Kit();
  k.add(box(0.95, 0.2, 0.52), C.navy, [0, 0.27, 0]);
  if (first) {
    k.add(cyl(0.23, 0.23, 0.6, 14), C.rose, [0.16, 0.56, 0], [0, 0, H]).add(box(0.4, 0.66, 0.52), C.rose, [-0.27, 0.67, 0]).add(box(0.5, 0.09, 0.62), C.yellow, [-0.27, 1.04, 0])
      .add(cyl(0.11, 0.07, 0.28, 10), C.yellow, [0.3, 0.88, 0]).add(ball(0.09, 8, 6), C.yellow, [0.5, 0.56, 0]);
  } else k.add(box(0.85, 0.42, 0.5), C.blue, [0, 0.55, 0]).add(box(0.72, 0.12, 0.38), C.cream, [0, 0.78, 0]).add(ball(0.17, 10, 8), C.orange, [-0.18, 0.88, 0]).add(ball(0.17, 10, 8), C.pink, [0.18, 0.88, 0]);
  for (const x of [-0.28, 0.28]) for (const z of [-0.27, 0.27]) k.add(cyl(0.13, 0.13, 0.07, 12), C.yellow, [x, 0.2, z], [H, 0, 0]);
  return k.build();
}

export function clinic() {
  const k = new Kit();
  k.add(box(5.2, 0.2, 3.6, 0.1), C.stone, [0, 0.1, 0]);
  k.add(box(4.4, 2.2, 2.3, 0.18), C.white, [0, 1.25, -0.5]).add(box(2.0, 3.1, 2.6, 0.2), '#ffdbe7', [0, 1.7, -0.4]);
  k.add(box(4.65, 0.26, 2.55, 0.1), C.teal, [0, 2.45, -0.5]).add(box(2.25, 0.28, 2.85, 0.1), C.rose, [0, 3.35, -0.4]);
  k.add(extrude(heart(0.95), 0.2), C.rose, [0, 2.65, 1.0]);
  k.add(box(1.1, 1.25, 0.16, 0.06), C.glass, [0, 0.85, 0.9]).add(box(0.06, 1.25, 0.2, 0.02), C.white, [0, 0.85, 0.9]);
  awning(k, 0, 1.72, 1.2, 1.7, C.white, C.teal, 6);
  for (const s of [-1, 1]) { windowAt(k, s * 1.6, 1.35, 0.66, 0, 0.6); windowAt(k, s * 2.2, 1.35, -0.5, s * H, 0.6); bush(k, s * 1.9, 1.15, 0.9); }
  // 對話泡泡：兩個人在說話
  const bubble = (x, y, z, w, color, tail) => {
    k.add(box(w, w * 0.62, 0.34, 0.17), color, [x, y, z]).add(cone(0.2, 0.5, 3), color, [x + tail * w * 0.24, y - w * 0.4, z], [Math.PI, 0, tail * 0.35]);
    for (const d of [-1, 0, 1]) k.add(ball(0.095, 10, 8), C.white, [x + d * w * 0.24, y, z + 0.2]);
  };
  bubble(-1.45, 4.35, -0.3, 1.55, C.orange, -1); bubble(1.5, 4.65, -0.4, 1.3, C.blue, 1);
  k.add(cyl(0.05, 0.05, 1.3, 8), C.stone, [-1.6, 3.1, -0.4]).add(cyl(0.05, 0.05, 1.6, 8), C.stone, [1.6, 3.4, -0.5]);
  // 戶外諮詢桌
  for (const s of [-1, 1]) {
    const x = s * 2.7, z = 2.5;
    k.add(cyl(0.05, 0.05, 1.7, 8), C.white, [x, 0.85, z]).add(cyl(0.52, 0.52, 0.08, 18), C.cream, [x, 0.62, z]);
    tent(k, 0.95, 0.5, 1.6, C.white, s > 0 ? C.pink : C.teal, 8, [x, z]);
    for (const d of [-0.75, 0.75]) k.add(cyl(0.19, 0.15, 0.36, 12), C.orange, [x + d, 0.2, z]);
  }
  return k.build();
}

export function hub() {
  const k = new Kit();
  k.add(cyl(3.5, 4.3, 0.9, 32), C.grassDark, [0, 0.4, 0]).add(cyl(3.0, 3.1, 0.16, 32), C.path, [0, 0.9, 0]);
  for (let i = 0; i < 4; i++) k.add(box(1.7, 0.24, 0.5, 0.05), C.cream, [0, 0.12 + i * 0.24, 4.15 - i * 0.36]);
  k.add(cyl(2.1, 2.25, 1.5, 32), '#ece4ff', [0, 1.7, 0]).add(cyl(2.25, 2.25, 0.22, 32), C.purple, [0, 2.5, 0]).add(dome(2.1), '#c9b3ff', [0, 2.55, 0]);
  for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2; if (Math.cos(t) < 0.9) k.add(cyl(0.3, 0.3, 0.1, 18), C.glass, [Math.sin(t) * 2.15, 1.75, Math.cos(t) * 2.15], [H, 0, -t]).add(torus(0.3, 0.05, Math.PI * 2, 18), C.white, [Math.sin(t) * 2.18, 1.75, Math.cos(t) * 2.18], [0, t, 0]); }
  k.add(box(1.25, 1.35, 0.5, 0.2), C.white, [0, 1.6, 2.1]).add(box(0.9, 1.1, 0.5, 0.15), C.navy, [0, 1.52, 2.17]).add(ball(0.1, 10, 8), '#8ef3e2', [0.24, 1.55, 2.44]);
  for (const s of [-1, 1]) {
    k.add(cyl(0.42, 0.5, 2.2, 14), C.white, [s * 2.55, 2.0, -0.3]).add(dome(0.5), C.pink, [s * 2.55, 3.1, -0.3]).add(cyl(0.03, 0.03, 0.8, 6), C.navy, [s * 2.55, 3.9, -0.3]).add(ball(0.13, 10, 8), C.yellow, [s * 2.55, 4.35, -0.3]);
  }
  k.add(cyl(0.12, 0.2, 0.7, 10), C.white, [0, 4.9, 0]);
  return k.build();
}
export const moon = () => new Kit().add(extrude(crescent(1.05), 0.42, 0.12), C.yellow, [0, 0, 0], [0, 0, -0.4]).build();
export const ring = () => { const k = new Kit().add(torus(2.75, 0.07, Math.PI * 2, 56), '#8ef3e2', [0, 0, 0], [H, 0, 0]); for (let i = 0; i < 3; i++) { const t = (i / 3) * Math.PI * 2; k.add(ball(0.2, 12, 8), [C.pink, C.yellow, C.blue][i], [Math.cos(t) * 2.75, 0, Math.sin(t) * 2.75]); } return k.build(); };

export function carousel() {
  const base = new Kit(), top = new Kit();
  base.add(cyl(2.35, 2.5, 0.3, 32), C.blue, [0, 0.15, 0]).add(cyl(2.2, 2.2, 0.08, 32), C.cream, [0, 0.33, 0]);
  top.add(cyl(0.5, 0.6, 2.5, 16), C.yellow, [0, 1.5, 0]);
  tent(top, 2.45, 1.25, 2.6, C.white, C.rose, 16);
  top.add(ball(0.2), C.yellow, [0, 3.95, 0]);
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * Math.PI * 2, x = Math.cos(t) * 1.6, z = Math.sin(t) * 1.6, y = 0.95 + (i % 2) * 0.28, c = [C.pink, C.teal, C.orange, C.purple, C.blue, C.coral][i];
    top.add(cyl(0.035, 0.035, 2.3, 6), C.yellow, [x, 1.5, z]);
    // 小月兔座騎
    top.add(ball(0.3, 12, 8), c, [x, y, z], [0, -t, 0], [0.8, 0.8, 1.25]).add(ball(0.2, 10, 8), c, [x - Math.sin(t) * 0.36, y + 0.24, z + Math.cos(t) * 0.36]);
    for (const e of [-0.07, 0.07]) top.add(ball(0.06, 8, 6), C.white, [x - Math.sin(t) * 0.36 + Math.cos(t) * e, y + 0.5, z + Math.cos(t) * 0.36 + Math.sin(t) * e], [0, 0, 0], [1, 2.6, 1]);
  }
  return [base.build(), top.build()];
}
export function wheel() {
  const base = new Kit(), rim = new Kit(), cabin = [];
  for (const z of [-0.55, 0.55]) for (const s of [-1, 1]) base.add(cyl(0.13, 0.17, 5.6, 8), C.blue, [s * 1.15, 2.6, z], [0, 0, s * 0.43]);
  base.add(box(4.4, 0.25, 2.2), C.stone, [0, 0.12, 0]).add(cyl(0.22, 0.22, 1.5, 12), C.yellow, [0, 5, 0], [H, 0, 0]);
  for (const z of [-0.34, 0.34]) {
    rim.add(torus(3.5, 0.09, Math.PI * 2, 40), C.white, [0, 0, z]).add(torus(2.3, 0.05, Math.PI * 2, 32), C.pink, [0, 0, z]);
    for (let i = 0; i < 8; i++) rim.add(cyl(0.045, 0.045, 7, 6), C.white, [0, 0, z], [0, 0, (i / 8) * Math.PI]);
  }
  rim.add(extrude(heart(0.8), 0.9), C.rose, [0, 0.05, 0]);
  for (const c of [C.coral, C.yellow, C.teal, C.purple]) cabin.push(new Kit().add(box(0.9, 0.5, 0.75, 0.14), c, [0, -0.62, 0]).add(cone(0.68, 0.34, 8), c, [0, 0.0, 0]).add(cyl(0.04, 0.04, 0.55, 6), C.white, [0.34, -0.2, 0]).add(cyl(0.04, 0.04, 0.55, 6), C.white, [-0.34, -0.2, 0]).build());
  return [base.build(), rim.build(), cabin];
}
export function teacups() {
  const k = new Kit().add(cyl(1.9, 2.0, 0.22, 28), C.purple, [0, 0.11, 0]).add(cyl(1.75, 1.75, 0.06, 28), C.yellow, [0, 0.24, 0]);
  [C.pink, C.teal, C.orange].forEach((c, i) => {
    const t = (i / 3) * Math.PI * 2, x = Math.cos(t) * 1.0, z = Math.sin(t) * 1.0;
    k.add(cyl(0.66, 0.6, 0.06, 18), C.white, [x, 0.3, z]).add(cyl(0.56, 0.36, 0.58, 18), c, [x, 0.62, z]).add(cyl(0.48, 0.48, 0.04, 18), C.cream, [x, 0.9, z]).add(torus(0.17, 0.05, Math.PI * 2, 12), c, [x + Math.cos(t) * 0.6, 0.64, z + Math.sin(t) * 0.6], [0, -t, 0]);
  });
  return k.build();
}
export function bigTent() {
  const k = new Kit();
  for (let i = 0; i < 12; i++) k.add(new THREE.CylinderGeometry(1.8, 1.95, 1.5, 2, 1, true, (i / 12) * Math.PI * 2, Math.PI / 6), i % 2 ? C.white : C.coral, [0, 0.75, 0]);
  tent(k, 2.1, 1.7, 1.5, C.white, C.coral, 12);
  k.add(box(0.9, 1.1, 0.1), C.navy, [0, 0.55, 1.86]).add(cyl(0.03, 0.03, 0.6, 6), C.woodDark, [0, 3.4, 0]).add(cone(0.18, 0.4, 3), C.yellow, [0.2, 3.55, 0], [0, 0, -H]);
  return k.build();
}
export function balloon(a, b) {
  const k = new Kit();
  for (let i = 0; i < 10; i++) k.add(new THREE.SphereGeometry(1.1, 2, 14, (i / 10) * Math.PI * 2, Math.PI / 5), i % 2 ? a : b, [0, 0, 0], [0, 0, 0], [1, 1.15, 1]);
  k.add(cone(0.42, 0.5, 10), b, [0, -1.25, 0], [Math.PI, 0, 0]).add(box(0.5, 0.36, 0.5), C.wood, [0, -1.95, 0]);
  for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) k.add(cyl(0.015, 0.015, 0.6, 4), C.woodDark, [x, -1.6, z]);
  return k.build();
}
export function bridge() {
  const k = new Kit();
  for (let i = 0; i < 9; i++) { const t = (i - 4) / 4; k.add(box(0.36, 0.1, 1.3, 0.03), i % 2 ? C.wood : '#cc8a5b', [t * 1.45, 0.5 - t * t * 0.38, 0], [0, 0, -t * 0.4]); }
  for (const z of [-0.6, 0.6]) for (let i = 0; i < 5; i++) { const t = (i - 2) / 2; k.add(cyl(0.05, 0.05, 0.6, 6), C.rose, [t * 1.4, 0.8 - t * t * 0.38, z]); if (i < 4) { const u = t + 0.25; k.add(box(0.76, 0.07, 0.07, 0.02), C.rose, [u * 1.4, 1.06 - u * u * 0.38, z], [0, 0, -u * 0.52]); } }
  return k.build();
}
export const cloud = () => new Kit().add(ball(0.9), '#ffffff', [0, 0, 0]).add(ball(0.65), '#ffffff', [0.9, -0.12, 0.1]).add(ball(0.7), '#ffffff', [-0.9, -0.1, 0]).add(ball(0.45), '#ffffff', [1.6, -0.25, 0]).build();

const crownTree = (color, light) => new Kit().add(cyl(0.13, 0.22, 1.0, 8), C.woodDark, [0, 0.5, 0])
  .add(ball(0.72, 12, 9), color, [0, 1.55, 0]).add(ball(0.5, 10, 8), color, [0.5, 1.3, 0.15]).add(ball(0.5, 10, 8), color, [-0.48, 1.35, 0.1]).add(ball(0.46, 10, 8), light, [0.08, 2.0, 0.12]).add(ball(0.42, 10, 8), light, [-0.15, 1.5, 0.48]).build();
const pine = (color) => new Kit().add(cyl(0.12, 0.16, 0.6, 8), C.woodDark, [0, 0.3, 0]).add(cone(0.85, 1.1, 10), color, [0, 1.0, 0]).add(cone(0.66, 0.95, 10), color, [0, 1.6, 0]).add(cone(0.44, 0.8, 10), color, [0, 2.2, 0]).build();
const egg = (color) => new Kit().add(cyl(0.1, 0.14, 0.6, 8), C.wood, [0, 0.3, 0]).add(ball(0.55, 12, 10), color, [0, 1.35, 0], [0, 0, 0], [1, 1.75, 1]).build();
const palm = () => {
  const k = new Kit().add(cyl(0.1, 0.18, 2.0, 8), C.wood, [0, 1, 0], [0, 0, 0.06]);
  for (let i = 0; i < 7; i++) { const t = (i / 7) * Math.PI * 2; k.add(ball(0.5, 8, 6), '#46b865', [Math.cos(t) * 0.55 - 0.05, 1.95, Math.sin(t) * 0.55], [0, -t, -0.42], [1.35, 0.12, 0.4]); }
  return k.add(ball(0.12, 8, 6), C.orange, [0.08, 1.85, 0.12]).build();
};
export const treeKinds = () => [crownTree('#5fbf4a', '#83d65c'), pine('#3fa56b'), crownTree('#ff8fb4', '#ffb3cc'), crownTree('#ffc83d', '#ffdf73'), egg('#54b8a4'), egg('#7ccb54'), crownTree('#b18cf0', '#cbb0fb'), palm()];
export const flower = (c) => new Kit().add(cyl(0.02, 0.02, 0.22, 4), '#4ba344', [0, 0.11, 0]).add(ball(0.1, 6, 5), c, [0, 0.25, 0], [0, 0, 0], [1, 0.6, 1]).add(ball(0.045, 5, 4), C.yellow, [0, 0.31, 0]).build();

// Luna 吉祥物：月亮頭盔、耳邊小花（延續原本頭像的粉色與小花），原創設計
export function lunaParts() {
  const body = new Kit()
    .add(ball(0.52, 24, 18), C.pink, [0, 0.86, 0], [0, 0, 0], [1, 1.08, 0.88]).add(cyl(0.3, 0.34, 0.12, 20), C.white, [0, 1.38, 0])
    .add(ball(0.4, 20, 14), '#ffd0e0', [0, 0.82, 0.13], [0, 0, 0], [0.95, 0.95, 0.9]).add(extrude(heart(0.3), 0.08, 0.03), C.rose, [0, 0.98, 0.5]);
  for (const s of [-1, 1]) body.add(cyl(0.13, 0.15, 0.34, 12), C.white, [s * 0.22, 0.3, 0]).add(ball(0.22, 14, 10), C.rose, [s * 0.23, 0.14, 0.07], [0, 0, 0], [1, 0.68, 1.25]);
  const head = new Kit()
    .add(ball(0.8, 32, 24), '#fff6ea', [0, 0, 0], [0, 0, 0], [1.1, 0.94, 0.94]).add(ball(0.68, 28, 20), '#43264f', [0, -0.03, 0.22], [0, 0, 0], [1.05, 0.8, 0.86])
    .add(torus(0.6, 0.05, Math.PI * 2, 32), '#ffd2e1', [0, -0.03, 0.5], [0, 0, 0], [1.08, 0.86, 1]);
  for (const s of [-1, 1]) {
    head.add(cyl(0.2, 0.2, 0.16, 18), C.rose, [s * 0.88, -0.02, 0], [0, 0, H]).add(ball(0.13, 12, 8), C.yellow, [s * 0.97, -0.02, 0]);
    head.add(ball(0.09, 10, 8), '#ff86ab', [s * 0.38, -0.2, 0.71], [0, 0, 0], [1.2, 0.7, 0.4]);
  }
  head.add(torus(0.13, 0.032, Math.PI, 16), '#c9fff4', [0, -0.17, 0.79], [0, 0, Math.PI]);
  for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2; head.add(ball(0.1, 10, 8), C.pink, [0.56 + Math.cos(t) * 0.12, 0.56 + Math.sin(t) * 0.12, 0.42]); }
  head.add(ball(0.08, 10, 8), C.yellow, [0.56, 0.56, 0.5]);
  head.add(cyl(0.03, 0.04, 0.3, 8), C.rose, [0, 0.86, 0]).add(extrude(crescent(0.24), 0.1, 0.03), C.yellow, [0.02, 1.2, 0], [0, 0, -0.4]);
  const eye = new Kit().add(ball(0.11, 14, 10), '#c9fff4', [0, 0, 0], [0, 0, 0], [0.8, 1.2, 0.4]).build();
  const arm = new Kit().add(cyl(0.09, 0.11, 0.42, 12), C.white, [0, -0.22, 0]).add(ball(0.12, 12, 8), C.rose, [0, 0, 0]).add(ball(0.16, 14, 10), C.rose, [0, -0.5, 0]).build();
  return { body: body.build(), head: head.build(), eye, arm };
}
