// 樹與花的位置。樹種在島的外圍，離步道與建築遠一點，留出開車的空間
import { PATHS, PLACES, POND } from './layout.js';
import { edge } from './physics.js';
import { rng } from './kit.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function scatter() {
  const r = rng(77), trees = Array.from({ length: 8 }, () => []), flowers = [[], [], [], []];
  const free = (x, z, pad, tree) => {
    for (const p of Object.values(PLACES)) if (Math.hypot(x - p.at[0], z - p.at[1]) < p.size * 0.98 + pad) return false;
    for (const [px, pz, rad] of [[0, 0, 3], [0.2, -15.8, 3], [-12.6, 9.2, 2.4], [10.6, 11.2, 2.7], [POND[0], POND[1], 3.4]]) if (Math.hypot(x - px, z - pz) < rad + pad) return false;
    for (const pts of PATHS) for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1);
      if (Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)) < (tree ? 2.3 : 1.15) + pad) return false;
    }
    return true;
  };
  const placed = [];
  for (let i = 0; i < 2600 && placed.length < 46; i++) {
    const t = r() * Math.PI * 2, [x, z] = edge(t, 0.93 * Math.sqrt(0.5 + r() * 0.5));
    if (z > 13.6 && Math.abs(x) < 6) continue; // 前方留空，避免擋住入口
    if (!free(x, z, 0.9, true) || placed.some(([a, b]) => Math.hypot(a - x, b - z) < 2.5)) continue;
    placed.push([x, z]);
    const q = r();
    const kind = q < 0.3 ? 0 : q < 0.46 ? 1 : q < 0.58 ? 2 : q < 0.68 ? 3 : q < 0.78 ? 4 : q < 0.87 ? 5 : q < 0.94 ? 6 : 7;
    trees[kind].push([x, z, 0.75 + r() * 0.55, r() * 6]);
  }
  for (let i = 0; i < 1500; i++) {
    const [x, z] = edge(r() * Math.PI * 2, 0.95 * Math.sqrt(r()));
    if (free(x, z, -0.2) && flowers[i % 4].length < 70) flowers[i % 4].push([x, z, 0.8 + r() * 0.7, r() * 6]);
  }
  return { trees, flowers };
}
