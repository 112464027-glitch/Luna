// 地面高度、碰撞與活動範圍。純計算，不依賴畫面，可以單獨測試。
export const RADIUS = 0.3;
export const WALK = 2.7, RUN = 4.8, DRIVE = 7.6, CAR = 0.52; // CAR：車的半徑

// 島的輪廓（與地形模型同一條曲線）
export const edge = (t, k = 1) => {
  const w = 1 + 0.045 * Math.sin(3 * t + 0.6) + 0.035 * Math.sin(5 * t + 2) + 0.02 * Math.sin(9 * t);
  const c = Math.cos(t), s = Math.sin(t), p = 2 / 2.7;
  return [Math.sign(c) * Math.abs(c) ** p * 19.6 * w * k, Math.sign(s) * Math.abs(s) ** p * 18.6 * w * k - 1];
};
const BOUND = Array.from({ length: 160 }, (_, i) => edge((i / 160) * Math.PI * 2, 0.955));
export function inside(x, z) {
  let hit = false;
  for (let i = 0, j = BOUND.length - 1; i < BOUND.length; j = i++) { const [ax, az] = BOUND[i], [bx, bz] = BOUND[j]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) hit = !hit; }
  return hit;
}
function clampToIsland(p) {
  if (inside(p.x, p.z)) return;
  let best = Infinity, qx = 0, qz = 0;
  for (let i = 0, j = BOUND.length - 1; i < BOUND.length; j = i++) {
    const [ax, az] = BOUND[j], [bx, bz] = BOUND[i], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz))), x = ax + t * dx, z = az + t * dz, d = (x - p.x) ** 2 + (z - p.z) ** 2;
    if (d < best) { best = d; qx = x; qz = z; }
  }
  p.x = qx * 0.999; p.z = (qz + 1) * 0.999 - 1;
}

// 障礙物：圓 { x, z, r, h } 或可旋轉的方塊 { x, z, w, d, ry, h }
export const circle = (x, z, r, h = 2, cam) => ({ x, z, r, h, cam });
export const block = (x, z, w, d, ry = 0, h = 2) => ({ x, z, hw: w / 2, hd: d / 2, c: Math.cos(ry), s: Math.sin(ry), h });
const local = (o, x, z) => { const dx = x - o.x, dz = z - o.z; return [dx * o.c - dz * o.s, dx * o.s + dz * o.c]; };

export function pushOut(p, list, rad = RADIUS) {
  for (const o of list) {
    if (o.r) {
      const dx = p.x - o.x, dz = p.z - o.z, min = o.r + rad, d2 = dx * dx + dz * dz;
      if (d2 >= min * min) continue;
      const d = Math.sqrt(d2) || 1e-6;
      p.x = o.x + (d2 ? dx / d : 1) * min; p.z = o.z + (dz / d) * min;
    } else {
      const [lx, lz] = local(o, p.x, p.z), cx = Math.max(-o.hw, Math.min(o.hw, lx)), cz = Math.max(-o.hd, Math.min(o.hd, lz));
      let nx = lx, nz = lz;
      if (cx === lx && cz === lz) { const ex = o.hw - Math.abs(lx), ez = o.hd - Math.abs(lz); if (ex < ez) nx = Math.sign(lx || 1) * (o.hw + rad); else nz = Math.sign(lz || 1) * (o.hd + rad); }
      else { const dx = lx - cx, dz = lz - cz, d = Math.hypot(dx, dz); if (d >= rad) continue; nx = cx + (dx / d) * rad; nz = cz + (dz / d) * rad; }
      p.x = o.x + nx * o.c + nz * o.s; p.z = o.z - nx * o.s + nz * o.c;
    }
  }
}
export const overlaps = (x, z, list, rad = RADIUS - 0.02) => { const p = { x, z }; pushOut(p, list, rad); return Math.hypot(p.x - x, p.z - z) > 1e-4; };

// 走一步：先移動，再推出障礙物。每格最多 0.1，快跑也不會穿牆。
function move(p, sx, sz, world, rad) {
  const ox = p.x, oz = p.z, stuck = overlaps(ox, oz, world.solids, rad - 0.02);
  p.x += sx; p.z += sz;
  if (world.wet(p.x, p.z) && !world.wet(ox, oz)) { p.x = ox; p.z = oz; return false; }
  const bx = p.x, bz = p.z;
  for (let k = 0; k < 3; k++) pushOut(p, world.solids, rad);
  clampToIsland(p);
  if (stuck) return true; // 起點本來就卡住時，只往外推
  // 夾在兩個障礙物之間、或被推進水裡時，退回原位
  if (overlaps(p.x, p.z, world.solids, rad - 0.02) || (world.wet(p.x, p.z) && !world.wet(ox, oz)) || Math.hypot(p.x - bx, p.z - bz) > 0.6) { p.x = ox; p.z = oz; return false; }
  return true;
}
// 直走不通時，往兩側偏一點再試，沿著牆或水邊滑過去，不會黏住
const TURNS = [0, 0.5, -0.5, 1, -1, 1.4, -1.4].map((a) => [Math.cos(a), Math.sin(a)]);
export function step(p, vx, vz, dt, world, rad = RADIUS) {
  const n = Math.max(1, Math.ceil((Math.hypot(vx, vz) * dt) / 0.1)), dx = (vx * dt) / n, dz = (vz * dt) / n;
  for (let i = 0; i < n; i++) for (const [c, s] of TURNS) if (move(p, (dx * c - dz * s) * c, (dx * s + dz * c) * c, world, rad)) break;
}
