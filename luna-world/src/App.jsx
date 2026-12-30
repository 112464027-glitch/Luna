import { Component, Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Lang, T } from './lang.jsx';
import { ZONES } from './content.js';
import { PANELS } from './panels.jsx';
import { DEMO } from './api.js';
const World = lazy(() => import('./world/World.jsx'));

// 受試者連結：?v=1 或 ?v=2，畫面不顯示組別。沒有 v 時是研究者測試模式。
const param = new URLSearchParams(location.search).get('v');
const LOCKED = ['1', '2'].includes(param) ? param : null;
const MODES = [['both', '中＋ID'], ['zh', '中文'], ['id', 'Indonesia']];

class Guard extends Component {
  state = {};
  static getDerivedStateFromError() { return { bad: true }; }
  componentDidCatch(e) { console.error(e); this.props.onFail(); }
  render() { return this.state.bad ? <p className="nogl"><T zh="這台裝置無法顯示 3D 畫面，仍可用下方按鈕進入各區。" id="Perangkat ini tidak bisa menampilkan 3D. Kamu tetap bisa masuk lewat tombol di bawah." /></p> : this.props.children; }
}

export default function App() {
  const [version, setVersion] = useState(LOCKED || (DEMO ? '2' : null)), [mode, setMode] = useState('both'), [intro, setIntro] = useState(true), [ready, setReady] = useState(false);
  const [zone, setZone] = useState(null), [topic, setTopic] = useState(null), [done, setDone] = useState({}), [rec, setRec] = useState({}), [qs, setQs] = useState([]), [chat, setChat] = useState([]);
  const log = useRef([]), body = useRef();
  const track = (type, data = {}) => log.current.push({ at: new Date().toISOString(), type, ...data });
  const go = (id) => { track(id ? 'enter' : 'map', id ? { zone: id } : {}); setZone(id); };
  const finish = (id) => { if (!done[id]) { track('done', { zone: id }); setDone((d) => ({ ...d, [id]: true })); } };
  useEffect(() => { if (body.current) body.current.scrollTop = 0; }, [zone]);
  useEffect(() => { const f = (e) => { if (e.key === 'Escape' && zone) go(null); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [zone]);
  const save = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ version, events: log.current }, null, 2)], { type: 'application/json' }));
    a.download = 'luna-world-log.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const z = ZONES.find((q) => q.id === zone), Panel = zone && PANELS[zone], count = Object.keys(done).length;

  return (
    <Lang.Provider value={mode}>
      <div className={`app${zone ? ' in-zone' : ''}${intro ? ' in-intro' : ''}`}>
        <div className="world"><Guard onFail={() => setReady(true)}><Suspense fallback={null}><World zone={zone} topic={topic} done={done} intro={intro} onReady={() => setReady(true)} onEnter={go} onTopic={(t) => { setTopic(t); if (zone !== 'village') go('village'); }} /></Suspense></Guard></div>
        {!ready && <p className="loading"><T zh="正在搭建 Luna World…" id="Menyiapkan Luna World…" /></p>}

        <header>
          <span className="logo">Luna World</span>
          <div className="seg" role="group" aria-label="語言 / Bahasa">{MODES.map(([m, label]) => <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{label}</button>)}</div>
        </header>

        {intro ? (
          <main className="intro">
            <h1>Luna World</h1>
            <p><T zh="和 Luna 一起認識女性健康、整理看診資訊。" id="Kenali kesehatan perempuan dan siapkan informasi untuk periksa bersama Luna." /></p>
            {!LOCKED && <fieldset><legend>測試模式：選擇 Luna 的版本（受試者不會看到）</legend>{[['1', '版本 1：A 組，自主支持'], ['2', '版本 2：B 組，情感支持']].map(([v, label]) => <label key={v}><input type="radio" name="v" checked={version === v} onChange={() => setVersion(v)} />{label}</label>)}</fieldset>}
            <button className="btn main big" disabled={!version} onClick={() => { track('start', { mode }); setIntro(false); go('plaza'); }}><T zh="進入樂園" id="Masuk" /></button>
          </main>
        ) : (
          <nav aria-label="區域 / Area">
            {ZONES.map((q) => <button key={q.id} style={{ '--c': q.color }} aria-current={zone === q.id} onClick={() => go(zone === q.id ? null : q.id)}><i>{done[q.id] ? '✓' : q.no}</i><span className="long"><T zh={q.zh} id={q.idn} /></span><span className="short"><T zh={q.sz} id={q.si} /></span></button>)}
          </nav>
        )}

        {Panel && (
          <aside className={`panel p-${zone}`} style={{ '--c': z.color }} aria-label={z.en}>
            <div className="head"><div><h2>{z.en}</h2><T zh={z.zh} id={z.idn} /></div><button className="close" onClick={() => go(null)}><T zh="回地圖" id="Peta" /></button></div>
            <div className="body" ref={body}><Panel key={zone} {...{ version, topic, setTopic, rec, setRec, qs, setQs, chat, setChat, finish, go, track }} /></div>
          </aside>
        )}
        {!intro && !zone && <p className="progress"><T zh={`已完成 ${count}／5 區`} id={`${count} dari 5 area selesai`} />{!LOCKED && !DEMO && <button className="link" onClick={save}>下載操作紀錄</button>}</p>}
      </div>
    </Lang.Provider>
  );
}
