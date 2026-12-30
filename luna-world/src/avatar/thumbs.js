// 選項縮圖：用同一套 3D 零件即時算出來，不需要另外準備圖片。共用一個離屏 renderer。
import * as THREE from 'three';
import { AvatarRig } from './rig.js';

const VIEW = { head: [1.34, 1.2, 0.5], face: [1.33, 0.86, 0.12], torso: [0.93, 0.95, 0.35], legs: [0.45, 1.05, 0.35], feet: [0.14, 0.62, 0.7], full: [0.86, 2.1, 0.35], back: [0.95, 1.15, 2.45] };
let ctx;
function setup(cfg) {
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  gl.setSize(112, 112);
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight('#fff3dc', 2.4);
  sun.position.set(-3, 6, 5);
  scene.add(new THREE.HemisphereLight('#ffffff', '#cdb9c4', 1.9), sun);
  const rig = new AvatarRig(cfg);
  rig.time = 1; rig.update(0.01); scene.add(rig.root);
  return { gl, scene, rig, cam: new THREE.PerspectiveCamera(20, 1, 0.1, 50) };
}
export function thumb(cfg, view) {
  ctx ||= setup(cfg);
  const [y, size, yaw] = VIEW[view], d = size / 2 / Math.tan(THREE.MathUtils.degToRad(10));
  ctx.rig.apply(cfg); ctx.rig.root.scale.setScalar(1); ctx.rig.root.rotation.y = yaw;
  ctx.cam.position.set(0, y + d * 0.08, d); ctx.cam.lookAt(0, y, 0);
  ctx.gl.render(ctx.scene, ctx.cam);
  return ctx.gl.domElement.toDataURL();
}
export function freeThumbs() { if (ctx) { ctx.rig.dispose(); ctx.gl.dispose(); ctx.gl.forceContextLoss(); ctx = null; } }
