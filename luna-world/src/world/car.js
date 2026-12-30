// 敞篷跑車（原創造型，月亮徽章）。車頭朝 +z，輪子分開以便轉動
import { C, Kit, ball, box, crescent, cyl, extrude, torus } from './kit.js';
const H = Math.PI / 2, SILVER = '#dfe5ee', DARK = '#2b2a3f', RED = '#c22f4d';
export const WHEELS = [[0.43, 0.66], [-0.43, 0.66], [0.43, -0.64], [-0.43, -0.64]], WHEEL_R = 0.19;
export function carBody() {
  const k = new Kit();
  k.add(box(0.9, 0.2, 2.16, 0.1), SILVER, [0, 0.28, 0]).add(box(0.84, 0.13, 1.0, 0.065), SILVER, [0, 0.4, 0.55], [0.05, 0, 0]).add(box(0.84, 0.15, 0.46, 0.07), SILVER, [0, 0.4, -0.84], [-0.05, 0, 0]);
  for (const [x, z] of WHEELS) k.add(ball(0.27, 20, 14), SILVER, [x * 0.92, 0.28, z], [0, 0, 0], [0.42, 0.8, 1.05]);
  for (const s of [-1, 1]) {
    k.add(box(0.07, 0.13, 0.72, 0.03), SILVER, [s * 0.4, 0.42, -0.25]).add(box(0.02, 0.03, 0.8, 0.01), C.navy, [s * 0.455, 0.3, 0]).add(box(0.03, 0.03, 0.14, 0.01), C.white, [s * 0.445, 0.41, -0.3]);
    k.add(ball(0.1, 16, 10), '#fffbe0', [s * 0.3, 0.36, 1.03], [0, 0, 0], [1.25, 0.7, 0.6]).add(box(0.2, 0.05, 0.05, 0.02), '#ff4d5e', [s * 0.28, 0.39, -1.07]);
    k.add(box(0.05, 0.05, 0.05, 0.02), SILVER, [s * 0.47, 0.54, 0.14]).add(box(0.1, 0.08, 0.06, 0.03), SILVER, [s * 0.53, 0.56, 0.14]);
    k.add(box(0.3, 0.09, 0.32, 0.04), RED, [s * 0.19, 0.36, -0.28]).add(box(0.3, 0.36, 0.1, 0.05), RED, [s * 0.19, 0.5, -0.5], [-0.15, 0, 0]).add(box(0.18, 0.12, 0.08, 0.04), RED, [s * 0.19, 0.71, -0.54]);
    k.add(cyl(0.035, 0.035, 0.1, 10), DARK, [s * 0.26, 0.2, -1.08], [H, 0, 0]).add(box(0.04, 0.02, 0.5, 0.01), C.navy, [s * 0.14, 0.475, 0.55], [0.05, 0, 0]);
  }
  k.add(box(0.74, 0.03, 0.8, 0.01), DARK, [0, 0.36, -0.2]).add(box(0.74, 0.14, 0.12, 0.05), DARK, [0, 0.44, 0.12]).add(torus(0.1, 0.016, Math.PI * 2, 18), DARK, [0.19, 0.53, 0.0], [-0.5, 0, 0]);
  k.add(box(0.8, 0.025, 0.03, 0.01), C.white, [0, 0.7, 0.1]).add(box(0.76, 0.24, 0.02, 0.01), C.glass, [0, 0.58, 0.16], [-0.4, 0, 0]);
  k.add(box(0.46, 0.12, 0.05, 0.05), DARK, [0, 0.29, 1.08]).add(box(0.44, 0.02, 0.06, 0.01), C.white, [0, 0.29, 1.09]).add(cyl(0.075, 0.075, 0.03, 20), C.navy, [0, 0.3, 1.11], [H, 0, 0]).add(extrude(crescent(0.05), 0.02, 0.006), C.yellow, [-0.01, 0.3, 1.13]);
  return k.build();
}
export const carWheel = () => { const k = new Kit().add(cyl(WHEEL_R, WHEEL_R, 0.13, 22), DARK, [0, 0, 0], [0, 0, H]).add(cyl(0.125, 0.125, 0.145, 18), C.white, [0, 0, 0], [0, 0, H]); for (let i = 0; i < 5; i++) { const t = (i / 5) * Math.PI * 2; k.add(box(0.15, 0.028, 0.1, 0.01), '#9aa4b8', [0, Math.sin(t) * 0.06, Math.cos(t) * 0.06], [-t, 0, 0]); } return k.build(); };
// 大霧怪 Kabut：身體、眼睛、嘴巴分開
export function kabut() {
  const body = new Kit(), A = '#b7a9d6', B = '#9c8cc4';
  body.add(ball(1.5, 30, 22), A, [0, 0, 0], [0, 0, 0], [1.2, 0.98, 0.9]);
  for (const [x, y, z, r, c] of [[-1.5, -0.35, 0, 0.85, B], [1.5, -0.35, 0, 0.85, B], [-0.95, 0.95, -0.1, 0.8, A], [0.95, 0.95, -0.1, 0.8, A], [0, 1.35, -0.1, 0.85, A], [-0.75, -0.95, 0.1, 0.85, B], [0.75, -0.95, 0.1, 0.85, B], [2.15, -0.6, 0, 0.5, B], [-2.15, -0.6, 0, 0.5, B], [0.3, 2.1, 0, 0.32, A], [-0.1, 2.35, 0, 0.18, A]]) body.add(ball(r, 20, 14), c, [x, y, z]);
  for (const s of [-1, 1]) body.add(ball(0.22, 14, 10), '#ff9fc0', [s * 1.05, -0.08, 1.12], [0, 0, 0], [1.2, 0.7, 0.4]);
  const brows = new Kit(); for (const s of [-1, 1]) brows.add(box(0.46, 0.1, 0.1, 0.04), '#5d4c8c', [s * 0.55, 0, 0], [0, 0, s * 0.3]);
  const eyes = new Kit(); for (const s of [-1, 1]) eyes.add(ball(0.32, 20, 14), C.white, [s * 0.52, 0, 0], [0, 0, 0], [1, 1.15, 0.5]).add(ball(0.17, 16, 12), '#2f2352', [s * 0.46, -0.03, 0.13], [0, 0, 0], [1, 1.1, 0.5]).add(ball(0.055, 8, 6), C.white, [s * 0.46 + 0.06, 0.06, 0.22]);
  const mouth = new Kit().add(ball(0.5, 24, 16), '#4a2a5e', [0, 0, 0], [0, 0, 0], [1.15, 0.8, 0.35]).add(ball(0.3, 16, 10), '#ff7f9f', [0, -0.18, 0.09], [0, 0, 0], [1, 0.55, 0.4]); for (const s of [-1, 1]) mouth.add(box(0.13, 0.15, 0.06, 0.03), C.white, [s * 0.24, 0.27, 0.13]);
  return { body: body.build(), brows: brows.build(), eyes: eyes.build(), mouth: mouth.build() };
}
export const shard = () => new Kit().add(extrude(crescent(0.34), 0.14, 0.05), '#ffe27a', [0, 0, 0], [0, 0, -0.4]).build();
export const lunarCup = () => new Kit().add(cyl(0.7, 0.48, 0.8, 24), C.coral, [0, 0.4, 0]).add(cyl(0.6, 0.6, 0.05, 24), '#a86434', [0, 0.79, 0]).add(torus(0.26, 0.07), C.coral, [0.78, 0.42, 0]).add(cyl(0.95, 0.8, 0.08, 28), C.white, [0, 0, 0]).build();
