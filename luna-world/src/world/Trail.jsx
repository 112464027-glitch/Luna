import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SPOTS, ground } from './layout.js';
import { TARGETS, makeGuide } from './guide.js';
import { ZONES } from '../content.js';

const COUNT = 9, GAP = 0.95;
const chevron = (w, t) => { const s = new THREE.Shape(); s.moveTo(0, w); s.lineTo(w, 0); s.lineTo(w, -t); s.lineTo(0, w - t); s.lineTo(-w, -t); s.lineTo(-w, 0); s.closePath(); return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); };

// 地上的箭頭與目的地上方的標記。路線寫進 walk.route，小地圖共用
export function Trail({ walk, solids, target }) {
  const arrows = useRef(), edge = useRef(), mark = useRef(), st = useRef({ at: -1, id: null }).current, o = useMemo(() => new THREE.Object3D(), []);
  const route = useMemo(() => makeGuide(solids), [solids]), geo = useMemo(() => [chevron(0.27, 0.2), chevron(0.36, 0.3)], []);
  const color = ZONES.find((z) => z.id === target)?.color || '#fff', spot = SPOTS.find((s) => s.id === TARGETS[target]);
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
    mark.current.position.y = ground(spot.x, spot.z) + 3.1 + Math.sin(t * 3) * 0.16; mark.current.rotation.y = t * 1.4;
  });
  if (!target) return null;
  return (
    <>
      <instancedMesh ref={edge} args={[geo[1], null, COUNT]} frustumCulled={false} raycast={() => null}><meshBasicMaterial color="#fff" /></instancedMesh>
      <instancedMesh ref={arrows} args={[geo[0], null, COUNT]} frustumCulled={false} raycast={() => null}><meshBasicMaterial color={color} /></instancedMesh>
      <group ref={mark} position={[spot.x, 3, spot.z]}><mesh rotation={[Math.PI, 0, 0]} raycast={() => null}><coneGeometry args={[0.36, 0.7, 4]} /><meshBasicMaterial color={color} /></mesh><mesh rotation={[Math.PI, 0, 0]} scale={1.16} position={[0, 0.02, 0]} raycast={() => null}><coneGeometry args={[0.36, 0.7, 4]} /><meshBasicMaterial color="#fff" side={THREE.BackSide} /></mesh></group>
    </>
  );
}
