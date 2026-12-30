import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Avatar } from '../avatar/Avatar.jsx';
import { ONE_SHOT, SEAT } from '../avatar/clips.js';
import { callName } from '../avatar/options.js';
import { usePointerOrbit } from './controls.js';
import { ENTRY, NPCS, PLACES, SPOTS, START, ground, npcSolids, solids, wet } from './layout.js';
import { RUN, WALK, overlaps, step } from './physics.js';
import { NPC } from '../content.js';
import { view } from './kit.js';
import { Trail } from './Trail.jsx';

export const VIEW = { pitch: 0.74, wide: 13, tall: 18 }; // 預設視角與距離
export const SCALE = 0.74; // 角色模型單位 → 世界單位
const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, m) => Math.max(-m, Math.min(m, v));
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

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
export function Walk({ avatar, walk, trees, active, panel, talk, onNear, target }) {
  const { camera, size, gl } = useThree(), body = useRef(), rig = useRef();
  const world = useMemo(() => ({ solids: [...solids(trees), ...npcSolids], wet }), [trees]);
  // 必須在第一格畫面之前就有位置，否則鏡頭會算出 NaN，整個畫面只剩天空
  if (!Number.isFinite(walk.x) || !Number.isFinite(walk.z)) Object.assign(walk, { x: START[0], z: START[1], yaw: Math.PI });
  const orbit = walk.orbit, st = useRef({ v: 0, y: null, near: null, until: 0, one: null, sit: null, cy: null, lx: 0, lz: 0, ox: 0, oy: 0 }).current;
  usePointerOrbit(gl.domElement, orbit);
  useEffect(() => {
    walk.solids = world.solids;
    // 從按鈕或地圖進入某區：人已經在附近就不移動
    walk.place = (id) => { const p = PLACES[id]; if (Math.hypot(walk.x - p.at[0], walk.z - p.at[1]) < p.size * 1.05) return; [walk.x, walk.z] = ENTRY[id]; walk.yaw = Math.PI; orbit.yaw = 0; st.sit = null; st.y = null; st.cy = null; st.lx = st.lz = 0; };
    walk.reset = () => { orbit.to = 0; };
    walk.sit = (seat) => { st.sit = seat; };
    walk.emote = (clip, sec = ONE_SHOT[clip]) => { if (st.sit) return; st.one = clip; st.until = performance.now() + sec * 1000; };
    walk.calm = () => { st.one = null; };
    if (import.meta.env.DEV) window.__walk = walk;
  }, [walk, world, orbit, st]);
  useEffect(() => () => { camera.near = 5; camera.clearViewOffset(); view.uOn.value = 0; }, [camera]);

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.12), now = performance.now(), inp = walk.input;
    let [ix, iy] = active ? (Math.hypot(...inp.joy) > 0.18 ? inp.joy : inp.key) : [0, 0];
    const mag = Math.hypot(ix, iy), go = mag > 0;
    if (go) { ix /= mag; iy /= mag; } // 斜走不會比較快；搖桿只決定方向與走或跑
    const run = go && (inp.run || Math.hypot(...inp.joy) > 0.92);
    if (st.sit && go) { const [sx, sz, ry] = st.sit; [walk.x, walk.z] = [[0, 0.62], [0.95, 0.1], [-0.95, 0.1], [0, -0.7]].map(([a, b]) => [sx + a * Math.cos(ry) + b * Math.sin(ry), sz - a * Math.sin(ry) + b * Math.cos(ry)]).find(([a, b]) => !overlaps(a, b, world.solids)) || [walk.x, walk.z]; st.sit = null; }
    st.v += ((go ? (run ? RUN : WALK) : 0) - st.v) * ease(12, dt);
    if (st.v < 0.03) st.v = 0;
    if (go) {
      const s = Math.sin(orbit.yaw), c = Math.cos(orbit.yaw), dx = c * ix - s * iy, dz = -s * ix - c * iy;
      st.dx = dx; st.dz = dz; st.one = null;
      walk.yaw = turnTo(walk.yaw, Math.atan2(dx, dz), ease(12, dt));
    }
    if (st.v && st.dx !== undefined && !st.sit) step(walk, st.dx * st.v, st.dz * st.v, dt, world);
    walk.speed = st.v; walk.clip = rig.current?.current;

    // 動畫：移動優先，其次是坐下、單次動作、待機
    let clip = 'Idle', rate = 1;
    if (st.sit) clip = 'Sit';
    else if (st.v > WALK + 0.6) { clip = 'Run'; rate = st.v / 4.2; }
    else if (st.v > 0.25) { clip = 'Walk'; rate = Math.max(0.6, st.v / 2); }
    else if (st.one && now < st.until) clip = st.one;
    else if (talk) clip = 'Talk';
    const h = avatar.appearance.height;
    rig.current?.play(clip, rate / (clip === 'Walk' || clip === 'Run' ? h : 1));

    const [px, pz, ty] = st.sit ? [st.sit[0] + Math.sin(st.sit[2]) * 0.05, st.sit[1] + Math.cos(st.sit[2]) * 0.05, 0.405 - SEAT * SCALE * h] : [walk.x, walk.z, ground(walk.x, walk.z)];
    if (st.sit) { walk.x = px; walk.z = pz; walk.yaw = turnTo(walk.yaw, st.sit[2], ease(10, dt)); }
    st.y = st.y === null ? ty : st.y + (ty - st.y) * ease(14, dt);
    body.current.position.set(px, st.y, pz); body.current.rotation.y = walk.yaw; walk.y = st.y;

    // 最近的互動點
    let near = null, best = 1;
    if (active && !st.sit) for (const s of SPOTS) { const d = Math.hypot(s.x - walk.x, s.z - walk.z) / s.r; if (d < best) { best = d; near = s; } }
    if (near !== st.near) { st.near = near; onNear(near); }

    // 鏡頭：固定的斜上方視角，只有使用者拖曳時才轉。擋住角色的東西由 seeThrough 變透明，鏡頭不閃避
    if (orbit.to !== null) { const g = Math.atan2(Math.sin(orbit.to - orbit.yaw), Math.cos(orbit.to - orbit.yaw)); orbit.yaw += g * ease(8, dt); orbit.pitch += (VIEW.pitch - orbit.pitch) * ease(8, dt); orbit.zoom += (1 - orbit.zoom) * ease(8, dt); if (Math.abs(g) < 0.005 && Math.abs(orbit.pitch - VIEW.pitch) < 0.005) orbit.to = null; }
    const side = size.width >= 820, tall = size.height > size.width, dist = (tall ? VIEW.tall : VIEW.wide) * orbit.zoom;
    // 往前進方向多看一點
    const ahead = st.v && !st.sit ? (st.v / RUN) * 1.3 : 0;
    st.lx += ((st.dx || 0) * ahead - st.lx) * ease(2.2, dt); st.lz += ((st.dz || 0) * ahead - st.lz) * ease(2.2, dt);
    st.cy = st.cy === null ? st.y : st.cy + (st.y - st.cy) * ease(4, dt);
    const tx = px + st.lx, ty2 = st.cy + 0.8 * h, tz = pz + st.lz, cp = Math.cos(orbit.pitch);
    camera.position.set(tx + Math.sin(orbit.yaw) * cp * dist, ty2 + Math.sin(orbit.pitch) * dist, tz + Math.cos(orbit.yaw) * cp * dist);
    camera.lookAt(tx, ty2, tz);
    view.uEye.value.copy(camera.position); view.uWho.value.set(px, st.y + 0.7 * h, pz); view.uOn.value = 1;
    st.ox += ((panel && side ? 440 / size.width / 2 : 0) - st.ox) * ease(4, dt); st.oy += ((panel && !side ? 0.29 : 0) - st.oy) * ease(4, dt);
    if (camera.near !== 1) camera.near = 1;
    camera.setViewOffset(size.width, size.height, st.ox * size.width, st.oy * size.height, size.width, size.height);
  });
  return (
    <>
      <group ref={body}><Avatar config={avatar} clip={null} rigRef={rig} scale={SCALE} /><Html center position={[0, 1.42 * avatar.appearance.height + 0.12, 0]} zIndexRange={[9, 0]}><span className="name me">{callName(avatar)}</span></Html></group>
      <Trail walk={walk} solids={world.solids} target={active ? target : null} />
      {NPCS.map((n) => <Npc key={n.id} info={n} walk={walk} talking={talk === n.id} />)}
    </>
  );
}
