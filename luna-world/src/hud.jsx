import { useEffect, useRef, useState } from 'react';
import { T } from './lang.jsx';
import { Face } from './face.jsx';

// 不常用的功能收在選單裡，畫面只留下需要的東西
export function Menu({ children }) {
  const [open, setOpen] = useState(false), box = useRef();
  useEffect(() => { if (!open) return; const f = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !box.current?.contains(e.target)) setOpen(false); }; addEventListener('pointerdown', f); addEventListener('keydown', f); return () => { removeEventListener('pointerdown', f); removeEventListener('keydown', f); }; }, [open]);
  return <div className="menu" ref={box}><button type="button" className="mtop" aria-expanded={open} onClick={() => setOpen(!open)}><i aria-hidden="true">☰</i><T zh="選單" id="Menu" /></button>{open && <div className="mlist" onClick={() => setOpen(false)}>{children}</div>}</div>;
}

const STEP = {
  1: { zh: '先試著走走看', id: 'Coba berjalan dulu' },
  2: { zh: '跟著地上的箭頭，走到發光的標記', id: 'Ikuti panah di tanah sampai ke tanda penunjuk' },
  3: { zh: '到了！從這裡進門', id: 'Sampai! Masuk dari sini' },
};
// 三步教學：做到了才會換下一步
export function Tutorial({ step, touch, onSkip }) {
  const how = step === 1 ? (touch ? { zh: '推動左下角的搖桿，推到底會跑步。', id: 'Geser tuas di kiri bawah. Dorong penuh untuk lari.' } : { zh: '按鍵盤的 W A S D 或方向鍵，按住 Shift 會跑步。', id: 'Tekan W A S D atau tombol panah. Tahan Shift untuk lari.' })
    : step === 2 ? { zh: '圓形小地圖上的深色箭頭是你。', id: 'Panah gelap di peta bundar adalah kamu.' }
      : touch ? { zh: '按下粉紅色的按鈕。', id: 'Tekan tombol merah muda.' } : { zh: '按 E 鍵，或點粉紅色的按鈕。', id: 'Tekan E atau klik tombol merah muda.' };
  return (
    <section className="tut" aria-live="polite">
      <Face who="luna" />
      <div className="say1"><ol aria-label={`${step}/3`}>{[1, 2, 3].map((n) => <li key={n} className={n < step ? 'past' : n === step ? 'now' : ''}>{n < step ? '✓' : n}</li>)}</ol><b><T {...STEP[step]} /></b><T {...how} />{step === 1 && !touch && <span className="keys" aria-hidden="true"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span>}</div>
      <button type="button" className="skip" onClick={onSkip}><T zh="跳過" id="Lewati" /></button>
    </section>
  );
}

// 進出門的過場。phase：dive 鏡頭推進、shut 門關著、open 門打開
export function Door({ door }) {
  if (!door || door.phase === 'dive') return door ? <div className="shield" /> : null;
  const leaf = <><u /><u /><b /></>;
  return <div className={`door ${door.phase}`} style={{ '--c': door.color }} aria-hidden="true"><div className="leaf l">{leaf}</div><div className="leaf r">{leaf}</div><span className="plaque"><T zh={door.zh} id={door.id} /></span></div>;
}
