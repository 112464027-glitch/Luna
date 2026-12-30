// 低面數模型工具：每個模型合併成單一頂點上色的幾何，減少繪製次數。
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const C = {
  grass: '#8fd14f', grassDark: '#6fbb45', sand: '#ffe3a8', path: '#fbe6c2', pathEdge: '#e9c690', water: '#4ec9ea',
  wood: '#b9754a', woodDark: '#8d5436', white: '#fffaf2', cream: '#fff0d6', stone: '#d9d3e4',
  pink: '#ff7fae', rose: '#e8477f', coral: '#ff7a5c', orange: '#ffa53d', yellow: '#ffd23f', green: '#58bf6a',
  teal: '#2fbfb0', blue: '#4a9df0', navy: '#3b3566', purple: '#a583ea', lilac: '#d3c0ff', glass: '#bff0ff',
};
export const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0 });

export const box = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
export const cyl = (rt, rb, h, n = 16) => new THREE.CylinderGeometry(rt, rb, h, n);
export const cone = (r, h, n = 16) => new THREE.ConeGeometry(r, h, n);
export const ball = (r, w = 18, h = 12) => new THREE.SphereGeometry(r, w, h);
export const dome = (r) => new THREE.SphereGeometry(r, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);
export const torus = (r, t, arc = Math.PI * 2, n = 32) => new THREE.TorusGeometry(r, t, 8, n, arc);
// 三角柱屋頂
export const roof = (w, h, d, over = 0.25) => {
  const s = new THREE.Shape([new THREE.Vector2(-w / 2 - over, 0), new THREE.Vector2(w / 2 + over, 0), new THREE.Vector2(0, h)]);
  return new THREE.ExtrudeGeometry(s, { depth: d + over * 2, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1 }).translate(0, 0, -d / 2 - over);
};
export const extrude = (shape, depth, bevel = 0.05) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, -depth / 2);
export const heart = (s = 1) => {
  const h = new THREE.Shape();
  h.moveTo(0, -0.5 * s);
  h.bezierCurveTo(-0.95 * s, 0.1 * s, -0.5 * s, 0.75 * s, 0, 0.3 * s);
  h.bezierCurveTo(0.5 * s, 0.75 * s, 0.95 * s, 0.1 * s, 0, -0.5 * s);
  return h;
};
export const crescent = (r = 1) => {
  const m = new THREE.Shape();
  m.absarc(0, 0, r, Math.PI * 0.32, Math.PI * 1.68, false);
  m.absarc(r * 0.42, 0, r * 0.86, Math.PI * 1.6, Math.PI * 0.4, true);
  return m;
};

const col = new THREE.Color(), c2 = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
export class Kit {
  parts = [];
  add(geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scale = 1) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const s = Array.isArray(scale) ? scale : [scale, scale, scale];
    g.applyMatrix4(M.compose(new THREE.Vector3(...pos), Q.setFromEuler(E.set(...rot)), new THREE.Vector3(...s)));
    const n = g.attributes.normal, arr = new Float32Array(n.count * 3);
    col.set(color);
    for (let i = 0; i < n.count; i++) {
      // 朝上的面提亮、朝下的面加深，當成便宜的環境光遮蔽
      const y = n.getY(i);
      c2.copy(col).multiplyScalar(y > 0 ? 1 + y * 0.08 : 1 + y * 0.28);
      arr.set([c2.r, c2.g, c2.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    this.parts.push(g);
    return this;
  }
  build() { return mergeGeometries(this.parts); }
}
export function rng(seed) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}
