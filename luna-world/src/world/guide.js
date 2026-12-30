// 帶路：在島上鋪一張格子圖，從目的地往外算距離，再從玩家位置沿著最短的路走回去。純計算，可以單獨測試。
import { PATHS, PLACES, SPOTS, npcSolids, wet } from './layout.js';
import { inside, overlaps } from './physics.js';

const N = 84, CELL = 0.5, X0 = -21, Z0 = -22;
const px = (i) => X0 + ((i % N) + 0.5) * CELL, pz = (i) => Z0 + (Math.floor(i / N) + 0.5) * CELL;
const cell = (x, z) => Math.floor((z - Z0) / CELL) * N + Math.floor((x - X0) / CELL);
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export const TARGETS = { plaza: 'board', village: 'well', station: 'station', clinic: 'clinic', hub: 'hub' };
const spotOf = (id) => SPOTS.find((s) => s.id === TARGETS[id]);

function toPath(x, z) {
  let best = 99;
  for (const pts of PATHS) for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2))); best = Math.min(best, Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az))); }
  return best;
}

export function makeGuide(solids, pad = 0.36, water = wet) {
  const all = [...solids, ...npcSolids], fields = {};
  // 走步道比穿過草地便宜，所以路線會盡量沿著步道
  const cost = Float32Array.from({ length: N * N }, (_, i) => { const x = px(i), z = pz(i); return !inside(x, z) || water(x, z) || overlaps(x, z, all, pad) ? 0 : toPath(x, z) < 0.9 || Object.values(PLACES).some((p) => Math.hypot(x - p.at[0], z - p.at[1]) < p.size * 0.8) ? 1 : 1.7; });
  const field = (id) => {
    if (fields[id]) return fields[id];
    const s = spotOf(id), dist = new Float32Array(N * N).fill(Infinity), next = new Int32Array(N * N).fill(-1), rows = [];
    const put = (i, d) => { dist[i] = d; (rows[Math.floor(d * 4)] ||= []).push(i); };
    for (let i = 0; i < N * N; i++) if (cost[i] && Math.hypot(px(i) - s.x, pz(i) - s.z) < s.r * 0.95) put(i, 0);
    for (let b = 0; b < rows.length; b++) for (let q = 0; rows[b] && q < rows[b].length; q++) {
      const i = rows[b][q], cx = i % N, cz = Math.floor(i / N);
      if (Math.floor(dist[i] * 4) < b) continue;
      for (const [a, c] of STEPS) {
        const nx = cx + a, nz = cz + c, j = nz * N + nx;
        if (nx < 0 || nz < 0 || nx >= N || nz >= N || !cost[j] || (a && c && (!cost[cz * N + nx] || !cost[nz * N + cx]))) continue;
        const d = dist[i] + Math.hypot(a, c) * CELL * cost[j];
        if (d < dist[j] - 1e-6) { next[j] = i; put(j, d); }
      }
    }
    return (fields[id] = { dist, next });
  };
  // 回傳 [[x, z], …] 與公尺數；玩家貼著牆時從旁邊最近的空格開始
  return (id, x, z) => {
    const { dist, next } = field(id), c = cell(x, z);
    let i = -1, best = Infinity;
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const j = c + b * N + a, w = Math.hypot(a, b) * 0.6; if (j >= 0 && j < N * N && dist[j] < Infinity && dist[j] + w * 3 < best) { best = dist[j] + w * 3; i = j; } }
    if (i < 0) return { points: [], length: 0 };
    let pts = [[x, z]];
    for (let j = next[i] >= 0 ? next[i] : i, n = 0; j >= 0 && n < N * N; j = next[j], n++) pts.push([px(j), pz(j)]);
    for (let k = 0; k < 3; k++) pts = pts.map((p, q) => (q === 0 || q === pts.length - 1 ? p : [(pts[q - 1][0] + p[0] * 2 + pts[q + 1][0]) / 4, (pts[q - 1][1] + p[1] * 2 + pts[q + 1][1]) / 4]));
    let length = 0;
    for (let q = 1; q < pts.length; q++) length += Math.hypot(pts[q][0] - pts[q - 1][0], pts[q][1] - pts[q - 1][1]);
    return { points: pts, length };
  };
}
