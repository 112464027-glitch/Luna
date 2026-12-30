import { useEffect, useRef } from 'react';
import { T } from '../lang.jsx';
import { ZONES } from '../content.js';
import { PATHS, PLACES, POND } from './layout.js';
import { edge } from './physics.js';

const shape = Array.from({ length: 72 }, (_, i) => edge((i / 72) * Math.PI * 2, 1).map((v) => v.toFixed(1)).join()).join(' ');
const deg = 180 / Math.PI;

// 俯視小地圖：上方永遠是畫面的前方，箭頭是自己。點一下打開全島地圖
export function MiniMap({ walk, target, done, onOpen }) {
  const turn = useRef(), me = useRef(), line = useRef(), nums = useRef([]);
  useEffect(() => {
    let id;
    const draw = () => {
      id = requestAnimationFrame(draw);
      if (walk.x === undefined || !turn.current) return;
      const yaw = walk.orbit.yaw * deg;
      turn.current.setAttribute('transform', `rotate(${yaw} 0 -1)`);
      nums.current.forEach((g, i) => { const [x, z] = PLACES[ZONES[i].id].at; g?.setAttribute('transform', `translate(${x} ${z}) rotate(${-yaw})`); });
      me.current.setAttribute('transform', `translate(${walk.x} ${walk.z}) rotate(${180 - walk.yaw * deg})`);
      line.current.setAttribute('points', walk.route?.points.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ') || '');
    };
    draw();
    return () => cancelAnimationFrame(id);
  }, [walk]);
  const goal = ZONES.find((z) => z.id === target);
  return (
    <button type="button" className="mini" onClick={onOpen} aria-label="打開全島地圖 / Buka peta">
      <svg viewBox="-23 -24 46 46" aria-hidden="true"><g ref={turn}>
        <polygon points={shape} fill="#8ed650" stroke="#ffe9a8" strokeWidth="2" />
        <ellipse cx={POND[0]} cy={POND[1]} rx={POND[2]} ry={POND[3]} fill="#5fcfec" />
        {PATHS.map((p, i) => <polyline key={i} points={p.map((q) => q.join()).join(' ')} fill="none" stroke="#fdeec4" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />)}
        <polyline ref={line} fill="none" stroke={goal?.color || 'none'} strokeWidth="1.3" strokeDasharray="1.8 1.5" />
        {ZONES.map((z, i) => <g key={z.id} ref={(g) => { nums.current[i] = g; }}><circle r={z.id === target ? 4.6 : 3.7} fill={z.color} stroke="#fff" strokeWidth={z.id === target ? 1.4 : 0.8} /><text y="1.9" textAnchor="middle" fontSize="5.4" fontWeight="800" fill="#fff">{done[z.id] ? '✓' : z.no}</text></g>)}
        <g ref={me}><circle r="6" fill="#fff" opacity="0.55" /><path d="M0 -5.6 L4.2 4.2 L0 2.1 L-4.2 4.2 Z" fill="#3b2a55" stroke="#fff" strokeWidth="1.3" strokeLinejoin="round" /></g>
      </g></svg>
    </button>
  );
}

// 帶路列：目的地、距離、換一區、關閉
export function GuideBar({ walk, target, all, onNext, onOff, onOn }) {
  const far = useRef(), dir = useRef(), z = ZONES.find((q) => q.id === target);
  useEffect(() => { const t = setInterval(() => { if (far.current && walk.route) far.current.textContent = `${Math.max(1, Math.round(walk.route.length))} m`; }, 250); return () => clearInterval(t); }, [walk]);
  // 箭頭永遠指向接下來要走的方向（以目前畫面為準）
  useEffect(() => { let id; const f = () => { id = requestAnimationFrame(f); const p = walk.route?.points; if (!dir.current || !p?.length) return; const g = p.find((q) => Math.hypot(q[0] - walk.x, q[1] - walk.z) > 1.8) || p[p.length - 1], x = g[0] - walk.x, y = g[1] - walk.z, s = Math.sin(walk.orbit.yaw), c = Math.cos(walk.orbit.yaw); dir.current.style.transform = `rotate(${Math.atan2(x * c - y * s, -x * s - y * c)}rad)`; }; f(); return () => cancelAnimationFrame(id); }, [walk]);
  if (!z) return <div className="guide off"><button type="button" onClick={onOn}><T zh="開啟帶路" id="Tunjukkan arah" /></button></div>;
  return (
    <div className="guide" style={{ '--c': z.color }}>
      <svg ref={dir} className="dir" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 20.5 20 12 15.6 3.5 20Z" /></svg><i>{z.no}</i><span className="to"><T zh={`${all ? '再逛逛' : '下一站'}：${z.zh}`} id={`${all ? 'Jelajahi lagi' : 'Berikutnya'}: ${z.sz === z.zh ? z.idn : z.si}`} /></span><b ref={far} />
      <button type="button" onClick={onNext}><T zh="換一區" id="Ganti" /></button><button type="button" className="x" onClick={onOff} aria-label="關閉帶路 / Tutup petunjuk arah">✕</button>
    </div>
  );
}
