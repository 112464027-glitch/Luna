// 動畫片段：THREE.AnimationClip，由 AnimationMixer 播放。骨架名稱沿用 Mixamo（去掉 mixamorig 前綴），
// 日後換成 GLB 模型時，只要骨架同名就能使用同一組狀態切換。
import * as THREE from 'three';

const TAU = Math.PI * 2, { sin, cos, max, abs } = Math;
export const HIP = 0.62; // 髖部高度（模型單位）
export const SEAT = 0.5625; // 坐姿時椅面高度
const lr = (name, x = 0, y = 0, z = 0) => ({ [`Left${name}`]: [x, y, z], [`Right${name}`]: [x, -y, -z] });
const REST = { Hips: [0, 0, 0], Spine: [0, 0, 0], Neck: [0, 0, 0], Head: [0, 0, 0], ...lr('Arm', 0, 0, 0.16), ...lr('ForeArm', -0.18), ...lr('Hand'), ...lr('UpLeg'), ...lr('Leg'), ...lr('Foot'), Skirt: [0, 0, 0] };

const stride = (p, leg, knee, arm, elbow, lean) => ({
  LeftUpLeg: [-leg * sin(p) - knee * 0.12, 0, 0], RightUpLeg: [leg * sin(p) - knee * 0.12, 0, 0],
  LeftLeg: [0.08 + knee * max(0, cos(p)), 0, 0], RightLeg: [0.08 + knee * max(0, -cos(p)), 0, 0],
  LeftFoot: [0.25 * leg * sin(p), 0, 0], RightFoot: [-0.25 * leg * sin(p), 0, 0],
  LeftArm: [arm * sin(p), 0, 0.2], RightArm: [-arm * sin(p), 0, -0.2],
  LeftForeArm: [-elbow, 0, 0], RightForeArm: [-elbow, 0, 0],
  Spine: [lean, 0.1 * sin(p), 0], Hips: [0, -0.08 * sin(p), 0.03 * cos(p)], Head: [-lean * 0.7, -0.03 * sin(p), 0], Skirt: [0.05 * sin(2 * p), 0, 0.05 * cos(p)],
});
const breathe = (p) => ({ Spine: [0.015 * sin(p), 0, 0], Head: [0.02 * sin(p + 0.6), 0.06 * sin(p * 1), 0.02 * cos(p)], LeftArm: [0, 0, 0.16 + 0.025 * sin(p)], RightArm: [0, 0, -0.16 - 0.025 * sin(p)] });

// 每個片段：長度（秒）與 pose(相位) → 各骨頭角度；y 是髖部高度差
const DEF = {
  Idle: [3.2, (p) => ({ ...breathe(p), y: -0.004 + 0.004 * sin(p) })],
  Walk: [0.58, (p) => ({ ...stride(p, 0.66, 0.75, 0.55, 0.3, 0.05), y: 0.018 * cos(2 * p) - 0.012 })],
  Run: [0.44, (p) => ({ ...stride(p, 0.98, 1.35, 0.95, 1.35, 0.2), y: 0.05 * abs(cos(p)) - 0.03 })],
  Wave: [1.6, (p) => ({ ...breathe(p), RightArm: [0.1, 0, -1.95], RightForeArm: [0, 0, -0.75 + 0.42 * sin(p * 3)], Head: [0, 0, 0.09 + 0.03 * sin(p)], Spine: [0, 0, 0.04], y: 0.008 * sin(p * 3) })],
  Sit: [3.6, (p) => ({
    ...breathe(p), LeftUpLeg: [-1.5, 0.06, 0], RightUpLeg: [-1.5, -0.06, 0], LeftLeg: [1.42 + 0.09 * sin(p), 0, 0], RightLeg: [1.42 - 0.09 * sin(p), 0, 0],
    LeftArm: [-0.52, 0, 0.12], RightArm: [-0.52, 0, -0.12], LeftForeArm: [-0.5, 0, 0], RightForeArm: [-0.5, 0, 0], y: SEAT + 0.1 - HIP, s: [1, 0.3, 1.2], sz: 0.05,
  })],
  Talk: [2.8, (p) => ({ ...breathe(p), RightArm: [-0.55 + 0.16 * sin(p * 2), 0, -0.24], RightForeArm: [-1.15 + 0.28 * sin(p * 3), 0, 0.15], LeftArm: [-0.3 + 0.1 * sin(p), 0, 0.2], LeftForeArm: [-0.85 + 0.22 * sin(p * 2 + 1), 0, 0], Head: [0.05 * sin(p * 2), 0.09 * sin(p), 0.03 * sin(p)], y: 0 })],
  Think: [3.6, (p) => ({ ...breathe(p), RightArm: [-0.95, 0, 0.32], RightForeArm: [-2.05, 0, 0.32], LeftArm: [-0.5, 0, -0.12], LeftForeArm: [-1.25, -0.5, -0.5], Head: [-0.1 + 0.03 * sin(p), -0.2, 0.1 + 0.03 * cos(p)], Spine: [0.02, -0.05, 0], y: 0 })],
  Celebrate: [1.1, (p) => ({
    LeftArm: [0, 0, 2.05 + 0.18 * sin(p * 2)], RightArm: [0, 0, -2.05 - 0.18 * sin(p * 2)], LeftForeArm: [0, 0, 0.6], RightForeArm: [0, 0, -0.6], Head: [-0.12, 0, 0.07 * sin(p)],
    ...lr('UpLeg', -0.45 * max(0, -sin(p - 0.5))), ...lr('Leg', 0.8 * max(0, -sin(p - 0.5))), y: 0.13 * max(0, sin(p)) - 0.05 * max(0, -sin(p - 0.5)), Skirt: [0, 0, 0.05 * sin(p)],
  })],
};
export const CLIP_NAMES = Object.keys(DEF);
export const ONE_SHOT = { Wave: 1.7, Celebrate: 2.2 };

export function makeClips() {
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  return Object.fromEntries(Object.entries(DEF).map(([name, [dur, pose]]) => {
    const N = 32, times = Array.from({ length: N + 1 }, (_, i) => (i / N) * dur), frames = times.map((_, i) => pose((i / N) * TAU));
    const tracks = Object.keys(REST).map((b) => new THREE.QuaternionKeyframeTrack(`${b}.quaternion`, times, frames.flatMap((f) => q.setFromEuler(e.set(...(f[b] || REST[b]))).toArray())));
    tracks.push(new THREE.VectorKeyframeTrack('Hips.position', times, frames.flatMap((f) => [0, HIP + f.y, 0])));
    // 坐下時裙襬縮短並往前，避免大腿穿出
    tracks.push(new THREE.VectorKeyframeTrack('Skirt.scale', times, frames.flatMap((f) => f.s || [1, 1, 1])));
    tracks.push(new THREE.VectorKeyframeTrack('Skirt.position', times, frames.flatMap((f) => [0, 0, f.sz || 0])));
    return [name, new THREE.AnimationClip(name, dur, tracks)];
  }));
}
