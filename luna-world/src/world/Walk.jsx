import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { Avatar } from '../avatar/Avatar.jsx';
import { ONE_SHOT, SEAT } from '../avatar/clips.js';
import { callName } from '../avatar/options.js';
import { usePointerOrbit } from './controls.js';
import { ENTRY, NPCS, PLACES, SPOTS, START, ground, npcSolids, solids, wet } from './layout.js';
import { RUN, WALK, clearDistance, overlaps, step } from './physics.js';
import { NPC } from '../content.js';

export const SCALE = 0.74; // 角色模型單位 → 世界單位
const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

function Npc({ info, walk, talking }) {
  const n = NPC[info.id], g = useRef(), rig = useRef(), y = useMemo(() => ground(...info.at), [info]), hi = useRef({ until: 0, seen: false }).current, [near, setNear] = useState(false);
  useFrame(({ clock }, dt) => {
    const dx = walk.x - info.at[0], dz = walk.z - info.at[1], d = Math.hypot(dx, dz), t = clock.elapsedTime;
    g.current.rotation.y = turnTo(g.current.rotation.y, d < 3.2 ? Math.atan2(dx, dz) : info.ry, ease(5, dt));
    if (d < 3 && !hi.seen) { hi.seen = true; hi.until = t + ONE_SHOT.Wave; }
    if (d > 6) hi.seen = false;
    if (d < 7 !== near) setNear(d < 7);
    if (rig.current) { rig.current.play(talking ? 'Talk' : t < hi.until ? 'Wave' : 'Idle'); }
  });
  return <group position={[info.at[0], y, info.at[1]]} ref={g} rotation={[0, info.ry, 0]}><Avatar config={n.look} clip={null} rigRef={rig} scale={SCALE} />{near && <Html center position={[0, 1.62, 0]} zIndexRange={[9, 0]}><span className="name">{n.name}</span></Html>}</group>;
}

// 第三人稱移動與跟隨鏡頭。walk 是和介面共用的物件：input（方向）、位置，以及 sit／emote／place 指令。
export function Walk({ avatar, walk, trees, active, panel, talk, onNear }) {
  const { camera, size, gl } = useThree(), body = useRef(), rig = useRef();
  const world = useMemo(() => ({ solids: [...solids(trees), ...npcSolids], wet }), [trees]);
  const orbit = walk.orbit, st = useRef({ v: 0, y: null, near: null, until: 0, one: null, sit: null, cam: null, ox: 0, oy: 0, dist: 5 }).current;
  usePointerOrbit(gl.domElement, orbit);
  useEffect(() => {
    if (walk.x === undefined) Object.assign(walk, { x: START[0], z: START[1], yaw: Math.PI });
    walk.solids = world.solids;
    // 從按鈕或地圖進入某區：人已經在附近就不移動
    walk.place = (id) => { const p = PLACES[id]; if (Math.hypot(walk.x - p.at[0], walk.z - p.at[1]) < p.size * 1.05) return; [walk.x, walk.z] = ENTRY[id]; walk.yaw = Math.PI; orbit.yaw = 0; st.sit = null; st.y = null; st.cam = null; };
    walk.sit = (seat) => { st.sit = seat; orbit.to = seat[2] + 1.15; };
    walk.emote = (clip, sec = ONE_SHOT[clip]) => { if (st.sit) return; st.one = clip; st.until = performance.now() + sec * 1000; };
    walk.calm = () => { st.one = null; };
    if (import.meta.env.DEV) window.__walk = walk;
  }, [walk, world, orbit, st]);
  useEffect(() => () => { camera.near = 5; camera.clearViewOffset(); }, [camera]);

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05), now = performance.now(), inp = walk.input;
    let [ix, iy] = active ? (Math.hypot(...inp.joy) > 0.18 ? inp.joy : inp.key) : [0, 0];
    const mag = Math.hypot(ix, iy), go = mag > 0;
    if (go) { ix /= mag; iy /= mag; } // 斜走不會比較快；搖桿只決定方向與走或跑
    const run = go && (inp.run || Math.hypot(...inp.joy) > 0.92);
    if (st.sit && go) { const [sx, sz, ry] = st.sit; [walk.x, walk.z] = [[0, 0.62], [0.95, 0.1], [-0.95, 0.1], [0, -0.7]].map(([a, b]) => [sx + a * Math.cos(ry) + b * Math.sin(ry), sz - a * Math.sin(ry) + b * Math.cos(ry)]).find(([a, b]) => !overlaps(a, b, world.solids)) || [walk.x, walk.z]; st.sit = null; orbit.to = null; }
    st.v += ((go ? (run ? RUN : WALK) : 0) - st.v) * ease(12, dt);
    if (st.v < 0.03) st.v = 0;
    if (go) {
      const s = Math.sin(orbit.yaw), c = Math.cos(orbit.yaw), dx = c * ix - s * iy, dz = -s * ix - c * iy;
      st.dx = dx; st.dz = dz; st.one = null;
      walk.yaw = turnTo(walk.yaw, Math.atan2(dx, dz), ease(12, dt));
      if (!orbit.held && now - (orbit.used || 0) > 1400) orbit.yaw = turnTo(orbit.yaw, walk.yaw + Math.PI, Math.abs(ix) * 0.75 * dt);
    }
    if (st.v && st.dx !== undefined && !st.sit) step(walk, st.dx * st.v, st.dz * st.v, dt, world);
    walk.speed = st.v; walk.clip = rig.current?.current;

    // 動畫：移動優先，其次是坐下、單次動作、待機
    let clip = 'Idle', rate = 1;
    if (st.sit) clip = 'Sit';
    else if (st.v > 3) { clip = 'Run'; rate = st.v / RUN; }
    else if (st.v > 0.25) { clip = 'Walk'; rate = Math.max(0.6, st.v / WALK); }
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

    // 鏡頭
    if (orbit.to !== null) { const g = Math.atan2(Math.sin(orbit.to - orbit.yaw), Math.cos(orbit.to - orbit.yaw)); orbit.yaw += g * ease(5, dt); if (Math.abs(g) < 0.01) orbit.to = null; }
    const side = size.width >= 820, tall = size.height > size.width, want = (tall ? 6.4 : 5.2) * orbit.zoom;
    const goal = [px, st.y + 0.95 * h, pz];
    st.cam = st.cam ? st.cam.map((v, i) => v + (goal[i] - v) * ease(i === 1 ? 7 : 12, dt)) : goal;
    // 被擋住時先把鏡頭抬高，抬高也不夠才拉近
    const aim = (pitch) => [Math.sin(orbit.yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(orbit.yaw) * Math.cos(pitch)];
    let lift = orbit.pitch, room = -1;
    for (const p of [orbit.pitch, 0.5, 0.75, 1, 1.2]) { if (p < orbit.pitch) continue; const f = clearDistance(...st.cam, ...aim(p), want, world.solids); if (f > room + 0.3) { room = f; lift = p; } if (f > want * 0.8) break; }
    st.pitch = st.pitch === undefined || orbit.held ? Math.max(orbit.pitch, orbit.held ? Math.min(st.pitch ?? 0, lift) : 0) : st.pitch + (lift - st.pitch) * ease(5, dt);
    const dir = aim(st.pitch), free = clearDistance(...st.cam, ...dir, want, world.solids);
    st.dist += (free - st.dist) * ease(free < st.dist ? 16 : 3.5, dt);
    camera.position.set(st.cam[0] + dir[0] * st.dist, 0, st.cam[2] + dir[2] * st.dist);
    camera.position.y = Math.max(st.cam[1] + dir[1] * st.dist, ground(camera.position.x, camera.position.z) + 0.3);
    camera.lookAt(...st.cam);
    st.ox += ((panel && side ? 440 / size.width / 2 : 0) - st.ox) * ease(4, dt); st.oy += ((panel && !side ? 0.29 : 0) - st.oy) * ease(4, dt);
    if (camera.near !== 0.1) camera.near = 0.1;
    camera.setViewOffset(size.width, size.height, st.ox * size.width, st.oy * size.height, size.width, size.height);
  });
  return (
    <>
      <group ref={body}><Avatar config={avatar} clip={null} rigRef={rig} scale={SCALE} /><Html center position={[0, 1.42 * avatar.appearance.height + 0.12, 0]} zIndexRange={[9, 0]}><span className="name me">{callName(avatar)}</span></Html></group>
      {NPCS.map((n) => <Npc key={n.id} info={n} walk={walk} talking={talk === n.id} />)}
    </>
  );
}
