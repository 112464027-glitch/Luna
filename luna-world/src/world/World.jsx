import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, PerformanceMonitor } from '@react-three/drei';
import { C, Kit, ball, mat, rng, seeThrough } from './kit.js';
import * as M from './models.js';
import { BRIDGE, HILLS, HOUSES, PATHS, PLACES, POND } from './layout.js';
import { edge } from './physics.js';
import { Walk } from './Walk.jsx';
import { Room } from './Room.jsx';
import { DARK, Kabut, Shards, Story } from './Story.jsx';
import { TOPICS, ZONES } from '../content.js';
import { T } from '../lang.jsx';

const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const blob = (k) => new THREE.Shape(Array.from({ length: 96 }, (_, i) => new THREE.Vector2(...edge((i / 96) * Math.PI * 2, k))));

function ground() {
  const k = new Kit();
  const slab = (shape, h, color, y, bevel) => k.add(new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 }), color, [0, y, 0], [Math.PI / 2, 0, 0]);
  // ExtrudeGeometry 轉平後 z 往下長，形狀的 y 對應世界的 z
  slab(blob(1.045), 1.2, C.sand, -0.62, 0.2);
  slab(blob(0.985), 0.6, C.grass, -0.3, 0.3);
  // 草地深淺色塊
  const r = rng(11);
  for (let i = 0; i < 16; i++) k.add(new THREE.CircleGeometry(1.2 + r() * 2, 24), '#9ddb5b', [(r() - 0.5) * 30, 0.012 + i * 0.0006, (r() - 0.5) * 27 - 1], [-Math.PI / 2, 0, r() * 3], [1.5, 1, 1]);
  // 後方與兩側的山丘
  for (const [x, z, s, h, c] of HILLS) k.add(ball(1, 28, 14), c, [x, -0.05, z], [0, 0, 0], [s, h, s * 0.85]);
  PATHS.forEach((pts, n) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    for (const [w, c, y] of [[1.05, C.pathEdge, 0.035], [0.86, C.path, 0.055]]) {
      const N = 40, v = [];
      const at = (i, s) => { const p = curve.getPoint(i / N), d = curve.getTangent(i / N); return [p.x + d.z * s * w, y + n * 0.0015, p.z - d.x * s * w]; };
      for (let i = 0; i < N; i++) v.push(...at(i, -1), ...at(i, 1), ...at(i + 1, -1), ...at(i, 1), ...at(i + 1, 1), ...at(i + 1, -1));
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      g.computeVertexNormals();
      if (g.attributes.normal.getY(0) < 0) { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) [a[i + 3 + j], a[i + 6 + j]] = [a[i + 6 + j], a[i + 3 + j]]; g.computeVertexNormals(); }
      k.add(g, c);
    }
  });
  const [px, pz, rx, rz] = POND;
  k.add(new THREE.CircleGeometry(1, 40), C.sand, [px, 0.03, pz], [-Math.PI / 2, 0, 0], [rx + 0.4, rz + 0.4, 1]).add(new THREE.CircleGeometry(1, 40), C.water, [px, 0.045, pz], [-Math.PI / 2, 0, 0], [rx, rz, 1]);
  for (const [x, z, s] of [[-9, 11.4, 0.4], [-8.4, 13.1, 0.3], [-6, 12.9, 0.34]]) k.add(new THREE.CircleGeometry(s, 16, 0.4, 5.6), '#5cba55', [x, 0.06, z], [-Math.PI / 2, 0, 0]).add(ball(0.12, 8, 6), C.pink, [x, 0.13, z]);
  return k.build();
}

function scatter() {
  const r = rng(77), trees = M.treeKinds().map(() => []), flowers = [[], [], [], []];
  const free = (x, z, pad) => {
    for (const p of Object.values(PLACES)) if (Math.hypot(x - p.at[0], z - p.at[1]) < p.size * 0.98 + pad) return false;
    for (const [px, pz, rad] of [[0, 0, 3], [0.2, -15.8, 3], [-12.6, 9.2, 2.4], [10.6, 11.2, 2.7], [POND[0], POND[1], 3.4]]) if (Math.hypot(x - px, z - pz) < rad + pad) return false;
    for (const pts of PATHS) for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], t = THREE.MathUtils.clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1);
      if (Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)) < 1.15 + pad) return false;
    }
    return true;
  };
  const placed = [];
  for (let i = 0; i < 2600 && placed.length < 105; i++) {
    const t = r() * Math.PI * 2, [x, z] = edge(t, 0.93 * Math.sqrt(0.25 + r() * 0.75));
    if (z > 13.6 && Math.abs(x) < 6) continue; // 前方留空，避免擋住入口
    if (!free(x, z, 0.35) || placed.some(([a, b]) => Math.hypot(a - x, b - z) < 1.35)) continue;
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

function Many({ geo, items, shadow }) {
  const ref = useRef();
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    items.forEach(([x, z, s, ry], i) => { o.position.set(x, 0, z); o.rotation.y = ry; o.scale.setScalar(s); o.updateMatrix(); ref.current.setMatrixAt(i, o.matrix); });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [items]);
  return <instancedMesh ref={ref} args={[geo, seeThrough, items.length]} castShadow={shadow} receiveShadow={shadow} raycast={() => null} />;
}
const Mesh = ({ geo, ...p }) => <mesh geometry={geo} material={seeThrough} castShadow receiveShadow {...p} />;

export function Luna({ wave = true, ...props }) {
  const g = useMemo(M.lunaParts, []);
  const all = useRef(), head = useRef(), arm = useRef(), eyes = useRef();
  useFrame(({ clock }) => {
    if (reduced) return;
    const t = clock.elapsedTime;
    all.current.position.y = Math.abs(Math.sin(t * 1.7)) * 0.07;
    head.current.rotation.z = Math.sin(t * 1.1) * 0.07;
    if (wave) arm.current.rotation.z = 2.5 + Math.sin(t * 6) * 0.28 * (Math.sin(t * 0.8) > -0.2 ? 1 : 0.15);
    eyes.current.scale.y = t % 3.6 < 0.13 ? 0.12 : 1;
  });
  return (
    <group {...props}><group ref={all}>
      <Mesh geo={g.body} />
      <group ref={head} position={[0, 2.08, 0]} rotation={[-0.38, 0, 0]}>
        <Mesh geo={g.head} />
        <group ref={eyes} position={[0, 0.06, 0.76]}><Mesh geo={g.eye} position={[-0.24, 0, 0]} /><Mesh geo={g.eye} position={[0.24, 0, 0]} /></group>
      </group>
      <group ref={arm} position={[0.52, 1.12, 0]} rotation={[0, 0, wave ? 2.5 : 0.35]}><Mesh geo={g.arm} /></group>
      <Mesh geo={g.arm} position={[-0.52, 1.12, 0]} rotation={[0, 0, -0.35]} />
    </group></group>
  );
}

function Zone({ id, active, walking, walk, onEnter, done, children }) {
  const p = PLACES[id], ref = useRef(), [hot, setHot] = useState(false), [here, setHere] = useState(false), z = ZONES.find((q) => q.id === id);
  // 走到區域裡面時收起招牌，避免蓋住角色
  useFrame((_, dt) => { const h = walking && Math.hypot(walk.x - p.at[0], walk.z - p.at[1]) < p.size * 1.15; if (h !== here) setHere(h); const s = THREE.MathUtils.damp(ref.current.scale.y, hot && !active ? 1.045 : 1, 10, dt); ref.current.scale.setScalar(s); });
  useEffect(() => { document.body.style.cursor = hot && !active ? 'pointer' : ''; return () => { document.body.style.cursor = ''; }; }, [hot, active]);
  return (
    <group position={[p.at[0], 0, p.at[1]]}>
      <group ref={ref} onClick={(e) => { e.stopPropagation(); if (e.delta < 8 && !active && !walking) onEnter(id); }} onPointerOver={(e) => { e.stopPropagation(); if (!walking) setHot(true); }} onPointerOut={() => setHot(false)}>
        {children}
        <mesh position={[0, 1.6, 0]} visible={false}><cylinderGeometry args={[p.size * 0.85, p.size * 0.85, 3.4, 12]} /></mesh>
      </group>
      {active === null && !here && (
        <Html position={[0, p.top, id === 'plaza' ? -2.5 : id === 'village' ? -2.5 : -1]} zIndexRange={[10, 0]}>
          <button className={`sign${done ? ' done' : ''}`} style={{ '--c': z.color }} onClick={() => onEnter(id)} onPointerEnter={() => setHot(true)} onPointerLeave={() => setHot(false)}>
            <span className="num">{done ? '✓' : z.no}</span><span><b>{z.en}</b><T zh={z.zh} id={z.idn} /></span>
          </button>
        </Html>
      )}
    </group>
  );
}

function House({ i, topic, open, onTopic, showLabel }) {
  const geo = useMemo(() => M.house(i), [i]), ref = useRef(), [hot, setHot] = useState(false), [x, z, ry] = HOUSES[i], on = topic === TOPICS[i].id;
  useFrame((_, dt) => ref.current.scale.setScalar(THREE.MathUtils.damp(ref.current.scale.x, open && (hot || on) ? 1.1 : 1, 10, dt)));
  return (
    <group ref={ref} position={[x, 0, z]} rotation={[0, ry, 0]} onPointerOver={() => setHot(true)} onPointerOut={() => setHot(false)} onClick={(e) => { if (open) { e.stopPropagation(); onTopic(TOPICS[i].id); } }}>
      <Mesh geo={geo} />
      {showLabel && <Html center position={[0, 3.3, 0]} zIndexRange={[10, 0]}><button className={`tag${on ? ' on' : ''}`} onClick={() => onTopic(TOPICS[i].id)}><T zh={TOPICS[i].zh} id={TOPICS[i].idn} /></button></Html>}
    </group>
  );
}

function Train({ walk }) {
  const cars = useMemo(() => [M.trainCar(true), M.trainCar(false), M.trainCar(false)], []), refs = useRef([]);
  const [rx, rz, cz] = M.TRACK;
  const at = useRef(1.4);
  useFrame((_, dt) => {
    // 角色站在車廂旁邊時停車，不會穿過角色
    const x = walk.x - PLACES.station.at[0], y = walk.z - PLACES.station.at[1], wait = walk.on && refs.current.some((m) => m && Math.hypot(m.position.x - x, m.position.z - y) < (walk.driving ? 1.9 : 1.15));
    if (!reduced && !wait) at.current += Math.min(dt, 0.05) * 0.35;
    const base = at.current;
    refs.current.forEach((m, i) => {
      if (!m) return;
      const t = base - i * 0.42, dx = -Math.sin(t) * rx, dz = Math.cos(t) * rz;
      m.position.set(Math.cos(t) * rx, 0.05, cz + Math.sin(t) * rz);
      m.rotation.y = Math.atan2(-dz, dx);
    });
  });
  return cars.map((g, i) => <Mesh key={i} geo={g} ref={(m) => { refs.current[i] = m; }} />);
}

function Rides() {
  const g = useMemo(() => ({ car: M.carousel(), wheel: M.wheel(), cups: M.teacups(), tent: M.bigTent(), bridge: M.bridge(), b1: M.balloon(C.rose, C.white), b2: M.balloon(C.yellow, C.teal), cloud: M.cloud() }), []);
  const top = useRef(), rim = useRef(), cabins = useRef([]), cups = useRef(), b1 = useRef(), b2 = useRef(), clouds = useRef();
  useFrame(({ clock }) => {
    const t = reduced ? 0 : clock.elapsedTime;
    top.current.rotation.y = t * 0.35; cups.current.rotation.y = -t * 0.4; rim.current.rotation.z = t * 0.12;
    cabins.current.forEach((c) => { if (c) c.rotation.z = -t * 0.12; });
    b1.current.position.y = 7.4 + Math.sin(t * 0.6) * 0.4; b2.current.position.y = 8.6 + Math.sin(t * 0.5 + 2) * 0.4;
    clouds.current.position.x = Math.sin(t * 0.05) * 3;
  });
  return (
    <>
      <group position={[0, 0, 0]}><Mesh geo={g.car[0]} /><Mesh geo={g.car[1]} ref={top} /></group>
      <group position={[0.2, 0, -15.8]}>
        <Mesh geo={g.wheel[0]} />
        <group ref={rim} position={[0, 5, 0]}><Mesh geo={g.wheel[1]} />
          {Array.from({ length: 8 }, (_, i) => { const t = (i / 8) * Math.PI * 2; return <Mesh key={i} geo={g.wheel[2][i % 4]} position={[Math.cos(t) * 3.5, Math.sin(t) * 3.5, 0]} ref={(m) => { cabins.current[i] = m; }} />; })}
        </group>
      </group>
      <Mesh geo={g.cups} position={[-12.6, 0, 9.2]} ref={cups} />
      <Mesh geo={g.tent} position={[10.6, 0, 11.2]} rotation={[0, -0.3, 0]} />
      <Mesh geo={g.bridge} position={[POND[0], 0, POND[1]]} rotation={[0, BRIDGE.ry, 0]} scale={BRIDGE.scale} />
      <Mesh geo={g.b1} position={[-15.6, 7.4, -5]} ref={b1} /><Mesh geo={g.b2} position={[16.4, 8.6, -7]} ref={b2} />
      <group ref={clouds}>{[[-19, 5.5, -17, 1.5], [18.5, 5, -18, 1.7], [23, 4, 4, 1.2], [-23, 4, 6, 1.3]].map(([x, y, z, s], i) => <mesh key={i} geometry={g.cloud} material={mat} position={[x, y, z]} scale={s} />)}</group>
    </>
  );
}

// 固定斜俯視鏡頭：只平移與拉近，不旋轉
function Rig({ zone, intro, off }) {
  const { camera, size, gl } = useThree();
  const st = useRef({ x: 0, z: 0, d: 90, off: 0, pan: [0, 0] }).current;
  const portrait = size.width / size.height < 0.9;
  useEffect(() => { st.pan = [0, 0]; }, [zone, st]);
  useEffect(() => {
    const el = gl.domElement; let last = null;
    const down = (e) => { last = [e.clientX, e.clientY]; };
    const move = (e) => {
      if (!last || zone || !portrait) return;
      st.pan[0] = THREE.MathUtils.clamp(st.pan[0] - (e.clientX - last[0]) * 0.055, -7, 7);
      st.pan[1] = THREE.MathUtils.clamp(st.pan[1] - (e.clientY - last[1]) * 0.075, -6, 6);
      last = [e.clientX, e.clientY];
    };
    const up = () => { last = null; };
    el.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    return () => { el.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
  }, [gl, zone, portrait, st]);
  useFrame((_, dt) => {
    if (zone || off) return;
    const aspect = size.width / size.height, half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), pitch = portrait && !zone ? 0.98 : 0.74, yaw = 0;
    const p = zone && PLACES[zone];
    const side = size.width >= 820 ? 'right' : 'bottom';
    const freeW = p && side === 'right' ? (size.width - 440) / size.width : 1, freeH = p && side === 'bottom' ? 0.4 : p || intro ? 1 : portrait ? 0.84 : 0.87;
    const w = p ? p.size * 2.15 : portrait ? 27.5 : 42, h = p ? p.size * 1.9 : portrait ? 30 : 30;
    const dist = Math.max(w / 2 / (half * aspect * freeW), h / 2 / (half * freeH)) * (intro ? 1.12 : 1);
    const tx = p ? p.at[0] : st.pan[0], tz = p ? p.at[1] - 0.4 : (portrait ? -2.2 : -1.8) + st.pan[1];
    const k = reduced ? 1e3 : st.ready ? 3.2 : 1e3; dt = Math.min(dt, 0.05);
    st.ready = true;
    st.x = THREE.MathUtils.damp(st.x, tx, k, dt); st.z = THREE.MathUtils.damp(st.z, tz, k, dt); st.d = THREE.MathUtils.damp(st.d, dist, k, dt);
    st.ox = THREE.MathUtils.damp(st.ox || 0, (1 - freeW) / 2, k, dt); st.oy = THREE.MathUtils.damp(st.oy || 0, (1 - freeH) / 2, k, dt);
    const y = p ? 1.6 : 1;
    camera.position.set(st.x + Math.sin(yaw) * st.d * Math.cos(pitch), y + Math.sin(pitch) * st.d, st.z + Math.cos(yaw) * Math.cos(pitch) * st.d);
    camera.lookAt(st.x, y, st.z);
    camera.setViewOffset(size.width, size.height, st.ox * size.width, st.oy * size.height, size.width, size.height);
  });
  return null;
}

function Sun({ small, sun }) {
  return <directionalLight ref={sun} position={[-14, 26, 16]} intensity={2.5} color="#fff3dc" castShadow shadow-mapSize={small ? [1024, 1024] : [2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.04}
    shadow-camera-left={-26} shadow-camera-right={26} shadow-camera-top={24} shadow-camera-bottom={-24} shadow-camera-near={1} shadow-camera-far={70} />;
}

// 天空、海面與燈光：dark 0 是白天，1 是夜晚
function Sky({ dark, zone, small }) {
  const { scene } = useThree(), hemi = useRef(), sun = useRef(), sea = useRef(), st = useRef({ d: 0, zone: null }).current;
  const c = useMemo(() => Object.fromEntries(Object.entries({ sky: ['#6fd6ef', '#3a4a94'], sea: ['#5fcfec', '#3f5aa8'], sun: ['#fff3dc', '#a9b8ff'], hemi: ['#eaf8ff', '#a5b4f5'], soil: ['#c9b88a', '#6d6a98'] }).map(([k, v]) => [k, v.map((q) => new THREE.Color(q))])), []);
  useFrame((_, dt) => {
    const goal = zone ? 0 : dark; st.d = st.zone !== zone ? goal : st.d + (goal - st.d) * (1 - Math.exp(-2.4 * Math.min(dt, 0.1))); st.zone = zone;
    const k = st.d; if (!scene.background?.isColor) scene.background = new THREE.Color();
    scene.background.lerpColors(...c.sky, k); sea.current.color.lerpColors(...c.sea, k); sun.current.color.lerpColors(...c.sun, k); hemi.current.color.lerpColors(...c.hemi, k); hemi.current.groundColor.lerpColors(...c.soil, k);
    sun.current.intensity = 2.5 - 1.35 * k; hemi.current.intensity = 1.55 - 0.25 * k; shoreTint.lerpColors(WHITE, NIGHT, k);
  });
  return <><hemisphereLight ref={hemi} args={['#eaf8ff', '#c9b88a', 1.55]} /><Sun small={small} sun={sun} /><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.3, 0]}><planeGeometry args={[400, 400]} /><meshBasicMaterial ref={sea} color="#5fcfec" /></mesh></>;
}
const WHITE = new THREE.Color('#fff'), NIGHT = new THREE.Color('#6478c4'), shoreTint = new THREE.Color('#fff'), FOAM = [new THREE.Color('#8fe2f4'), new THREE.Color('#e6fbff')];

export default function World({ zone, topic, onEnter, onTopic, done, intro, onReady, avatar, walking, walk, paused, talk, active, onNear, target, shot, restored }) {
  const small = window.innerWidth < 820;
  const [dpr, setDpr] = useState(Math.min(window.devicePixelRatio, 1.5));
  const g = useMemo(() => ({ ground: ground(), plaza: M.plaza(), vbase: M.villageBase(), station: M.station(), clinic: M.clinic(), hub: M.hub(), moon: M.moon(), ring: M.ring(), trees: M.treeKinds(), flowers: [C.pink, C.white, C.orange, C.purple].map(M.flower), ...{ s: scatter() } }), []);
  const [awake, setAwake] = useState(true);
  useEffect(() => { const f = () => setAwake(!document.hidden); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);
  const on = Boolean(walking && avatar && !intro && !shot), moon = useRef(1), count = Object.values(done).filter(Boolean).length;
  // 月光找回越多，天色越亮；室內與開場畫面不變暗
  const dark = shot ? DARK[shot] || 0 : intro || paused || restored ? 0 : 0.62 * (1 - count / 5);
  if (!shot) moon.current = intro || restored ? 1 : 0; walk.on = on;
  const z = (id) => ({ id, active: intro || paused || shot ? 'intro' : zone, walking: on, walk, onEnter, done: done[id] });
  return (
    <Canvas flat shadows={{ type: THREE.PCFShadowMap }} dpr={dpr} frameloop={awake && !paused ? 'always' : 'never'} camera={{ fov: 26, near: 5, far: 260 }} gl={{ antialias: true, powerPreference: 'high-performance' }} onCreated={({ gl }) => { window.__luna = gl; onReady?.(); }}>
      <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(0.8, d - 0.25))} flipflops={3} />
      <Sky dark={dark} zone={zone} small={small} />
      {shot && <Story shot={shot} avatar={avatar} moon={moon} />}
      {!shot && !intro && !zone && !restored && <><Shards done={done} /><Kabut at={[6, 4.5, -30]} size={3.2 - count * 0.35} /></>}
      {zone && !intro && <Room zone={zone} avatar={avatar} walk={walk}>{zone === 'hub' && <group rotation={[0, -0.4, 0]}><Luna scale={0.72} /></group>}</Room>}
      {on ? <Walk {...{ avatar, walk, active, talk, onNear, target }} trees={g.s.trees} inside={Boolean(zone)} /> : <Rig zone={zone} intro={intro} off={Boolean(shot)} />}
      {!on && !intro && !shot && avatar && !zone && walk.x !== undefined && <Html center position={[walk.x, 1.9, walk.z]} zIndexRange={[30, 20]}><span className="here"><T zh="你在這裡" id="Kamu di sini" /></span></Html>}
      <Shore />
      <Mesh geo={g.ground} material={mat} castShadow={false} />
      {g.trees.map((t, i) => <Many key={i} geo={t} items={g.s.trees[i]} shadow />)}
      {g.flowers.map((t, i) => <Many key={i} geo={t} items={g.s.flowers[i]} />)}
      <Rides />
      <Zone {...z('plaza')}><Mesh geo={g.plaza} /><Luna position={[0, 0.54, 0.9]} scale={1.3} /></Zone>
      <Zone {...z('village')}><Mesh geo={g.vbase} />{HOUSES.map((_, i) => <House key={i} i={i} topic={topic} open={zone === 'village'} showLabel={zone === 'village' && !on} onTopic={onTopic} />)}</Zone>
      <Zone {...z('station')}><Mesh geo={g.station} /><Train walk={walk} /></Zone>
      <Zone {...z('clinic')}><Mesh geo={g.clinic} /></Zone>
      <Zone {...z('hub')}><Mesh geo={g.hub} /><HubTop moon={g.moon} ring={g.ring} lit={moon} /><Luna position={[1.75, 0.96, 2.35]} scale={0.8} /></Zone>
    </Canvas>
  );
}
function HubTop({ moon, ring, lit }) {
  const a = useRef(), b = useRef();
  useFrame(({ clock }) => { const t = reduced ? 0 : clock.elapsedTime; a.current.position.y = 6.1 + Math.sin(t) * 0.12; a.current.rotation.y = Math.sin(t * 0.5) * 0.4; b.current.rotation.y = t * 0.5; a.current.scale.setScalar(Math.max(0.001, lit.current)); });
  return <><Mesh geo={moon} ref={a} position={[0, 6.1, 0]} /><Mesh geo={ring} ref={b} position={[0, 3.4, 0]} rotation={[0.18, 0, 0.1]} /></>;
}
function Shore() {
  const geos = useMemo(() => [1.17, 1.1].map((k) => new THREE.ShapeGeometry(blob(k))), []), ref = useRef(), mats = useRef([]);
  useFrame(({ clock }) => { mats.current.forEach((m, i) => m?.color.copy(FOAM[i]).multiply(shoreTint)); if (!reduced) ref.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 0.8) * 0.006); });
  return <group rotation={[Math.PI / 2, 0, 0]} ref={ref}>{geos.map((g, i) => <mesh key={i} geometry={g} position={[0, 0, 1.28 - i * 0.02]}><meshBasicMaterial ref={(m) => { mats.current[i] = m; }} color={i ? '#e6fbff' : '#8fe2f4'} side={THREE.DoubleSide} /></mesh>)}</group>;
}
