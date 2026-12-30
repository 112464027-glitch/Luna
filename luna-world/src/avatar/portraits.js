// 聊天與對話用的頭像：用 3D 模型即時拍一張，存成圖片重複使用。
import * as THREE from 'three';
import { AvatarRig } from './rig.js';
import { lunaParts } from '../world/models.js';
import { mat } from '../world/kit.js';
import { WHEELS, WHEEL_R, carBody, carWheel, kabut } from '../world/car.js';

const cache = new Map();
function shoot(fill, y, size, yaw) {
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  try {
    gl.setSize(176, 176, false);
    const scene = new THREE.Scene(), sun = new THREE.DirectionalLight('#fff3dc', 2.4), g = new THREE.Group(), cam = new THREE.PerspectiveCamera(20, 1, 0.1, 50), d = size / 2 / Math.tan(THREE.MathUtils.degToRad(10));
    sun.position.set(-3, 6, 5); scene.add(new THREE.HemisphereLight('#ffffff', '#cdb9c4', 1.9), sun, g);
    const free = fill(g); g.rotation.y = yaw;
    cam.position.set(0, y + d * 0.05, d); cam.lookAt(0, y, 0); gl.render(scene, cam);
    const src = gl.domElement.toDataURL(); free();
    return src;
  } finally { gl.dispose(); gl.forceContextLoss(); }
}
const put = (g, geo, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); };
const SCENE = {
  car: [(g) => { const b = carBody(), w = carWheel(); put(g, b); WHEELS.forEach(([x, z]) => put(g, w, x, WHEEL_R, z)); g.rotation.x = 0.2; return () => { b.dispose(); w.dispose(); }; }, 0.36, 2.1, 0.75],
  kabut: [(g) => { const k = kabut(); put(g, k.body); put(g, k.brows, 0, 0.92, 1.2); put(g, k.eyes, 0, 0.42, 1.3); put(g, k.mouth, 0, -0.38, 1.27); return () => Object.values(k).forEach((q) => q.dispose()); }, 0.3, 4.6, 0.1],
};
export function portrait(who) {
  const key = typeof who === 'string' ? who : JSON.stringify([who.appearance, who.clothing, who.personality]);
  if (!cache.has(key)) cache.set(key, SCENE[who] ? shoot(...SCENE[who]) : who === 'luna'
    ? shoot((g) => { const p = lunaParts(); const add = (geo, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); }; add(p.head); add(p.eye, -0.24, 0.06, 0.76); add(p.eye, 0.24, 0.06, 0.76); return () => Object.values(p).forEach((q) => q.dispose?.()); }, 0.04, 2.35, 0.18)
    : shoot((g) => { const rig = new AvatarRig(who); rig.time = 1; rig.update(0.01); rig.root.scale.setScalar(1); g.add(rig.root); return () => rig.dispose(); }, 1.27, 1.12, 0.22));
  return cache.get(key);
}
