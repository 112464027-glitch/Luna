import { useEffect, useRef, useState } from 'react';
import { T } from './lang.jsx';
import { CORE, NONE, NPC, QUESTIONS, RED, SCENARIO, STOPS, TOPICS, ZONES, visitCard } from './content.js';
import { DEMO, api } from './api.js';
import { Face } from './face.jsx';
import { callName } from './avatar/options.js';

const Btn = ({ zh, id, className = 'btn', ...p }) => <button className={className} {...p}><T zh={zh} id={id} /></button>;
const P = ({ zh, id, className }) => <p className={className}><T zh={zh} id={id} /></p>;

// 這一區的人用對話方式說明
const Host = ({ who, zh, id }) => <div className="line model"><Face who={NPC[who].look} name={NPC[who].name} /><div className="bub"><b className="who">{NPC[who].name}</b><div className="msg host"><T zh={zh} id={id} /></div></div></div>;
// 每一頁最後都用同一個「下一站」：直接進去，或走路過去
function Next({ to, go, walkTo, onGo }) {
  const z = ZONES.find((q) => q.id === to);
  return <section className="next" style={{ '--c': z.color }}><i>{z.no}</i><div className="to"><span className="small"><T zh="下一站" id="Berikutnya" /></span><b><T zh={z.zh} id={z.idn} /></b></div><div className="row">{walkTo && <><Btn zh="走路過去" id="Jalan ke sana" onClick={() => { onGo?.(); walkTo(to); }} /><Btn zh="開車過去" id="Naik mobil" onClick={() => { onGo?.(); walkTo(to, true); }} /></>}<Btn zh="直接進去" id="Langsung masuk" className="btn main" onClick={() => { onGo?.(); go(to); }} /></div></section>;
}

function Plaza({ finish, go, walkTo }) {
  return (
    <>
      <Host who="sari" zh="歡迎！Luna World 有五個區域。先看看今天的情境，再出發。" id="Selamat datang! Luna World punya lima area. Lihat dulu situasi hari ini, lalu kita mulai." />
      <section className="card scenario"><h3><T zh="今天的情境" id="Situasi hari ini" /></h3><P zh={SCENARIO.zh} id={SCENARIO.id} />
        <P className="small" zh="請依照這個情境作答，不需要填寫自己的健康狀況。" id="Jawablah sesuai situasi ini. Tidak perlu mengisi kondisi kesehatanmu sendiri." /></section>
      <section className="card"><h3><T zh="接下來的路線" id="Rute berikutnya" /></h3><ol className="route">{ZONES.slice(1).map((z) => <li key={z.id}><button onClick={() => go(z.id)} style={{ '--c': z.color }}><i>{z.no}</i><T zh={z.zh} id={z.idn} /></button></li>)}</ol></section>
      <P className="small tip" zh="Luna 是 AI，不是醫師，不能診斷或開藥。身體真的不舒服時，請直接就醫。" id="Luna adalah AI, bukan dokter, dan tidak bisa memberi diagnosis atau resep. Kalau kamu benar-benar sakit, langsung periksa ke dokter." />
      <Next to="village" {...{ go, walkTo }} onGo={() => finish('plaza')} />
    </>
  );
}

const cache = {};
function Village({ topic, setTopic, finish, go, walkTo, track }) {
  const [state, setState] = useState({}), t = TOPICS.find((q) => q.id === topic);
  const load = () => {
    if (!t) return;
    if (cache[t.id]) return setState({ id: t.id, entries: cache[t.id] });
    setState({ id: t.id });
    api(`/api/knowledge?ids=${t.ids}`).then((d) => { cache[t.id] = d.entries; setState({ id: t.id, entries: d.entries }); })
      .catch(() => setState({ id: t.id, error: true }));
  };
  useEffect(load, [topic]);
  useEffect(() => { if (state.entries) { track('read_topic', { topic: state.id }); finish('village'); } }, [state]);
  return (
    <>
      <Host who="dewi" zh="選一個主題來閱讀。" id="Pilih satu topik untuk dibaca." />
      <div className="chips">{TOPICS.map((q) => <button key={q.id} aria-pressed={q.id === topic} onClick={() => setTopic(q.id)}><T zh={q.zh} id={q.idn} /></button>)}</div>
      {t && !state.entries && !state.error && <P className="small" zh="讀取中…" id="Memuat…" />}
      {state.error && <div className="card warn"><P zh="目前讀不到知識庫。" id="Basis pengetahuan belum bisa dibuka." /><Btn zh="再試一次" id="Coba lagi" onClick={load} /></div>}
      {state.entries?.map((e) => (
        <article className="card" key={e.chunk_id}><h3>{e.question}</h3><P zh={e.answer_zh} id={e.answer_id} />
          {e.red_flags_zh && <div className="flag"><P zh={e.red_flags_zh} id={e.red_flags_id} /></div>}
          <a className="src" href={e.source_url} target="_blank" rel="noreferrer">{e.source_name}（{e.chunk_id}）</a></article>
      ))}
      {state.entries && <Next to="station" {...{ go, walkTo }} />}
    </>
  );
}

const answered = (s, rec) => (s.multi ? rec[s.key]?.length > 0 : Boolean(rec[s.key]));
function Station({ rec, setRec, finish, go, walkTo, track }) {
  const [n, setN] = useState(() => { const i = STOPS.findIndex((s) => !answered(s, rec)); return i < 0 ? STOPS.length : i; });
  const s = STOPS[n], card = visitCard(rec);
  const toggle = (o) => {
    if (!s.multi) return setRec({ ...rec, [s.key]: o.v });
    const cur = rec[s.key] || [];
    setRec({ ...rec, [s.key]: NONE.includes(o.v) ? [o.v] : cur.includes(o.v) ? cur.filter((v) => v !== o.v) : [...cur.filter((v) => !NONE.includes(v)), o.v] });
  };
  const red = STOPS[3].opts.some((o) => o.red && rec.other?.includes(o.v));
  return (
    <>
      <Host who="tomo" zh="總共四個問題。請依照今天的情境，把症狀記錄下來。" id="Ada empat pertanyaan. Catat gejala sesuai situasi hari ini." />
      <div className="stops" aria-hidden="true">{STOPS.map((q, i) => <i key={q.key} className={i < n ? 'past' : i === n ? 'now' : ''} />)}</div>
      {s ? (
        <section className="card" key={s.key}>
          <h3><T zh={s.zh} id={s.id} /></h3>
          {s.multi && <P className="small" zh="可以選多項" id="Boleh pilih lebih dari satu" />}
          <div className="opts">{s.opts.map((o) => { const on = s.multi ? rec[s.key]?.includes(o.v) : rec[s.key] === o.v; return <button key={o.v} aria-pressed={Boolean(on)} onClick={() => toggle(o)}><T zh={o.zh} id={o.id} /></button>; })}</div>
          {s.scale && rec.pain && rec.pain !== 'none' && <label className="scale"><T zh="疼痛程度" id="Tingkat nyeri" /><b>{rec.scale ?? 0}／10</b><input type="range" min="0" max="10" value={rec.scale ?? 0} onChange={(e) => setRec({ ...rec, scale: +e.target.value })} /></label>}
          <div className="row">{n > 0 && <Btn zh="上一站" id="Kembali" onClick={() => setN(n - 1)} />}
            <Btn zh={n === 3 ? '完成記錄' : '下一站'} id={n === 3 ? 'Selesai' : 'Lanjut'} className="btn main" disabled={!answered(s, rec)} onClick={() => { track('stop', { stop: s.key }); if (n === 3) finish('station'); setN(n + 1); }} /></div>
        </section>
      ) : (
        <>
          <section className="card"><h3><T zh="症狀記錄" id="Catatan gejala" /></h3><P zh={card.zh} id={card.id} /><Btn zh="重新記錄" id="Catat ulang" onClick={() => { setRec({}); setN(0); }} /></section>
          <section className={`card flagcard${red ? ' on' : ''}`}><h3><T zh="需要儘快就醫的情況" id="Kapan perlu segera periksa" /></h3>{RED.map((r) => <P key={r.src} zh={r.zh} id={r.id} />)}<span className="src">{RED.map((r) => r.src).join('、')}</span></section>
          <Next to="clinic" {...{ go, walkTo }} />
        </>
      )}
    </>
  );
}

function Clinic({ rec, qs, setQs, finish, go, walkTo }) {
  const card = visitCard(rec), [copied, setCopied] = useState(false);
  const picked = QUESTIONS.filter((_, i) => qs.includes(i));
  const copy = async () => {
    const text = `${card.zh}\n${picked.map((q, i) => `${i + 1}. ${q.zh}`).join('\n')}\n\n${card.id}\n${picked.map((q, i) => `${i + 1}. ${q.id}`).join('\n')}`;
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { setCopied(null); }
  };
  return (
    <>
      <Host who="mei" zh="把症狀記錄和想問的問題，整理成一張看診小卡。" id="Susun catatan gejala dan pertanyaanmu menjadi satu kartu untuk periksa." />
      {!card.zh && <div className="card"><P zh="還沒有症狀記錄。" id="Belum ada catatan gejala." /><Btn zh="前往症狀探索站" id="Ke Stasiun Gejala" onClick={() => go('station')} /></div>}
      <section className="card"><h3><T zh="想問醫師的問題" id="Pertanyaan untuk dokter" /></h3>
        <div className="opts list">{QUESTIONS.map((q, i) => <button key={i} aria-pressed={qs.includes(i)} onClick={() => { finish('clinic'); setQs(qs.includes(i) ? qs.filter((v) => v !== i) : [...qs, i].sort()); }}><T zh={q.zh} id={q.id} /></button>)}</div></section>
      {card.zh && (
        <section className="visit"><h3><T zh="看診小卡" id="Kartu periksa" /></h3><div lang="zh-Hant"><p>{card.zh}</p>{picked.length > 0 && <ol>{picked.map((q) => <li key={q.zh}>{q.zh}</li>)}</ol>}</div>
          <div lang="id" className="idn"><p>{card.id}</p>{picked.length > 0 && <ol>{picked.map((q) => <li key={q.id}>{q.id}</li>)}</ol>}</div>
          <Btn zh={copied ? '已複製' : copied === null ? '無法複製，請截圖' : '複製小卡'} id={copied ? 'Tersalin' : copied === null ? 'Gagal menyalin, ambil tangkapan layar' : 'Salin kartu'} onClick={copy} /></section>
      )}
      <Next to="hub" {...{ go, walkTo }} onGo={() => finish('clinic')} />
    </>
  );
}

const split = (text) => { const [zh, ...rest] = text.split(/\n---\n/); return { zh: zh.trim(), id: rest.join('\n').trim() }; };
function Reply({ text }) {
  const { zh, id } = split(text);
  if (!id) return <p>{zh}</p>;
  return <T zh={zh} id={id} />;
}
// 一則訊息：Luna 在左、自己在右，都有頭像
const Line = ({ role, me, children, box, wait }) => <div className={`line ${role}`} ref={box}>{role === 'model' ? <Face who="luna" /> : <Face who={me} name={me ? callName(me) : '我'} />}<div className="bub"><b className="who">{role === 'model' ? 'Luna' : me ? callName(me) : <T zh="我" id="Saya" />}</b><div className={`msg ${role}${wait ? ' wait' : ''}`}>{children}</div></div></div>;
function Hub({ who, me, welcome, chat, setChat, finish, track }) {
  const [text, setText] = useState(''), [lost, setLost] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState(''), end = useRef(), last = useRef();
  useEffect(() => { (busy || err ? end : last).current?.scrollIntoView({ block: busy || err ? 'end' : 'start', behavior: 'smooth' }); }, [chat, busy, err]);
  const ask = async (prompt, n) => {
    if (busy || !prompt.trim()) return;
    const next = [...chat, { role: 'user', text: prompt.trim(), n }];
    setChat(next); setText(''); setErr(''); setBusy(true); track('ask', { core: n ?? null, length: prompt.length });
    try {
      const d = await api('/api/chat', { ...who, prompt: prompt.trim(), history: next.slice(-12).map((m) => ({ role: m.role, text: m.text })) });
      setChat([...next, { role: 'model', text: d.reply }]); track('answer', { core: n ?? null, sources: d.sources }); setLost(d.logged === false); finish('hub');
    } catch (e) { setChat(chat); setText(n === undefined ? prompt : ''); setErr(e.message || ''); track('answer_failed', { core: n ?? null }); }
    setBusy(false);
  };
  const left = CORE.map((q, i) => [q, i]).filter(([, i]) => !chat.some((m) => m.n === i));
  return (
    <div className="chat">
      <div className="log" aria-live="polite">
        {DEMO && <p className="small">試玩頁：Luna 用知識庫內容回答，沒有使用 Gemini。</p>}
        <div className="card scenario"><P zh={SCENARIO.zh} id={SCENARIO.id} /></div>
        <Line role="model"><Reply text={welcome} /></Line>
        {chat.map((m, i) => <Line key={i} role={m.role} me={me} box={i === chat.length - 1 ? last : null}>{m.role === 'model' ? <Reply text={m.text} /> : m.n !== undefined ? <T zh={CORE[m.n].zh} id={CORE[m.n].id} /> : m.text}</Line>)}
        {busy && <Line role="model" wait><i /><i /><i /></Line>}
        {lost && <div className="card warn"><P zh="這則對話沒有存檔成功，請告訴研究人員。" id="Percakapan ini belum tersimpan. Mohon beri tahu peneliti." /></div>}
        {err && <div className="card warn"><P zh={`Luna 這次沒有回答成功，請再試一次。（${err}）`} id="Luna belum berhasil menjawab. Silakan coba lagi." /></div>}
        {!busy && left.length > 0 && <div className="opts list asks"><span className="small"><T zh="點一下就能問 Luna" id="Ketuk untuk bertanya kepada Luna" /></span>{left.map(([q, i]) => <button key={i} onClick={() => ask(q.zh, i)}><T zh={q.zh} id={q.id} /></button>)}</div>}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); ask(text); }}><textarea rows="1" maxLength="1000" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); ask(text); } }} placeholder="輸入問題 / Tulis pertanyaan" aria-label="輸入問題 / Tulis pertanyaan" /><button className="btn main" disabled={busy || !text.trim()}><T zh="送出" id="Kirim" /></button></form>
    </div>
  );
}

export const PANELS = { plaza: Plaza, village: Village, station: Station, clinic: Clinic, hub: Hub };
