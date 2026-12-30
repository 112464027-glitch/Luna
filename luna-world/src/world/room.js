// 室內場景：每一區一個房間。面向 +z，後牆在 z = -2.6；中間會被內容蓋住，所以擺設放在兩側與上方。
import * as THREE from 'three';
import { C, Kit, ball, box, cone, crescent, cyl, extrude, heart, torus } from './kit.js';

const H = Math.PI / 2, BACK = -2.6;
const TONE = { plaza: ['#ffe0ea', '#ff9dbf', '#ffc4d8'], village: ['#fff0cf', '#f6b765', '#ffdf9e'], station: ['#d4f3ec', '#52bfae', '#a8e6da'], clinic: ['#dcebff', '#7fb0ee', '#bcd8fb'], hub: ['#e2d8ff', '#9a7be0', '#c9b8fb'] };

const frame = (k, x, y, w, h, night) => {
  k.add(box(w + 0.24, h + 0.24, 0.16, 0.06), C.white, [x, y, BACK + 0.08]).add(box(w, h, 0.18, 0.03), night ? '#3f2d78' : '#a6e6fb', [x, y, BACK + 0.09]);
  if (night) for (const [a, b] of [[-0.3, 0.2], [0.1, 0.34], [0.32, -0.1], [-0.12, -0.25]]) k.add(ball(0.035, 8, 6), C.yellow, [x + a * w, y + b * h, BACK + 0.2]);
  else k.add(ball(0.5, 20, 12), '#86cc4e', [x - w * 0.15, y - h * 0.5 + 0.02, BACK + 0.1], [0, 0, 0], [w * 0.62, 0.55, 0.2]).add(ball(0.13, 12, 8), C.white, [x + w * 0.2, y + h * 0.24, BACK + 0.19], [0, 0, 0], [1.7, 0.8, 0.3]);
  k.add(box(0.07, h, 0.2, 0.02), C.white, [x, y, BACK + 0.1]).add(box(w, 0.07, 0.2, 0.02), C.white, [x, y, BACK + 0.1]).add(box(w + 0.5, 0.12, 0.34, 0.04), C.white, [x, y - h / 2 - 0.16, BACK + 0.2]);
};
const plant = (k, x, z, s = 1) => { k.add(cyl(0.24 * s, 0.18 * s, 0.4 * s, 16), C.coral, [x, 0.2 * s, z]); for (let i = 0; i < 7; i++) { const t = (i / 7) * Math.PI * 2; k.add(ball(0.2 * s, 10, 8), i % 2 ? '#5cba55' : '#7cc64b', [x + Math.sin(t) * 0.2 * s, (0.72 + (i % 3) * 0.17) * s, z + Math.cos(t) * 0.18 * s], [0, 0, 0], [0.8, 1.5, 0.8]); } };
const shelf = (k, x, y, w, seed) => {
  k.add(box(w, 0.09, 0.42, 0.03), C.wood, [x, y, BACK + 0.24]);
  const hues = [C.rose, C.yellow, C.teal, C.blue, C.purple, C.orange]; let p = x - w / 2 + 0.12, i = seed;
  while (p < x + w / 2 - 0.12) { const t = 0.09 + ((i * 7) % 5) * 0.014, h = 0.34 + ((i * 3) % 4) * 0.05; if (i % 6 !== 5) k.add(box(t, h, 0.28, 0.015), hues[i % 6], [p + t / 2, y + 0.045 + h / 2, BACK + 0.24]); p += t + 0.015; i++; }
};
const lampAt = (k, x, y, color) => k.add(cyl(0.015, 0.015, 5.6 - y, 6), C.navy, [x, (5.6 + y) / 2, -0.9]).add(cone(0.34, 0.3, 20), color, [x, y, -0.9]).add(ball(0.13, 12, 8), '#fff6c9', [x, y - 0.16, -0.9]);

export function room(id) {
  const k = new Kit(), [wall, trim, rug] = TONE[id];
  k.add(box(26, 0.2, 18, 0.02), '#e9c79a', [0, -0.1, 5]);
  for (let i = -12; i <= 12; i++) k.add(box(0.03, 0.02, 18, 0.005), '#d6ad7c', [i, 0.0, 5]);
  k.add(box(26, 7, 0.2, 0.02), wall, [0, 3.4, BACK - 0.1]).add(box(26, 0.34, 0.12, 0.03), C.white, [0, 0.17, BACK + 0.06]).add(box(26, 0.1, 0.1, 0.02), trim, [0, 1.12, BACK + 0.04]);
  k.add(box(26, 0.86, 0.04, 0.01), trim, [0, 0.68, BACK + 0.01]);
  k.add(cyl(2.6, 2.6, 0.03, 48), C.white, [0, 0.015, 0.5], [0, 0, 0], [1.75, 1, 0.72]).add(cyl(2.42, 2.42, 0.04, 48), rug, [0, 0.02, 0.5], [0, 0, 0], [1.75, 1, 0.72]);
  if (id === 'plaza') {
    frame(k, 0, 2.7, 1.6, 1.3); frame(k, -3.3, 2.5, 1.3, 1.4); frame(k, 3.3, 2.5, 1.3, 1.4); plant(k, -4.6, -1.7, 1.2); plant(k, 4.6, -1.7, 1.2);
    for (let i = 0; i < 17; i++) { const x = -5.6 + i * 0.7; k.add(cone(0.2, 0.36, 3), [C.rose, C.yellow, C.teal, C.blue][i % 4], [x, 3.95 - Math.cos((x % 2.8) * 1.12) * 0.1, BACK + 0.3], [Math.PI, 0, 0], [1, 1, 0.2]); }
  } else if (id === 'village') {
    frame(k, 0, 2.7, 1.4, 1.2); for (const s of [-1, 1]) { shelf(k, s * 3.3, 1.55, 2.3, s + 3); shelf(k, s * 3.3, 2.35, 2.3, s + 8); shelf(k, s * 3.3, 3.15, 2.3, s + 13); }
    lampAt(k, -2.1, 3.9, C.orange); lampAt(k, 2.1, 3.9, C.orange); plant(k, 4.9, -1.5, 1.1); k.add(cyl(0.5, 0.5, 0.1, 24), C.wood, [-4.8, 0.62, -1.1]).add(cyl(0.08, 0.1, 0.6, 10), C.woodDark, [-4.8, 0.3, -1.1]).add(box(0.42, 0.08, 0.3, 0.02), C.rose, [-4.8, 0.71, -1.1], [0, 0.4, 0]);
  } else if (id === 'station') {
    frame(k, -3.3, 2.5, 1.6, 1.3); k.add(cyl(0.62, 0.62, 0.12, 32), C.white, [0, 2.9, BACK + 0.1], [H, 0, 0]).add(torus(0.62, 0.08), C.navy, [0, 2.9, BACK + 0.16]).add(box(0.07, 0.42, 0.05, 0.01), C.navy, [0, 3.08, BACK + 0.2]).add(box(0.3, 0.07, 0.05, 0.01), C.navy, [0.13, 2.9, BACK + 0.2]);
    k.add(box(2.4, 1.3, 0.1, 0.05), C.white, [3.4, 2.5, BACK + 0.06]).add(box(1.9, 0.07, 0.06, 0.02), C.wood, [3.4, 2.5, BACK + 0.14]); [C.rose, C.orange, C.teal, C.blue].forEach((c, i) => k.add(ball(0.15, 14, 10), c, [2.55 + i * 0.57, 2.5, BACK + 0.16]));
    for (const s of [-1, 1]) k.add(box(1.7, 0.12, 0.5), C.wood, [s * 4.2, 0.5, -1.7]).add(box(1.7, 0.4, 0.1), C.wood, [s * 4.2, 0.86, -1.95]).add(box(0.1, 0.5, 0.4), C.navy, [s * 4.2 - 0.65, 0.25, -1.7]).add(box(0.1, 0.5, 0.4), C.navy, [s * 4.2 + 0.65, 0.25, -1.7]);
    lampAt(k, -1.7, 3.9, C.teal); lampAt(k, 1.7, 3.9, C.teal);
  } else if (id === 'clinic') {
    frame(k, -3.4, 2.5, 1.5, 1.3); k.add(extrude(heart(0.95), 0.16), C.rose, [0, 2.75, BACK + 0.14]);
    k.add(box(1.5, 1.1, 0.08, 0.04), C.white, [3.4, 2.5, BACK + 0.05]); for (const y of [2.8, 2.55, 2.3]) k.add(box(1.0, 0.08, 0.05, 0.02), '#a9c8f0', [3.4, y, BACK + 0.11]);
    k.add(box(1.8, 0.86, 0.6, 0.08), C.white, [4.5, 0.43, -1.6]).add(box(1.95, 0.1, 0.72, 0.04), C.teal, [4.5, 0.9, -1.6]); plant(k, -4.8, -1.6, 1.25); lampAt(k, -1.8, 3.9, C.blue); lampAt(k, 1.8, 3.9, C.blue);
  } else {
    frame(k, -3.3, 2.6, 1.7, 1.5, true); frame(k, 3.3, 2.6, 1.7, 1.5, true); k.add(extrude(crescent(0.62), 0.16, 0.05), C.yellow, [0, 2.95, BACK + 0.2], [0, 0, -0.4]);
    for (let i = 0; i < 9; i++) { const x = -5.2 + i * 1.3; k.add(cyl(0.012, 0.012, 0.7 + (i % 3) * 0.25, 5), C.white, [x, 4.6, -1.6]).add(ball(0.11, 12, 8), i % 2 ? C.yellow : '#8ef3e2', [x, 4.2 - (i % 3) * 0.12, -1.6]); }
    k.add(box(1.5, 0.45, 0.8, 0.18), C.purple, [-4.6, 0.3, -1.5]).add(box(1.5, 0.8, 0.3, 0.14), C.purple, [-4.6, 0.65, -1.95]); plant(k, 4.8, -1.6, 1.2);
  }
  return k.build();
}
