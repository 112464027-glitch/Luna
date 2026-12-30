import { useEffect } from 'react';

// 拖曳旋轉、滾輪與雙指縮放。滑鼠與觸控共用；只改 orbit 物件，不觸發 React 重繪。
export function usePointerOrbit(el, orbit) {
  useEffect(() => {
    const pts = new Map(); let gap = 0, last = 0;
    const clamp = (v, [a, b]) => Math.min(b, Math.max(a, v));
    const spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    const down = (e) => { if (e.button > 0 && e.pointerType === 'mouse' && e.button !== 2) return; pts.set(e.pointerId, [e.clientX, e.clientY]); orbit.held = true; orbit.to = null; orbit.spin = 0; last = e.timeStamp; if (pts.size === 2) gap = spread(); };
    const move = (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1];
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const g = spread(); if (gap > 0 && g > 0) orbit.zoom = clamp((orbit.zoom * gap) / g, orbit.zoomRange); gap = g; return; }
      if (pts.size > 2) return;
      orbit.yaw += dx * 0.0085 * orbit.sign; orbit.pitch = clamp(orbit.pitch + dy * 0.005, orbit.pitchRange); orbit.used = performance.now();
      const dt = Math.max(8, e.timeStamp - last) / 1000; last = e.timeStamp;
      orbit.spin = Math.max(-6, Math.min(6, (dx * 0.0085 * orbit.sign) / dt));
    };
    const up = (e) => { if (!pts.delete(e.pointerId)) return; if (e.timeStamp - last > 80) orbit.spin = 0; orbit.held = pts.size > 0; };
    const wheel = (e) => { e.preventDefault(); orbit.zoom = clamp(orbit.zoom * Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.0022), orbit.zoomRange); };
    const menu = (e) => e.preventDefault();
    el.addEventListener('pointerdown', down); el.addEventListener('wheel', wheel, { passive: false }); el.addEventListener('contextmenu', menu);
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('wheel', wheel); el.removeEventListener('contextmenu', menu); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
  }, [el, orbit]);
}

const KEYS = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable;
// 鍵盤方向與奔跑鍵。輸入文字、面板開啟或切到別的視窗時一律放開。
export function useKeys(input, active, onInteract) {
  useEffect(() => {
    const held = new Set();
    const sync = () => { let x = 0, y = 0; for (const c of held) if (KEYS[c]) { x += KEYS[c][0]; y += KEYS[c][1]; } input.key = [Math.sign(x), Math.sign(y)]; input.run = held.has('ShiftLeft') || held.has('ShiftRight'); };
    const down = (e) => {
      if (!active || typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'KeyE' && !e.repeat) { e.preventDefault(); onInteract(); return; }
      if (!KEYS[e.code] && !e.code.startsWith('Shift')) return;
      if (e.code.startsWith('Arrow')) e.preventDefault();
      held.add(e.code); sync();
    };
    const up = (e) => { held.delete(e.code); sync(); };
    const clear = () => { held.clear(); sync(); };
    clear();
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', clear);
    return () => { clear(); removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', clear); };
  }, [input, active, onInteract]);
}
