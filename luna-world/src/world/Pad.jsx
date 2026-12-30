import { useRef, useState } from 'react';
import { T } from '../lang.jsx';

// 虛擬搖桿：推到底是跑步。只在觸控裝置顯示。
export function Stick({ input }) {
  const id = useRef(null), base = useRef(), [k, setK] = useState([0, 0]);
  const set = (x, y) => { input.joy = [x, -y]; setK([x, y]); };
  const move = (e) => { if (e.pointerId !== id.current) return; const r = base.current.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / (R * 0.72), y = (e.clientY - r.top - R) / (R * 0.72); const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } set(x, y); };
  const end = (e) => { if (e.pointerId === id.current) { id.current = null; set(0, 0); } };
  return <div className="stick" ref={base} aria-hidden="true" onPointerDown={(e) => { id.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}><i style={{ transform: `translate(${k[0] * 38}px,${k[1] * 38}px)` }} /></div>;
}
export const Emotes = ({ walk }) => <div className="emotes">{[['Wave', '揮手', 'Melambai'], ['Celebrate', '慶祝', 'Merayakan']].map(([c, zh, id]) => <button key={c} type="button" onClick={() => walk.emote?.(c)}><T zh={zh} id={id} /></button>)}<button type="button" onClick={() => walk.reset?.()}><T zh="視角重設" id="Atur kamera" /></button></div>;
