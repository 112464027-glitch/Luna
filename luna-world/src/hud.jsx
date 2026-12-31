import { useEffect, useRef, useState } from 'react';
import { T } from './lang.jsx';
import { Face } from './face.jsx';
import { ZONES } from './content.js';
import { MusicButton } from './music.jsx';
import { QUEST } from './story.js';

// 不常用的功能收在選單裡，畫面只留下需要的東西
export function Menu({ children }) {
  const [open, setOpen] = useState(false), box = useRef();
  useEffect(() => { if (!open) return; const f = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !box.current?.contains(e.target)) setOpen(false); }; addEventListener('pointerdown', f); addEventListener('keydown', f); return () => { removeEventListener('pointerdown', f); removeEventListener('keydown', f); }; }, [open]);
  return <div className="menu" ref={box}><button type="button" className="mtop" aria-expanded={open} onClick={() => setOpen(!open)}><i aria-hidden="true">☰</i><T zh="選單" id="Menu" /></button>{open && <div className="mlist" onClick={() => setOpen(false)}>{children}</div>}</div>;
}

const STEP = {
  1: { zh: '先試著走走看', id: 'Coba berjalan dulu' },
  2: { zh: '跟著地上的箭頭，走到光柱下的門口', id: 'Ikuti panah di tanah sampai ke pintu yang bercahaya' },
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

const Moon = ({ on }) => <svg className={`moon${on ? ' on' : ''}`} viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 2.2A10 10 0 1 0 21.8 15 8.2 8.2 0 0 1 15.5 2.2Z" /></svg>;
// 找回幾片月光
export function Moons({ done }) {
  const n = ZONES.filter((z) => done[z.id]).length;
  return <div className="moons" role="img" aria-label={`月光 ${n}/5 / Cahaya bulan ${n}/5`}>{ZONES.map((z, i) => <Moon key={z.id} on={i < n} />)}</div>;
}
// 這一區的任務
export const Quest = ({ id, done }) => <p className={`quest${done ? ' ok' : ''}`}><Moon on={done} />{done ? <T zh="已找回這裡的月光" id="Cahaya bulan di sini sudah ditemukan" /> : <T {...QUEST[id]} />}</p>;
export const Got = ({ n }) => <div className="got" role="status"><Moon on /><div><b><T zh={`找回一片月光！${n}／5`} id={`Satu keping cahaya ditemukan! ${n}/5`} /></b>{n === 5 && <T zh="月光都找齊了。準備好再出門看看。" id="Semua cahaya sudah lengkap. Keluarlah kalau sudah siap." />}</div></div>;
// 走路或開車
export function Ride({ car, touch, onRide }) {
  return <div className="ride" role="group" aria-label="走路或開車 / Jalan kaki atau naik mobil">{[[false, '走路', 'Jalan kaki'], [true, '開車', 'Naik mobil']].map(([v, zh, id]) => <button type="button" key={zh} aria-label={`${zh} / ${id}`} aria-pressed={car === v} onClick={(e) => { e.currentTarget.blur(); if (car !== v) onRide(v); }}>{v ? <Face who="car" name="C" /> : <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="13" cy="4" r="2.4" /><path d="M12.5 7.5 9 11l-1 3.5M12.5 7.5l1 6-3 3.5-2 4.5M13.5 13.5l2.5 3 .8 5M12.8 8.5l2.5 3 3 .8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>}<T zh={zh} id={id} /></button>)}{!touch && <kbd title="C">C</kbd>}</div>;
}
// 故事過場：點畫面或按 Enter 換下一句
export function Scene({ line, end, n, total, onNext, onSkip }) {
  const at = useRef(0), next = () => { if (performance.now() - at.current > 350) onNext(); }, name = { luna: 'Luna', kabut: 'Kabut' }[line.who];
  useEffect(() => { at.current = performance.now(); }, [n]);
  useEffect(() => { const f = (e) => { if (e.repeat) return; if (e.key === 'Escape') onSkip(); else if (['Enter', ' ', 'ArrowRight'].includes(e.key) && e.target.tagName !== 'BUTTON') { e.preventDefault(); next(); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); });
  return (
    <section className="scene" role="dialog" aria-label="故事 / Cerita" onClick={next}>
      <MusicButton />
      <button type="button" className="sskip" onClick={(e) => { e.stopPropagation(); onSkip(); }}><T zh="跳過故事" id="Lewati cerita" /></button>
      {line.boom && <span className="boom" key={n} aria-hidden="true"><T zh={line.boom[0]} id={line.boom[1]} /></span>}
      <div className={`speech${line.who ? '' : ' tell'}`}>{line.who && <Face key={line.who} who={line.who} name={name} />}<div className="words" aria-live="polite">{name && <b className="who">{name}</b>}<p key={n}><T zh={line.zh} id={line.id} /></p></div>
        <button type="button" className="btn main" autoFocus onClick={(e) => { e.stopPropagation(); next(); }}>{n < total - 1 ? <T zh="繼續" id="Lanjut" /> : <T {...end} />}</button></div>
    </section>
  );
}
