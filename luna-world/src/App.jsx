import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Lang, T } from './lang.jsx';
import { NPC, TOPICS, ZONES, promptOf } from './content.js';
import { PANELS } from './panels.jsx';
import gen from './generated.json';
import { DEMO, api } from './api.js';
import { Guard } from './guard.jsx';
import { normId, validId } from './avatar/options.js';
import { loadAvatar, saveAvatar } from './avatar/store.js';
import { useKeys } from './world/controls.js';
import { Stick } from './world/Pad.jsx';
import { GuideBar, MiniMap } from './world/MiniMap.jsx';
import { Door, Menu, Tutorial } from './hud.jsx';
const World = lazy(() => import('./world/World.jsx'));
const Creator = lazy(() => import('./avatar/Creator.jsx'));

// 受試者連結：?p=研究編號。組別由資料庫依編號決定，網頁不會收到。測試模式：?test=1，不需要編號，對話不存檔；公開版沒有測試模式。
const query = new URLSearchParams(location.search);
const TEST = DEMO || (!__PUBLIC__ && query.get('test') === '1' && !query.get('p'));
const SESSION = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
const MODES = [['both', '中＋ID'], ['zh', '中文'], ['id', 'Indonesia']];
const TOUCH = matchMedia('(pointer: coarse)').matches || query.get('touch') === '1';
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const learned = { get() { try { return localStorage.getItem('luna-world-tutorial') === '1'; } catch { return false; } }, set() { try { localStorage.setItem('luna-world-tutorial', '1'); } catch { /* 無痕模式 */ } } };
const SAVED = {
  cloud: { zh: '角色已儲存。下次輸入同一個研究編號就能恢復。', id: 'Karakter tersimpan. Masukkan kode penelitian yang sama untuk memulihkannya.' },
  device: { zh: '角色只存在這台裝置，還沒有存到資料庫。', id: 'Karakter hanya tersimpan di perangkat ini, belum masuk ke basis data.' },
  tab: { zh: '沒有輸入研究編號，關閉分頁後角色不會保留。', id: 'Tanpa kode penelitian, karakter hilang setelah tab ditutup.' },
  none: { zh: '這個瀏覽器無法儲存角色。', id: 'Peramban ini tidak bisa menyimpan karakter.' },
};

export default function App() {
  const [version, setVersion] = useState(DEMO ? '2' : null), [mode, setMode] = useState('both'), [stage, setStage] = useState('intro'), [ready, setReady] = useState(false);
  const [zone, setZone] = useState(null), [topic, setTopic] = useState(null), [done, setDone] = useState({}), [rec, setRec] = useState({}), [qs, setQs] = useState([]), [chat, setChat] = useState([]);
  // 角色資料和實驗版本分開：avatar 不會進入對話請求，version 不會進入角色請求
  const [code, setCode] = useState(normId(query.get('p'))), [avatar, setAvatar] = useState(null), [busy, setBusy] = useState(false), [walking, setWalking] = useState(true), [near, setNear] = useState(null), [talk, setTalk] = useState(null), [note, setNote] = useState(null), [welcome, setWelcome] = useState(''), [problem, setProblem] = useState(null);
  const [door, setDoor] = useState(null), [tut, setTut] = useState(0), moving = useRef(false);
  // 帶路：預設指向下一個還沒去過的區域；兩個版本相同
  const [seen, setSeen] = useState({}), [goal, setGoal] = useState(null);
  const target = tut ? (tut > 1 ? 'plaza' : null) : goal === 'off' ? null : goal || ZONES.find((q) => !seen[q.id])?.id || null;
  const nextGoal = () => { const id = ZONES[(ZONES.findIndex((q) => q.id === target) + 1) % ZONES.length].id; track('guide', { zone: id }); setGoal(id); };
  const walk = useRef({ input: { key: [0, 0], joy: [0, 0], run: false }, orbit: { yaw: 0, pitch: 0.74, zoom: 1, spin: 0, to: null, held: false, pitchRange: [0.42, 1.25], zoomRange: [0.55, 1.5], sign: -1 } }).current;
  const log = useRef([]), body = useRef();
  const intro = stage === 'intro', making = stage === 'creator', codeBad = !TEST && code !== '' && !validId(code), free = stage === 'world' && !zone && !talk && !door;
  const track = (type, data = {}) => {
    log.current.push({ at: new Date().toISOString(), type, ...data });
    // 角色動作只反映操作狀態，兩個版本相同
    if (type === 'ask') walk.emote?.('Think', 60); else if (type === 'answer') walk.calm?.(); else if (type === 'answer_failed') walk.calm?.();
  };
  const arrive = (id) => { track(id ? 'enter' : 'map', id ? { zone: id } : {}); setZone(id); if (id) { setSeen((v) => ({ ...v, [id]: true })); setGoal((g) => (g === id ? null : g)); if (tut) endTut(); } };
  const endTut = () => { setTut(0); learned.set(); };
  // 所有進出都走同一個過場：鏡頭推向門口 → 門關著時換場景 → 門打開
  const travel = async (id, spot, place) => {
    if (moving.current || id === zone) return;
    moving.current = true; setTalk(null);
    const q = ZONES.find((v) => v.id === (id || zone)), sign = !id ? { zh: 'Luna World', id: 'Kembali ke taman' } : spot?.type === 'topic' ? { zh: TOPICS[spot.topic].zh, id: TOPICS[spot.topic].idn } : { zh: q.zh, id: q.idn }, step = (phase) => setDoor({ phase, color: q.color, ...sign });
    try {
      const outside = walking && !zone && walk.dive;
      if (outside && place) walk.place(id);
      if (!CALM) { if (outside && id) { step('dive'); walk.dive(id, spot); await wait(720); } step('shut'); await wait(340); }
      walk.undive?.(); if (place && walking && zone) walk.place?.(id);
      arrive(id);
      if (!CALM) { await wait(420); step('open'); await wait(760); }
    } finally { setDoor(null); moving.current = false; }
  };
  const go = (id) => travel(id, null, Boolean(id));
  // 走路過去：回到樂園，箭頭指向那一區
  const walkTo = (id) => { travel(null); setGoal(id); };
  const finish = (id) => { if (!done[id]) { track('done', { zone: id }); setDone((d) => ({ ...d, [id]: true })); if (id !== 'hub') walk.emote?.('Celebrate'); } };
  useEffect(() => { if (body.current) body.current.scrollTop = 0; }, [zone]);
  useEffect(() => { const f = (e) => { if (e.key !== 'Escape' || making) return; if (zone) travel(null); else setTalk(null); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [zone, making, walking, tut]);
  useEffect(() => { if (!note) return; const t = setTimeout(() => setNote(null), 6000); return () => clearTimeout(t); }, [note]);
  // 教學進度：走了一小段 → 走到門口 → 進門
  useEffect(() => { if (tut !== 1 || !free) return; const from = [walk.x, walk.z]; const t = setInterval(() => { if (from[0] === undefined) { from[0] = walk.x; from[1] = walk.z; } else if (Math.hypot(walk.x - from[0], walk.z - from[1]) > 1) setTut(2); }, 150); return () => clearInterval(t); }, [tut, free, walk]);
  useEffect(() => { if (tut === 2 && near?.zone === 'plaza') setTut(3); else if (tut === 3 && !near && !door) setTut(2); }, [tut, near, door]);

  const interact = useCallback(() => {
    if (!near) return;
    track('interact', { spot: near.id });
    if (near.type === 'sit') walk.sit(near.seat);
    else if (near.type === 'npc') { setTalk({ npc: near.npc, n: 0 }); }
    else if (near.type === 'luna') travel('hub', near);
    else if (near.type === 'topic') { setTopic(TOPICS[near.topic].id); travel('village', near); }
    else travel(near.zone, near);
  }, [near, walking, zone, tut]);
  useKeys(walk.input, free && walking, interact);

  const enter = async () => {
    setBusy(true); setProblem(null);
    try { setWelcome(TEST ? gen.welcome[version] : (await api('/api/enter', { participant: code })).welcome); } catch (e) {
      setBusy(false);
      return setProblem(e.status === 404 ? { zh: '找不到這個研究編號，請再檢查一次或詢問研究人員。', id: 'Kode penelitian ini tidak ditemukan. Periksa lagi atau tanyakan kepada peneliti.' } : { zh: '目前無法連線，請稍後再試。', id: 'Sambungan sedang bermasalah. Coba lagi nanti.' });
    }
    const saved = await loadAvatar(TEST ? '' : code);
    setBusy(false); track('start', { mode });
    if (saved) { setAvatar(saved); setStage('world'); if (!learned.get()) setTut(1); } else setStage('creator');
  };
  const keep = async (config) => {
    const first = !avatar, where = await saveAvatar(TEST ? '' : code, config);
    setAvatar(config); setNote(SAVED[where]); track('avatar_saved', { where }); setStage('world');
    if (first && !learned.get()) setTut(1);
  };
  const save = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ version, events: log.current }, null, 2)], { type: 'application/json' }));
    a.download = 'luna-world-log.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const z = ZONES.find((q) => q.id === zone), Panel = zone && PANELS[zone], npc = talk && NPC[talk.npc], line = npc?.lines[talk.n];

  return (
    <Lang.Provider value={mode}>
      <div className={`app${zone ? ' in-zone' : ''}${intro ? ' in-intro' : ''}${making ? ' in-maker' : ''}${walking ? ' walking' : ''}${tut ? ' in-tut' : ''}`}>
        <div className="world" inert={making}><Guard onFail={() => { setReady(true); setWalking(false); }}><Suspense fallback={null}><World zone={zone} topic={topic} done={done} intro={intro} paused={making} avatar={avatar} walking={walking} walk={walk} active={free && walking} talk={talk?.npc} target={target} onNear={setNear} onReady={() => setReady(true)} onEnter={go} onTopic={(t) => { setTopic(t); if (zone !== 'village') go('village'); }} /></Suspense></Guard></div>
        {!ready && <p className="loading"><T zh="正在搭建 Luna World…" id="Menyiapkan Luna World…" /></p>}

        <header>
          <span className="logo">Luna World</span>
          <div className="seg" role="group" aria-label="語言 / Bahasa">{MODES.map(([m, label]) => <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{label}</button>)}</div>
        </header>

        {intro && (
          <main className="intro">
            <h1>Luna World</h1>
            <p><T zh="和 Luna 一起認識女性健康、整理看診資訊。" id="Kenali kesehatan perempuan dan siapkan informasi untuk periksa bersama Luna." /></p>
            <ol className="plan">{[['做一個自己的角色', 'Buat karaktermu'], ['跟著箭頭，走訪五個區域', 'Ikuti panah ke lima area'], ['和 Luna AI 聊天', 'Mengobrol dengan Luna AI']].map(([zh, id], i) => <li key={zh}><i>{i + 1}</i><T zh={zh} id={id} /></li>)}</ol>
            {TEST && !DEMO && <fieldset><legend>測試模式：選擇 Luna 的版本，對話不會存檔</legend>{[['1', '版本 1：A 組，自主支持'], ['2', '版本 2：B 組，情感支持']].map(([v, label]) => <label key={v}><input type="radio" name="v" checked={version === v} onChange={() => setVersion(v)} />{label}</label>)}</fieldset>}
            {!TEST && <label className="code"><T zh="研究編號（由研究人員提供）" id="Kode penelitian (dari peneliti)" /><input value={code} maxLength={24} autoComplete="off" autoCapitalize="characters" spellCheck="false" aria-invalid={codeBad || Boolean(problem)} onKeyDown={(e) => { if (e.key === 'Enter' && validId(code) && !busy) enter(); }} onChange={(e) => { setCode(normId(e.target.value)); setProblem(null); }} />{codeBad && <span className="bad"><T zh="編號是 3 到 24 個英文字母或數字，不要輸入姓名、電話或證件號碼。" id="Kode terdiri dari 3–24 huruf atau angka. Jangan isi nama, nomor telepon, atau nomor identitas." /></span>}{problem && <span className="bad" role="alert"><T {...problem} /></span>}</label>}
            <button className="btn main big" disabled={busy || (TEST ? !version : !validId(code))} onClick={enter}><T zh="進入樂園" id="Masuk" /></button>
          </main>
        )}
        {making && <Guard text={{ zh: '無法開啟角色創建。', id: 'Pembuatan karakter tidak bisa dibuka.' }} onFail={() => setStage('world')}><Suspense fallback={<p className="loading"><T zh="讀取中…" id="Memuat…" /></p>}><Creator initial={avatar} onDone={keep} onCancel={avatar ? () => setStage('world') : null} /></Suspense></Guard>}

        {stage === 'world' && !zone && !tut && !door && (
          <nav aria-label="區域 / Area">
            {ZONES.map((q) => <button key={q.id} style={{ '--c': q.color }} aria-current={zone === q.id} onClick={() => go(zone === q.id ? null : q.id)}><i>{done[q.id] ? '✓' : q.no}</i><span className="long"><T zh={q.zh} id={q.idn} /></span><span className="short"><T zh={q.sz} id={q.si} /></span></button>)}
          </nav>
        )}

        {stage === 'world' && Panel && (
          <main className={`panel p-${zone}${zone === 'hub' && chat.length ? ' talking' : ''}`} style={{ '--c': z.color }} aria-label={z.en}>
            <div className="head"><button className="close" onClick={() => travel(null)}>{walking ? <T zh="← 出門回樂園" id="Keluar ke taman" /> : <T zh="← 出門回地圖" id="Keluar ke peta" />}</button><div className="title"><i>{z.no}</i><h2><T zh={z.zh} id={z.idn} /></h2></div></div>
            <div className="body" ref={body}><Panel key={zone} {...{ who: TEST ? { version } : { participant: code, session: SESSION }, me: avatar, welcome, topic, setTopic, rec, setRec, qs, setQs, chat, setChat, finish, go, walkTo: walking ? walkTo : null, track }} /></div>
          </main>
        )}

        {stage === 'world' && !zone && !tut && !door && (walking ? (
          <Menu>
            <button onClick={() => { setTalk(null); setWalking(false); }}><T zh="看全島地圖" id="Lihat peta pulau" /></button>
            <button onClick={() => { setTalk(null); setStage('creator'); }}><T zh="修改角色" id="Ubah karakter" /></button>
            <button onClick={() => walk.reset?.()}><T zh="視角重設" id="Atur ulang kamera" /></button>
            <button onClick={() => walk.emote?.('Wave')}><T zh="揮手" id="Melambai" /></button>
            <button onClick={() => walk.emote?.('Celebrate')}><T zh="慶祝" id="Merayakan" /></button>
            {TEST && !DEMO && <button onClick={save}>下載操作紀錄</button>}
          </Menu>
        ) : avatar && <button className="btn main back" onClick={() => setWalking(true)}><T zh="回到角色" id="Kembali ke karakter" /></button>)}
        {free && walking && (
          <>
            {near && (!tut || near.zone === 'plaza') && <button className="act" onClick={interact}>{!TOUCH && <kbd>E</kbd>}<T {...promptOf(near)} /></button>}
            {tut !== 1 && <MiniMap walk={walk} target={target} done={done} onOpen={() => { if (tut) return; track('overview'); setWalking(false); }} />}
            {tut ? <Tutorial step={tut} touch={TOUCH} onSkip={endTut} /> : <GuideBar walk={walk} target={target} all={ZONES.every((q) => seen[q.id])} onNext={nextGoal} onOff={() => { track('guide', { zone: null }); setGoal('off'); }} onOn={() => { track('guide', { zone: 'on' }); setGoal(ZONES.every((q) => seen[q.id]) ? 'plaza' : null); }} />}
            {TOUCH && <Stick input={walk.input} />}
          </>
        )}
        {line && (
          <section className="say" role="dialog" aria-label={npc.name}><b>{npc.name}</b><p aria-live="polite"><T zh={line.zh} id={line.id} /></p>
            <div className="row"><button className="btn" onClick={() => setTalk(null)}><T zh="結束" id="Selesai" /></button>{talk.n < npc.lines.length - 1 && <button className="btn main" autoFocus onClick={() => setTalk({ ...talk, n: talk.n + 1 })}><T zh="繼續" id="Lanjut" /></button>}</div></section>
        )}
        <Door door={door} />
        {note && stage === 'world' && !zone && <p className="note" role="status"><T {...note} /></p>}
      </div>
    </Lang.Provider>
  );
}
