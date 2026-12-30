// 場景配置：建築位置、障礙物、地面高度、可互動的地方。兩個實驗版本完全相同，這裡不會讀到版本。
import { block, circle } from './physics.js';

export const PLACES = {
  plaza: { at: [0, 9.6], size: 5.2, top: 5.4 }, village: { at: [-11.5, 1.6], size: 6, top: 3.4 }, station: { at: [11.6, 1.4], size: 5.6, top: 4.9 },
  clinic: { at: [8.6, -11], size: 5.4, top: 5.1 }, hub: { at: [-8.4, -11.4], size: 5.6, top: 7.2 },
};
export const HOUSES = [[-3.9, -1.5, 0.45], [-1.5, -3.7, 0.15], [1.4, -3.9, -0.1], [-4.2, 1.7, 0.7], [4.2, -3.1, -0.35], [-2.3, 4.4, 0.6]];
export const POND = [-7.6, 12.2, 3.1, 2];
export const BRIDGE = { ry: 0.35, scale: [2.05, 1.5, 1.4] };
// 步道：畫面、小地圖與帶路共用
export const PATHS = [
  [[0, 17], [0, 12], [0, 9.6], [0.4, 5.5], [0, 2.4]], [[0, 1.5], [-3.5, 2.6], [-6.5, 2.9], [-9.6, 2.9]], [[0, 1.5], [4, 2.8], [8, 4.4], [11.6, 3.6]],
  [[-1, -2], [-3, -4.4], [-6, -5.4], [-8.4, -7]], [[1, -2], [3.4, -4.6], [6.6, -6], [8.6, -8]], [[-8.4, -7.6], [-3, -9.6], [3, -9.6], [8.6, -8]],
];
export const HILLS = [[-16.2, -8.5, 3.2, 1.5, '#7cc64b'], [-1, -16.6, 4.6, 1.2, '#86cc4e'], [15.8, -7.4, 3, 1.7, '#7cc64b'], [-14.8, -14.4, 3.4, 2, '#6fbb45'], [14.4, -15.2, 3, 1.6, '#6fbb45'], [16.6, 9.5, 2.4, 0.9, '#86cc4e'], [-16.8, 8.5, 2.2, 0.9, '#7cc64b']];
export const BOARD = [-1.9, 3.2, 0.4]; // 歡迎廣場的大門（相對廣場）
export const GATE = [1.7, 1.2, 1.3]; // 知識村的大門（相對知識村），正對步道
export const START = [0, 14.6];

const at = (id, x, z) => [PLACES[id].at[0] + x, PLACES[id].at[1] + z];
const turn = (ry, x, z) => [x * Math.cos(ry) + z * Math.sin(ry), -x * Math.sin(ry) + z * Math.cos(ry)];

// 從按鈕或地圖進入某區時的落點（面向建築）
export const ENTRY = { plaza: at('plaza', 0, 4.6), village: at('village', 4.4, 2), station: at('station', 0, 4.7), clinic: at('clinic', 0, 4.1), hub: at('hub', 0, 5.3) };

export function solids(trees) {
  const list = [], C = (id, x, z, r, h) => list.push(circle(...at(id, x, z), r, h)), B = (id, x, z, w, d, ry, h) => list.push(block(...at(id, x, z), w, d, ry, h));
  for (const s of [-1, 1]) {
    C('plaza', s * 2.6, -2.5, 0.74, 4.6); B('plaza', s * 3.7, -2.5, 1, 0.5, 0, 1.2); C('plaza', s * 3.7, -1.5, 0.45, 0.8); C('plaza', s * 3.3, 2, 0.1, 1.8); B('plaza', s * 2.9, 0.6, 1.1, 0.45, (-s * Math.PI) / 2, 0.8);
    C('village', s > 0 ? 2.7 : -1.7, s > 0 ? -0.7 : 2.7, 0.1, 1.8); C('clinic', s * 1.9, 1.15, 0.5, 0.8); C('clinic', s * 2.7, 2.5, 0.95, 2.1); C('hub', s * 2.55, -0.3, 0.52, 4);
  }
  C('plaza', 0, 0.9, 1.4, 4.8); B('plaza', BOARD[0], BOARD[1], 1.75, 0.36, BOARD[2], 2.4); B('village', GATE[0], GATE[1], 1.75, 0.36, GATE[2], 2.4);
  HOUSES.forEach(([x, z, ry], i) => { const w = i % 3 === 1 ? 1.7 : 1.95, tall = i % 2 ? 1.75 : 1.45, b = turn(ry, w / 2 + 0.35, 0.9); B('village', x, z, w + 0.1, 1.85, ry, tall + 1); C('village', x + b[0], z + b[1], 0.3, 0.5); });
  C('village', 0, 0.5, 1.05, 2); B('village', 0, -1.3, 1.1, 0.45, 0, 0.8);
  B('station', -0.5, -1.3, 3.7, 1.8, 0, 2.9); B('station', 1.9, -1.4, 1.2, 1.2, 0, 4.8); C('station', -2.6, -1.1, 0.2, 4); B('station', -2, 0, 1.1, 0.45, 0, 0.8); C('station', 2.4, 0.1, 0.1, 1.8); C('station', 0, 2.35, 0.7, 0.8); C('station', 1.1, 2.55, 0.5, 0.7);
  B('clinic', 0, -0.5, 4.5, 2.4, 0, 2.6); B('clinic', 0, -0.4, 2.1, 2.7, 0, 3.6);
  C('hub', 0, 0, 2.3, 5); B('hub', 0, 2.15, 1.25, 0.6, 0, 3.2); C('hub', 1.75, 2.35, 0.5, 3.6);
  list.push(circle(0, 0, 2.5, 3.9), circle(-12.6, 9.2, 2, 1.1), circle(10.6, 11.2, 2.1, 3.2), block(0.2, -15.8, 4.5, 2.3, 0, 1));
  for (const kind of trees) for (const [x, z, s] of kind) list.push(circle(x, z, 0.24 * s, 2.5 * s, s));
  return list;
}

const bridge = (x, z) => { const dx = x - POND[0], dz = z - POND[1], c = Math.cos(BRIDGE.ry), s = Math.sin(BRIDGE.ry); return [(dx * c - dz * s) / BRIDGE.scale[0], (dx * s + dz * c) / BRIDGE.scale[2]]; };
const onBridge = (x, z) => { const [a, b] = bridge(x, z); return Math.abs(a) < 1.62 && Math.abs(b) < 0.42; };
// 車子不能上小橋，整個池塘都不能進
export const pool = (x, z) => ((x - POND[0]) / (POND[2] + 0.45)) ** 2 + ((z - POND[1]) / (POND[3] + 0.45)) ** 2 < 1;
export const wet = (x, z) => ((x - POND[0]) / (POND[2] + 0.12)) ** 2 + ((z - POND[1]) / (POND[3] + 0.12)) ** 2 < 1 && !onBridge(x, z);

const ramp = (v, a, b, h) => (v >= a ? 0 : v <= b ? h : (h * (a - v)) / (a - b));
export function ground(x, z) {
  let y = 0;
  const rel = (id) => [x - PLACES[id].at[0], z - PLACES[id].at[1]];
  let [a, b] = rel('plaza'); y = Math.max(y, ramp(Math.hypot(a, b), 4.3, 4.05, 0.13));
  [a, b] = rel('station'); if (Math.abs(a) < 2.75 && b > -2.45 && b < 0.65) y = Math.max(y, 0.3);
  [a, b] = rel('clinic'); if (Math.abs(a) < 2.65 && Math.abs(b) < 1.85) y = Math.max(y, 0.2);
  [a, b] = rel('hub'); const d = Math.hypot(a, b); y = Math.max(y, ramp(d, 4.35, 3.5, 0.85), d < 3.15 ? 0.98 : 0, Math.abs(a) < 0.95 && b > 0 ? ramp(b, 4.5, 3.1, 0.98) : 0);
  for (const [hx, hz, s, h] of HILLS) { const q = 1 - ((x - hx) / s) ** 2 - ((z - hz) / (s * 0.85)) ** 2; if (q > 0) y = Math.max(y, h * Math.sqrt(q) - 0.05); }
  if (onBridge(x, z)) { const t = bridge(x, z)[0] / 1.45; y = Math.max(y, (0.55 - t * t * 0.38) * BRIDGE.scale[1]); }
  return y;
}

// 可互動的地方。type 決定動作：luna 對話、npc、zone 進入分區、topic 閱讀主題、sit 坐下
const spot = (id, type, place, x, z, r, extra) => { const [wx, wz] = at(place, x, z); return { id, type, x: wx, z: wz, r, ...extra }; };
export const NPCS = [
  { id: 'sari', at: at('plaza', 1.9, 3.5), ry: 0.3 }, { id: 'dewi', at: at('village', 1.9, 3.5), ry: 0.5 }, { id: 'tomo', at: at('station', 1.6, 0.25), ry: 0 }, { id: 'mei', at: at('clinic', 1.1, 2.1), ry: 0 },
];
export const SPOTS = [
  spot('luna-plaza', 'luna', 'plaza', 0, 0.9, 2.5), spot('luna-hub', 'luna', 'hub', 1.75, 2.35, 1.5),
  spot('board', 'zone', 'plaza', BOARD[0] + Math.sin(BOARD[2]) * 0.8, BOARD[1] + Math.cos(BOARD[2]) * 0.8, 1.5, { zone: 'plaza', verb: 'info' }),
  spot('well', 'zone', 'village', GATE[0] + Math.sin(GATE[2]) * 0.9, GATE[1] + Math.cos(GATE[2]) * 0.9, 1.7, { zone: 'village', verb: 'explore' }), spot('station', 'zone', 'station', -0.5, -0.3, 1.5, { zone: 'station', verb: 'explore' }),
  spot('clinic', 'zone', 'clinic', 0, 1.1, 1.35, { zone: 'clinic', verb: 'enter' }), spot('hub', 'zone', 'hub', -0.2, 2.5, 1.4, { zone: 'hub', verb: 'enter' }),
  ...HOUSES.map(([x, z, ry], i) => { const d = turn(ry, -0.2, 1.15); return spot(`house${i}`, 'topic', 'village', x + d[0], z + d[1], 1.05, { topic: i, verb: 'info' }); }),
  ...[['bench1', 'plaza', 2.9, 0.6, -Math.PI / 2], ['bench2', 'plaza', -2.9, 0.6, Math.PI / 2], ['bench3', 'village', 0, -1.3, 0]].map(([id, p, x, z, ry]) => { const f = turn(ry, 0, 0.5); return spot(id, 'sit', p, x + f[0], z + f[1], id === 'bench3' ? 1.15 : 0.85, { seat: [...at(p, x, z), ry] }); }),
  ...NPCS.map((n) => ({ id: n.id, type: 'npc', npc: n.id, x: n.at[0], z: n.at[1], r: 1.5 })),
];
export const npcSolids = NPCS.map((n) => circle(...n.at, 0.28, 0.4));
