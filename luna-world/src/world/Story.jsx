import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Avatar } from '../avatar/Avatar.jsx';
import { mat } from './kit.js';
import { kabut, lunarCup, shard } from './car.js';
import { ground, PLACES, SPOTS } from './layout.js';
import { TARGETS } from './guide.js';

const MOON = [PLACES.hub.at[0], 6.1, PLACES.hub.at[1]], IDS = Object.keys(TARGETS);
const spot = (id) => { const s = SPOTS.find((q) => q.id === TARGETS[id]); return [s.x, ground(s.x, s.z) + 3.1, s.z]; };
const ease = (r, dt) => 1 - Math.exp(-r * dt), smooth = (t) => t * t * (3 - 2 * t), clamp = (v) => Math.max(0, Math.min(1, v));
// 鏡頭 [位置, 看向]，霧怪位置與大小
const SHOT = {
  calm: { eye: [-2, 15, 30], at: [-3, 1, -4], k: [-9, -10, -26, 2.2] },
  rise: { eye: [-4, 7.5, 9], at: [-8.6, 5.6, -13], k: [-9, 7.2, -23, 2.6] },
  eat: { eye: [-6, 7.2, 5], at: [-8.4, 6.6, -12], k: [-8.4, 7.3, -14.6, 2] },
  burp: { eye: [-5.4, 9, 11], at: [-8, 6.4, -12], k: [-9, 7.6, -17, 2.3] },
  luna: { eye: [1.6, 3.9, 20.5], at: [0, 2.9, 10.5], k: [-12, 9, -26, 2.2] },
  wide: { eye: [0, 27, 30], at: [0, 0, -1.5], k: [-14, 8, -26, 2.4] },
  return: { eye: [-6, 7.4, 6], at: [-8.4, 5.8, -12], k: [4, 6, -30, 1.8] },
  sorry: { eye: [2.2, 3, 24], at: [1.9, 1.5, 15], k: [1.9, 1.35, 15, 0.52] },
  tea: { eye: [0.9, 3.8, 26], at: [0.4, 2.1, 12.4], k: [1.9, 1.35, 15, 0.52] },
  party: { eye: [0.3, 5.4, 28], at: [0.1, 2.5, 11], k: [1.9, 1.35, 15, 0.52] },
};
export const DARK = { calm: 0, rise: 0.15, eat: 0.75, burp: 0.8, luna: 0.75, wide: 0.75 };

export function Kabut({ at, size = 1, open, sorry }) {
  const g = useMemo(kabut, []), all = useRef(), eyes = useRef(), mouth = useRef(), st = useRef({ p: [...at], s: size, o: 0.25 }).current;
  useFrame(({ clock }, raw) => {
    const dt = Math.min(raw, 0.1), t = clock.elapsedTime, k = ease(2.6, dt);
    st.p = st.p.map((v, i) => v + (at[i] - v) * k); st.s += (size - st.s) * k; st.o += ((open?.() ?? 0.28) - st.o) * ease(9, dt);
    const b = Math.sin(t * 1.8) * 0.03;
    all.current.position.set(st.p[0], st.p[1] + Math.sin(t * 1.1) * 0.12 * st.s, st.p[2]); all.current.scale.set(st.s * (1 + b), st.s * (1 - b), st.s);
    eyes.current.scale.y = t % 4.1 < 0.14 ? 0.1 : 1; mouth.current.scale.set(0.75 + st.o * 0.5, st.o, 1);
  });
  return <group ref={all}><mesh geometry={g.body} material={mat} /><mesh geometry={g.brows} material={mat} position={[0, 0.92, 1.2]} scale={[1, sorry ? -1 : 1, 1]} /><mesh ref={eyes} geometry={g.eyes} material={mat} position={[0, 0.42, 1.3]} /><mesh ref={mouth} geometry={g.mouth} material={mat} position={[0, -0.38, 1.27]} /></group>;
}

const glow = new THREE.MeshBasicMaterial({ color: '#ffe27a' });
const COLORS = ['#ff5f97', '#ffd53d', '#4a9df0', '#2fbfb0', '#a583ea', '#ffffff'];
function Confetti() {
  const ref = useRef(), o = useMemo(() => new THREE.Object3D(), []), bits = useMemo(() => Array.from({ length: 130 }, (_, i) => [Math.sin(i * 12.9) * 9, (i * 0.61803) % 1, 8 + ((i * 7) % 11), 0.8 + ((i * 3) % 7) * 0.12]), []);
  useEffect(() => { bits.forEach((_, i) => ref.current.setColorAt(i, new THREE.Color(COLORS[i % 6]))); ref.current.instanceColor.needsUpdate = true; }, [bits]);
  useFrame(({ clock }) => { const t = clock.elapsedTime; bits.forEach(([x, p, z, v], i) => { o.position.set(x + Math.sin(t * 2 + i) * 0.3, 10 - ((p * 10 + t * v * 1.6) % 10), z); o.rotation.set(t * v * 2, i, t * v); o.updateMatrix(); ref.current.setMatrixAt(i, o.matrix); }); ref.current.instanceMatrix.needsUpdate = true; });
  return <instancedMesh ref={ref} args={[null, null, 130]} frustumCulled={false}><planeGeometry args={[0.16, 0.24]} /><meshBasicMaterial side={THREE.DoubleSide} /></instancedMesh>;
}

// 開場與結局：在真正的島上演出，只有鏡頭、霧怪、月光碎片會動
export function Story({ shot, avatar, moon }) {
  const { camera, size } = useThree(), s = SHOT[shot], st = useRef({ eye: null, at: null, since: 0, shot: null }).current, geo = useMemo(() => ({ s: shard(), cup: lunarCup() }), []), bits = useRef([]), spots = useMemo(() => IDS.map(spot), []);
  const end = ['return', 'sorry', 'tea', 'party'].includes(shot);
  useEffect(() => () => { camera.near = 5; }, [camera]);
  useFrame(({ clock }, raw) => {
    const now = clock.elapsedTime, dt = Math.min(raw, 0.1), tall = size.height > size.width ? 1.5 : 1;
    if (st.shot !== shot) { st.shot = shot; st.since = now; if (['luna', 'sorry'].includes(shot)) st.eye = null; }
    const t = now - st.since, goal = s.eye.map((v, i) => s.at[i] + (v - s.at[i]) * tall * (1.06 - 0.06 * clamp(t / 6)));
    if (!st.eye) { st.eye = [...goal]; st.at = [...s.at]; }
    const k = ease(2.2, dt); st.eye = st.eye.map((v, i) => v + (goal[i] - v) * k); st.at = st.at.map((v, i) => v + (s.at[i] - v) * k);
    camera.near = 1; camera.position.set(...st.eye); camera.lookAt(...st.at); camera.setViewOffset(size.width, size.height, 0, size.height * 0.09, size.width, size.height);
    // 月亮：被吃掉時吸進嘴裡，結局時回來
    const m = shot === 'calm' || shot === 'rise' ? 1 : shot === 'eat' ? 1 - smooth(clamp((t - 0.7) / 0.5)) : end ? (shot === 'return' ? smooth(clamp((t - 1.1) / 0.6)) : 1) : 0;
    moon.current = m;
    bits.current.forEach((b, i) => {
      if (!b) return;
      const from = shot === 'burp', to = shot === 'return', p = from ? smooth(clamp((t - 0.35 - i * 0.12) / 1.3)) : to ? 1 - smooth(clamp((t - i * 0.08) / 1.1)) : 1;
      b.visible = shot === 'luna' || shot === 'wide' || (from && p > 0) || (to && p > 0.02);
      const mouth = from ? [-9, 7, -14.5] : MOON;
      b.position.set(mouth[0] + (spots[i][0] - mouth[0]) * p, mouth[1] + (spots[i][1] - mouth[1]) * p + Math.sin(p * Math.PI) * 5, mouth[2] + (spots[i][2] - mouth[2]) * p);
      b.rotation.y = now * 2 + i; b.scale.setScalar(shot === 'wide' ? 3.4 : 1.8);
    });
  });
  const began = useRef(0); useEffect(() => { began.current = performance.now(); }, [shot]);
  const mouth = () => { const t = (performance.now() - began.current) / 1000; return shot === 'eat' ? (t < 1.05 ? 1.7 : 0.35 + Math.abs(Math.sin(t * 9)) * 0.3) : shot === 'burp' ? (t < 1.3 ? 1.3 : 0.3) : shot === 'rise' ? 0.35 + Math.abs(Math.sin(t * 5)) * 0.5 : 0.3; };
  return (
    <>
      <Kabut at={s.k.slice(0, 3)} size={s.k[3]} open={mouth} sorry={end} />
      {IDS.map((id, i) => <mesh key={id} geometry={geo.s} material={glow} visible={false} ref={(m) => { bits.current[i] = m; }} />)}
      {(shot === 'tea' || shot === 'party') && <mesh geometry={geo.cup} material={mat} position={[0.62, 1.2, 15.9]} scale={0.5} />}
      {end && avatar && shot !== 'return' && <group position={[-1.5, ground(-1.5, 14.8), 14.8]} rotation={[0, 0.35, 0]}><Avatar config={avatar} clip={shot === 'party' ? 'Celebrate' : 'Idle'} scale={0.95} /></group>}
      {shot === 'party' && <Confetti />}
    </>
  );
}

// 島上還沒找回的月光：浮在每一區的入口
export function Shards({ done }) {
  const geo = useMemo(shard, []), refs = useRef([]), spots = useMemo(() => IDS.map(spot), []);
  useFrame(({ clock }) => refs.current.forEach((m, i) => { if (m) { m.rotation.y = clock.elapsedTime * 1.6 + i; m.position.y = spots[i][1] + Math.sin(clock.elapsedTime * 2.4 + i) * 0.14; } }));
  return IDS.map((id, i) => !done[id] && <mesh key={id} geometry={geo} material={glow} position={spots[i]} scale={1.7} ref={(m) => { refs.current[i] = m; }} />);
}
