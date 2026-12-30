import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { PLACES, ground, pool } from './layout.js';
import { doorOf } from './doors.js';
import { T } from '../lang.jsx';
import { makeGuide } from './guide.js';
import { ZONES } from '../content.js';

const COUNT = 9, GAP = 0.95;
const chevron = (w, t) => { const s = new THREE.Shape(); s.moveTo(0, w); s.lineTo(w, 0); s.lineTo(w, -t); s.lineTo(0, w - t); s.lineTo(-w, -t); s.lineTo(-w, 0); s.closePath(); return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); };

// 地上的箭頭。路線寫進 walk.route，小地圖共用
export function Trail({ walk, solids, target }) {
  const arrows = useRef(), edge = useRef(), st = useRef({ at: -1, id: null }).current, o = useMemo(() => new THREE.Object3D(), []);
  // 開車的路線留寬一點、不走小橋；太窄走不通時退回較窄的路線
  const guides = useRef({}), make = (k, pad, water) => (guides.current[k] ||= makeGuide(solids, pad, water));
  const route = (...a) => { if (!walk.driving) return make('walk', 0.36)(...a); const r = make('car', 0.58, pool)(...a); return r.points.length ? r : make('tight', 0.46, pool)(...a); };
  const geo = useMemo(() => [chevron(0.27, 0.2), chevron(0.36, 0.3)], []);
  const color = ZONES.find((z) => z.id === target)?.color || '#fff';
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (!target) { walk.route = null; st.id = null; return; }
    if (st.id !== target || t - st.at > 0.15) { walk.route = route(target, walk.x, walk.z); st.at = t; st.id = target; }
    const pts = walk.route.points, flow = (t * 0.9) % GAP;
    let n = 0, seg = 1, gone = 0;
    for (let k = 0; k < COUNT; k++) {
      const want = 0.9 + k * GAP + flow;
      while (seg < pts.length) { const l = Math.hypot(pts[seg][0] - pts[seg - 1][0], pts[seg][1] - pts[seg - 1][1]); if (gone + l >= want) break; gone += l; seg++; }
      if (seg >= pts.length) break;
      const [ax, az] = pts[seg - 1], [bx, bz] = pts[seg], l = Math.hypot(bx - ax, bz - az) || 1, f = (want - gone) / l, x = ax + (bx - ax) * f, z = az + (bz - az) * f;
      const fade = Math.min(1, (want - 0.9) / 0.5 + 0.2, (0.9 + COUNT * GAP - want) / 1.2);
      o.position.set(x, ground(x, z) + 0.1, z); o.rotation.set(0, Math.atan2(-(bx - ax), -(bz - az)), 0); o.scale.setScalar(Math.max(0.05, fade)); o.updateMatrix();
      arrows.current.setMatrixAt(n, o.matrix); o.position.y -= 0.012; o.updateMatrix(); edge.current.setMatrixAt(n++, o.matrix);
    }
    for (const m of [arrows.current, edge.current]) { m.count = n; m.instanceMatrix.needsUpdate = true; }
  });
  if (!target) return null;
  return (
    <>
      <instancedMesh ref={edge} args={[geo[1], null, COUNT]} frustumCulled={false} raycast={() => null}><meshBasicMaterial color="#fff" /></instancedMesh>
      <instancedMesh ref={arrows} args={[geo[0], null, COUNT]} frustumCulled={false} raycast={() => null}><meshBasicMaterial color={color} /></instancedMesh>
      <Beacon key={target} id={target} color={color} walk={walk} />
    </>
  );
}

// 目的地的門前：發光的圓圈與光柱，走近時出現「從這裡進門」
const beam = (() => { const g = new THREE.CylinderGeometry(0.62, 0.62, 9, 28, 1, true), n = g.attributes.position.count, c = new Float32Array(n * 4); for (let i = 0; i < n; i++) c.set([1, 1, 1, g.attributes.position.getY(i) < 0 ? 0.42 : 0], i * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g.translate(0, 4.5, 0); })();
const ringGeo = new THREE.RingGeometry(0.62, 0.82, 36).rotateX(-Math.PI / 2);
function Beacon({ id, color, walk }) {
  const d = useMemo(() => { const q = doorOf(id), x = q.x + q.nx * 0.95, z = q.z + q.nz * 0.95; return { x, z, y: ground(x, z), door: [q.nx * 0.95, 0.15, q.nz * 0.95] }; }, [id]), ring = useRef(), [close, setClose] = useState(false), z = ZONES.find((q) => q.id === id);
  useFrame(({ clock }) => { ring.current.scale.setScalar(1 + ((clock.elapsedTime * 0.8) % 1) * 0.7); ring.current.material.opacity = 1 - ((clock.elapsedTime * 0.8) % 1); const c = Math.hypot(walk.x - PLACES[id].at[0], walk.z - PLACES[id].at[1]) < PLACES[id].size * 1.15; if (c !== close) setClose(c); });
  return (
    <group position={[d.x, d.y + 0.07, d.z]}>
      <mesh geometry={beam} raycast={() => null}><meshBasicMaterial color={color} vertexColors transparent depthWrite={false} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={ringGeo} raycast={() => null}><meshBasicMaterial color="#fff" /></mesh>
      <mesh ref={ring} geometry={ringGeo} position={[0, 0.02, 0]} raycast={() => null}><meshBasicMaterial color={color} transparent depthWrite={false} /></mesh>
      {close && <Html center position={d.door} zIndexRange={[12, 11]}><span className="gate" style={{ '--c': color }}><i>{z.no}</i><T zh="從這裡進門" id="Masuk di sini" /></span></Html>}
    </group>
  );
}
