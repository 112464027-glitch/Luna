import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Avatar } from '../avatar/Avatar.jsx';
import { ONE_SHOT, SEAT } from '../avatar/clips.js';
import { callName } from '../avatar/options.js';
import { usePointerOrbit } from './controls.js';
import { ENTRY, NPCS, PLACES, SPOTS, START, ground, npcSolids, pool, solids, wet } from './layout.js';
import { CAR, DRIVE, RUN, WALK, circle, inside as onIsland, overlaps, step } from './physics.js';
import { WHEELS, WHEEL_R, carBody, carWheel } from './car.js';
import { mat } from './kit.js';
import { NPC } from '../content.js';
import { view } from './kit.js';
import { Trail } from './Trail.jsx';
import { doorOf } from './doors.js';

export const VIEW = { pitch: 0.74, wide: 13, tall: 18 }; // 預設視角與距離
const SEATED = [0.19, 0.3, -0.24]; // 駕駛座（車子座標）
export const SCALE = 0.74; // 角色模型單位 → 世界單位
const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, m) => Math.max(-m, Math.min(m, v));
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

const CAR_SPOT = { id: 'car', type: 'car' };
const SEE = 5; // NPC 注意到玩家的距離
function Npc({ info, walk, talking }) {
  const n = NPC[info.id], g = useRef(), rig = useRef(), y = useMemo(() => ground(...info.at), [info]), hi = useRef({ until: 0, seen: false, ry: info.ry }).current, [near, setNear] = useState(false);
  useFrame(({ clock, camera }, raw) => {
    const dt = Math.min(raw, 0.1);
    const dx = walk.x - info.at[0], dz = walk.z - info.at[1], d = Math.hypot(dx, dz), t = clock.elapsedTime;
    // 靠近時轉向玩家；玩家在它後方時最多側身，臉一定朝著畫面看得到的方向
    const see = d < SEE, eye = Math.atan2(camera.position.x - info.at[0], camera.position.z - info.at[1]);
    const face = see ? eye + clamp(wrap(Math.atan2(dx, dz) - eye), 0.75) : info.ry;
    hi.ry = turnTo(hi.ry, face, ease(6, dt)); g.current.rotation.y = hi.ry;
    if (rig.current) { const l = rig.current.look, k = ease(6, dt); l[0] += ((see ? clamp(wrap(eye - hi.ry), 0.5) : 0) - l[0]) * k; l[1] += ((see ? 0.42 : 0) - l[1]) * k; }
    if (d < SEE - 0.5 && !hi.seen) { hi.seen = true; hi.until = t + ONE_SHOT.Wave; }
    if (d > 7) hi.seen = false;
    if (d < 7 !== near) setNear(d < 7);
    if (rig.current) { rig.current.play(talking ? 'Talk' : t < hi.until ? 'Wave' : 'Idle'); }
  });
  return <group position={[info.at[0], y, info.at[1]]} ref={g}><Avatar config={n.look} clip={null} rigRef={rig} scale={SCALE} />{near && <Html center position={[0, 1.62, 0]} zIndexRange={[9, 0]}><span className="name">{n.name}</span></Html>}</group>;
}

// 第三人稱移動與跟隨鏡頭。walk 是和介面共用的物件：input（方向）、位置，以及 sit／emote／place 指令。
export function Walk({ avatar, walk, trees, active, inside, talk, onNear, target }) {
  const { camera, size, gl } = useThree(), body = useRef(), rig = useRef();
  const world = useMemo(() => ({ solids: [...solids(trees), ...npcSolids], wet }), [trees]);
  // 必須在第一格畫面之前就有位置，否則鏡頭會算出 NaN，整個畫面只剩天空
  if (!Number.isFinite(walk.x) || !Number.isFinite(walk.z)) Object.assign(walk, { x: START[0], z: START[1], yaw: Math.PI });
  const orbit = walk.orbit, st = useRef({ v: 0, y: null, near: null, until: 0, one: null, sit: null, cy: null, lx: 0, lz: 0, dive: null, far: 1, roll: 0, parked: null }).current;
  const car = useRef(), wheels = useRef([]), cg = useMemo(() => ({ body: carBody(), wheel: carWheel() }), []);
  walk.car ||= { x: START[0] + 1.7, z: START[1] + 0.3, yaw: Math.PI };
  // 走路時，停著的車也是障礙物
  const land = () => (walk.driving ? (st.road ||= { ...world, wet: pool }) : (st.parked ||= { ...world, solids: [...world.solids, circle(walk.car.x, walk.car.z, 0.6, 0.8)] }));
  usePointerOrbit(gl.domElement, orbit);
  useEffect(() => {
    walk.solids = world.solids;
    // 從按鈕或地圖進入某區：人已經在附近就不移動
    walk.place = (id) => { const p = PLACES[id]; if (Math.hypot(walk.x - p.at[0], walk.z - p.at[1]) < p.size * 1.05) return; [walk.x, walk.z] = walk.driving ? free(...ENTRY[id], CAR) : ENTRY[id]; walk.yaw = Math.PI; orbit.yaw = 0; st.sit = null; st.y = null; st.cy = null; st.lx = st.lz = 0; };
    walk.reset = () => { orbit.to = 0; };
    const free = (x, z, rad) => { for (let r = 0; r < 4; r += 0.2) for (let a = 0; a < 6.28; a += r ? 0.4 : 7) { const p = [x + Math.sin(a) * r, z + Math.cos(a) * r]; if (onIsland(...p) && !(rad === CAR ? pool : wet)(...p) && !overlaps(...p, world.solids, rad)) return p; } return [x, z]; };
    // 上車：離車子遠時，車會開到身邊；下車：站到車旁
    walk.drive = (on) => {
      if (Boolean(walk.driving) === on || st.dive) return; st.v = 0; st.one = null; st.sit = null; st.parked = null;
      if (on) { const c = walk.car, close = Math.hypot(c.x - walk.x, c.z - walk.z) < 2.4; [walk.x, walk.z] = close ? free(c.x, c.z, CAR) : free(walk.x, walk.z, CAR); if (close) walk.yaw = c.yaw; walk.driving = true; } else {
        Object.assign(walk.car, { x: walk.x, z: walk.z, yaw: walk.yaw }); walk.driving = false;
        const side = [1, -1].map((k) => [walk.x + Math.cos(walk.yaw) * 1.02 * k, walk.z - Math.sin(walk.yaw) * 1.02 * k]).find(([a, b]) => onIsland(a, b) && !wet(a, b) && !overlaps(a, b, world.solids));
        [walk.x, walk.z] = side || free(walk.x, walk.z, 1.0);
      }
    };
    walk.sit = (seat) => { st.sit = seat; };
    // 進門：角色走向門口，鏡頭跟著推進。真正的位置不變，出來時站在原地
    walk.dive = (id, spot) => { const d = doorOf(id, spot); st.sit = null; st.v = 0; st.dive = { d, t: 0, eye: camera.position.clone(), x: walk.x, z: walk.z }; walk.yaw = Math.atan2(d.x - walk.x, d.z - walk.z); };
    walk.undive = () => { if (st.dive) walk.yaw = Math.atan2(st.dive.d.nx, st.dive.d.nz); st.dive = null; st.cy = null; st.lx = st.lz = 0; };
    walk.emote = (clip, sec = ONE_SHOT[clip]) => { walk.mood = { clip, until: performance.now() + sec * 1000 }; if (st.sit) return; st.one = clip; st.until = performance.now() + sec * 1000; };
    walk.calm = () => { st.one = null; walk.mood = null; };
    if (import.meta.env.DEV) window.__walk = walk;
  }, [walk, world, orbit, st]);
  useEffect(() => () => { camera.near = 5; camera.clearViewOffset(); view.uOn.value = 0; }, [camera]);

  const placeCar = (dt, steer = 0) => {
    const c = walk.car, g = car.current;
    if (walk.driving) { c.x = walk.x; c.z = walk.z; c.yaw = walk.yaw; }
    g.position.set(c.x, walk.driving && st.y !== null ? st.y : ground(c.x, c.z), c.z); g.rotation.set(0, c.yaw, 0);
    if (walk.driving) st.roll += (st.v * dt) / WHEEL_R;
    st.steer = (st.steer || 0) + (steer - (st.steer || 0)) * ease(10, dt || 0.016);
    wheels.current.forEach((w, i) => { if (w) w.rotation.set(st.roll, i < 2 ? st.steer : 0, 0, 'YXZ'); });
  };
  useFrame((_, raw) => {
    if (inside) return; // 在室內時鏡頭交給 Room
    const dt = Math.min(raw, 0.12), now = performance.now(), inp = walk.input;
    let [ix, iy] = active ? (Math.hypot(...inp.joy) > 0.18 ? inp.joy : inp.key) : [0, 0];
    const mag = Math.hypot(ix, iy), go = mag > 0;
    if (go) { ix /= mag; iy /= mag; } // 斜走不會比較快；搖桿只決定方向與走或跑
    const run = go && (inp.run || Math.hypot(...inp.joy) > 0.92);
    if (st.sit && go) { const [sx, sz, ry] = st.sit; [walk.x, walk.z] = [[0, 0.62], [0.95, 0.1], [-0.95, 0.1], [0, -0.7]].map(([a, b]) => [sx + a * Math.cos(ry) + b * Math.sin(ry), sz - a * Math.sin(ry) + b * Math.cos(ry)]).find(([a, b]) => !overlaps(a, b, world.solids)) || [walk.x, walk.z]; st.sit = null; }
    const auto = walk.driving; let steer = 0;
    if (!auto) st.v += ((go ? (run ? RUN : WALK) : 0) - st.v) * ease(12, dt);
    else if (!go) st.v += -st.v * ease(9, dt);
    if (st.v < 0.03) st.v = 0;
    if (go) {
      const s = Math.sin(orbit.yaw), c = Math.cos(orbit.yaw), dx = c * ix - s * iy, dz = -s * ix - c * iy;
      st.dx = dx; st.dz = dz; st.one = null;
      if (auto) { // 車子會轉彎：車頭轉向要去的方向，再往車頭方向前進
        const gap = wrap(Math.atan2(dx, dz) - walk.yaw); steer = clamp(gap, 0.6); walk.yaw += clamp(gap, 4.4 * dt);
        st.v += (DRIVE * Math.max(0.12, Math.cos(gap)) * Math.min(1, 0.45 + mag * 0.55) - st.v) * ease(2.6, dt);
      } else walk.yaw = turnTo(walk.yaw, Math.atan2(dx, dz), ease(12, dt));
    }
    if (auto) { st.dx = Math.sin(walk.yaw); st.dz = Math.cos(walk.yaw); }
    if (st.v && st.dx !== undefined && !st.sit) { const ox = walk.x, oz = walk.z; step(walk, st.dx * st.v, st.dz * st.v, dt, land(), auto ? CAR : undefined); if (auto && Math.hypot(walk.x - ox, walk.z - oz) < st.v * dt * 0.5) st.v *= 0.94; }
    walk.speed = st.v; walk.clip = rig.current?.current;

    // 動畫：移動優先，其次是坐下、單次動作、待機
    let clip = 'Idle', rate = 1;
    if (st.sit || auto) clip = 'Sit';
    else if (st.v > WALK + 0.6) { clip = 'Run'; rate = st.v / 4.2; }
    else if (st.v > 0.25) { clip = 'Walk'; rate = Math.max(0.6, st.v / 2); }
    else if (st.one && now < st.until) clip = st.one;
    else if (talk) clip = 'Talk';
    const h = avatar.appearance.height;
    rig.current?.play(clip, rate / (clip === 'Walk' || clip === 'Run' ? h : 1));

    const [px, pz, ty] = st.sit ? [st.sit[0] + Math.sin(st.sit[2]) * 0.05, st.sit[1] + Math.cos(st.sit[2]) * 0.05, 0.405 - SEAT * SCALE * h] : [walk.x, walk.z, ground(walk.x, walk.z)];
    if (st.sit) { walk.x = px; walk.z = pz; walk.yaw = turnTo(walk.yaw, st.sit[2], ease(10, dt)); }
    st.y = st.y === null ? ty : st.y + (ty - st.y) * ease(14, dt);
    if (auto) { const s = Math.sin(walk.yaw), c = Math.cos(walk.yaw), [a, b, e] = SEATED; body.current.position.set(px + a * c + e * s, st.y + b + 0.1 - SEAT * SCALE * h, pz - a * s + e * c); } else body.current.position.set(px, st.y, pz);
    body.current.rotation.y = walk.yaw; walk.y = st.y; placeCar(dt, steer);

    // 最近的互動點
    let near = null, best = 1;
    if (active && !st.sit) for (const s of SPOTS) { if (auto && s.type === 'sit') continue; const d = Math.hypot(s.x - walk.x, s.z - walk.z) / (auto ? s.r + 0.45 : s.r); if (d < best) { best = d; near = s; } }
    if (active && !near && !auto && !st.sit && Math.hypot(walk.car.x - walk.x, walk.car.z - walk.z) < 1.5) near = CAR_SPOT;
    if (near !== st.near) { st.near = near; onNear(near); }

    if (st.dive) {
      if (walk.driving) placeCar(0);
      const { d, eye } = st.dive, t = (st.dive.t = Math.min(1, st.dive.t + dt / 0.85)), k = t * t * (3 - 2 * t), go = Math.min(1, t * 1.15);
      const ax = st.dive.x + (d.x + d.nx * 0.35 - st.dive.x) * go, az = st.dive.z + (d.z + d.nz * 0.35 - st.dive.z) * go;
      body.current.position.set(ax, ground(ax, az), az); body.current.rotation.y = walk.yaw; rig.current?.play('Walk', 1.4);
      const mix = (a, b) => a + (b - a) * k, far = size.height > size.width ? 5.4 : 4;
      camera.near = 0.3; camera.clearViewOffset();
      camera.position.set(mix(eye.x, d.x + d.nx * far), mix(eye.y, d.y + 0.7), mix(eye.z, d.z + d.nz * far));
      camera.lookAt(mix(st.dive.x, d.x), mix(st.y + 0.7, d.y), mix(st.dive.z, d.z));
      view.uEye.value.copy(camera.position); view.uWho.value.set(ax, d.y, az); view.uOn.value = 1;
      return;
    }

    // 鏡頭：固定的斜上方視角，只有使用者拖曳時才轉。擋住角色的東西由 seeThrough 變透明，鏡頭不閃避
    if (orbit.to !== null) { const g = Math.atan2(Math.sin(orbit.to - orbit.yaw), Math.cos(orbit.to - orbit.yaw)); orbit.yaw += g * ease(8, dt); orbit.pitch += (VIEW.pitch - orbit.pitch) * ease(8, dt); orbit.zoom += (1 - orbit.zoom) * ease(8, dt); if (Math.abs(g) < 0.005 && Math.abs(orbit.pitch - VIEW.pitch) < 0.005) orbit.to = null; }
    const tall = size.height > size.width, dist = (tall ? VIEW.tall : VIEW.wide) * orbit.zoom * (st.far += ((auto ? 1.28 : 1) - st.far) * ease(3, dt));
    // 往前進方向多看一點
    const ahead = st.v && !st.sit ? Math.min(2, (st.v / RUN) * 1.3) : 0;
    st.lx += ((st.dx || 0) * ahead - st.lx) * ease(2.2, dt); st.lz += ((st.dz || 0) * ahead - st.lz) * ease(2.2, dt);
    st.cy = st.cy === null ? st.y : st.cy + (st.y - st.cy) * ease(4, dt);
    const tx = px + st.lx, ty2 = st.cy + 0.8 * h, tz = pz + st.lz, cp = Math.cos(orbit.pitch);
    camera.position.set(tx + Math.sin(orbit.yaw) * cp * dist, ty2 + Math.sin(orbit.pitch) * dist, tz + Math.cos(orbit.yaw) * cp * dist);
    camera.lookAt(tx, ty2, tz);
    view.uEye.value.copy(camera.position); view.uWho.value.set(px, st.y + 0.7 * h, pz); view.uOn.value = 1;
    if (camera.near !== 1) camera.near = 1;
    camera.setViewOffset(size.width, size.height, 0, 0, size.width, size.height);
  });
  return (
    <>
      <group ref={body}><Avatar config={avatar} clip={null} rigRef={rig} scale={SCALE} /><Html center position={[0, 1.42 * avatar.appearance.height + 0.12, 0]} zIndexRange={[9, 0]}><span className="name me">{callName(avatar)}</span></Html></group>
      <group ref={car}><mesh geometry={cg.body} material={mat} castShadow receiveShadow />{WHEELS.map(([x, z], i) => <mesh key={i} geometry={cg.wheel} material={mat} position={[x, WHEEL_R, z]} castShadow ref={(m) => { wheels.current[i] = m; }} />)}</group>
      <Trail walk={walk} solids={world.solids} target={active ? target : null} />
      {NPCS.map((n) => <Npc key={n.id} info={n} walk={walk} talking={talk === n.id} />)}
    </>
  );
}
