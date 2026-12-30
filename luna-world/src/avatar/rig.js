// 可操作的角色：骨架＋零件＋AnimationMixer。
// 換成 GLB 模型時，新類別只要提供同樣的 root、apply()、play()、update()、dispose() 即可替換。
import * as THREE from 'three';
import { mat } from '../world/kit.js';
import { parts } from './body.js';
import { CLIP_NAMES, HIP, makeClips } from './clips.js';

let clips;
const TURN = new THREE.Quaternion(), LOOK = new THREE.Euler(0, 0, 0, 'YXZ');
const BONES = [
  ['Hips', null, [0, HIP, 0]], ['Skirt', 'Hips', [0, 0, 0]], ['Spine', 'Hips', [0, 0.05, 0]], ['Neck', 'Spine', [0, 0.42, 0]], ['Head', 'Neck', [0, 0.035, 0]],
  ...['Left', 'Right'].flatMap((s) => [[`${s}Arm`, 'Spine', [0, 0.325, 0]], [`${s}ForeArm`, `${s}Arm`, [0, -0.2, 0]], [`${s}Hand`, `${s}ForeArm`, [0, -0.18, 0]], [`${s}UpLeg`, 'Hips', [0, -0.03, 0]], [`${s}Leg`, `${s}UpLeg`, [0, -0.27, 0]], [`${s}Foot`, `${s}Leg`, [0, -0.236, 0]]]),
];

export class AvatarRig {
  root = new THREE.Group();
  bones = {};
  meshes = {};
  current = 'Idle';
  talking = false;
  look = [0, 0]; // 頭部額外的左右與抬頭角度，疊加在動畫上
  neutral = new THREE.Quaternion();
  time = Math.random() * 3;
  constructor(cfg) {
    for (const [name, parent, at] of BONES) {
      const b = new THREE.Bone();
      b.name = name; b.position.set(...at); this.bones[name] = b;
      (parent ? this.bones[parent] : this.root).add(b);
    }
    for (const n of ['Eyes', 'Mouth']) { this.bones[n] = new THREE.Group(); this.bones.Head.add(this.bones[n]); }
    clips ||= makeClips();
    this.mixer = new THREE.AnimationMixer(this.root);
    this.actions = Object.fromEntries(CLIP_NAMES.map((n) => { const a = this.mixer.clipAction(clips[n]); a.enabled = true; a.setEffectiveWeight(n === 'Idle' ? 1 : 0); a.play(); return [n, a]; }));
    this.weights = Object.fromEntries(CLIP_NAMES.map((n) => [n, n === 'Idle' ? 1 : 0]));
    this.apply(cfg);
  }
  apply(cfg) {
    const { geos, sizes, mouthAt, eyesAt } = parts(cfg);
    for (const n of new Set([...Object.keys(this.meshes), ...Object.keys(geos)])) {
      if (!geos[n]) { this.bones[n].remove(this.meshes[n]); this.meshes[n].geometry.dispose(); delete this.meshes[n]; continue; }
      if (this.meshes[n]) { this.meshes[n].geometry.dispose(); this.meshes[n].geometry = geos[n]; continue; }
      const m = (this.meshes[n] = new THREE.Mesh(geos[n], mat));
      m.castShadow = m.receiveShadow = true; m.raycast = () => {};
      this.bones[n].add(m);
    }
    for (const [s, k] of [['Left', 1], ['Right', -1]]) { this.bones[`${s}Arm`].position.x = k * sizes.shoulder; this.bones[`${s}UpLeg`].position.x = k * sizes.legX; }
    this.bones.Mouth.position.set(...mouthAt); this.bones.Eyes.position.set(...eyesAt);
    this.root.scale.setScalar(cfg.appearance.height);
    this.height = cfg.appearance.height;
  }
  play(name, rate = 1) {
    if (!this.actions[name]) return;
    this.actions[name].timeScale = rate;
    if (name === this.current) return;
    const from = this.actions[this.current], to = this.actions[name];
    // 走與跑沿用同一步伐相位，其他片段從頭開始
    if (this.weights[name] < 0.02) to.time = ['Walk', 'Run'].includes(name) && ['Walk', 'Run'].includes(this.current) ? (from.time / from.getClip().duration) * to.getClip().duration : 0;
    this.current = name;
  }
  update(dt) {
    this.time += dt;
    // 權重逐格靠近目標並維持總和為 1，連續切換也不會跳動
    const k = 1 - Math.exp(-11 * dt);
    let sum = 0;
    for (const n of CLIP_NAMES) { this.weights[n] += ((n === this.current ? 1 : 0) - this.weights[n]) * k; if (this.weights[n] < 0.001 && n !== this.current) this.weights[n] = 0; sum += this.weights[n]; }
    for (const n of CLIP_NAMES) this.actions[n].setEffectiveWeight(this.weights[n] / sum);
    // 先還原上一格疊加的角度，動畫才不會越轉越多
    const head = this.bones.Head.quaternion;
    head.copy(this.neutral); this.mixer.update(dt); this.neutral.copy(head);
    head.premultiply(TURN.setFromEuler(LOOK.set(-this.look[1], this.look[0], 0)));
    const t = this.time % 3.7;
    this.bones.Eyes.scale.y = t < 0.14 ? 0.1 : 1;
    this.bones.Mouth.scale.y = this.talking || this.current === 'Talk' ? 0.75 + 0.45 * Math.abs(Math.sin(this.time * 9)) : 1;
  }
  dispose() { this.mixer.stopAllAction(); this.mixer.uncacheRoot(this.root); for (const m of Object.values(this.meshes)) m.geometry.dispose(); }
}
