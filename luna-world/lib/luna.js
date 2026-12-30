import { db, retrieve } from './generated.js';
import { CORE } from '../src/core.js';
import { search } from './query.js';

// 版本 1 = A 組，版本 2 = B 組。語氣由各自的正式 Luna 產生，這裡只轉送。
export const LUNA = {
  1: process.env.LUNA_API_1 || 'https://luna-health-beryl.vercel.app',
  2: process.env.LUNA_API_2 || 'https://luna-theta-two.vercel.app',
};


let cache = { at: 0, rows: [] };
export async function loadEntries() {
  if (Date.now() - cache.at < 300000) return cache.rows;
  // 只有 SELECT，不寫入任何資料表
  const res = await fetch(`${db.url}/rest/v1/db_entries?select=*&order=created_at.asc`, { headers: { apikey: db.key, Authorization: `Bearer ${db.key}` } });
  if (!res.ok) throw new Error(`知識庫讀取失敗（${res.status}）`);
  const rows = await res.json();
  if (rows.length !== 420) throw new Error(`知識庫應有 420 筆，實際 ${rows.length} 筆`);
  cache = { at: Date.now(), rows };
  return rows;
}

const FIELDS = ['chunk_id', 'title', 'question', 'type', 'answer_zh', 'answer_id', 'red_flags_zh', 'red_flags_id', 'source_name', 'source_url'];
export function parse(entry) {
  const out = {};
  for (const f of FIELDS) out[f] = String(entry.content || '').match(new RegExp(`(?:^|\\n)${f}:[ \\t]*([^\\n]+)`, 'i'))?.[1]?.trim() || '';
  return out;
}
export function byIds(rows, ids) {
  const all = rows.map(parse);
  const hits = ids.map((id) => all.find((e) => e.chunk_id === id));
  if (!hits.every(Boolean)) throw new Error('知識庫缺少指定片段');
  return hits;
}

const same = (a, b) => a.replace(/[\s?？]/g, '') === b.replace(/[\s?？]/g, '');

export async function askLuna(version, prompt, history = []) {
  const rows = await loadEntries();
  const core = CORE.find((c) => same(c.zh, prompt) || same(c.id, prompt));
  let body;
  if (core) {
    const hits = byIds(rows, core.chunks);
    const dbContext = hits.map((h, i) => [`【證據 ${i + 1}】`, ...FIELDS.filter((f) => h[f]).map((f) => `${f}: ${h[f]}`)].join('\n')).join('\n\n');
    body = { prompt, history, dbContext, retrievedSources: core.chunks.join(' ; '), ragCondition: '420 筆資料庫', queryIntent: 'discharge', answerGoal: 'information' };
  } else {
    const rag = search(retrieve, rows, prompt, history);
    body = {
      prompt, history, dbContext: rag.context, retrievedSources: rag.sources, ragCondition: rag.conditionLabel, queryIntent: rag.intent,
      answerGoal: rag.answerGoal, needsClarification: rag.needsClarification, isContinuation: rag.isContinuation, previousQuestion: rag.previousQuestion,
    };
  }
  const res = await fetch(`${LUNA[version]}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.reply) throw new Error(data.error || 'Luna 暫時無法回答');
  return { reply: data.reply, sources: body.retrievedSources, fixed: Boolean(core), condition: body.ragCondition };
}
export { CORE };
