import { rpc, versionOf } from '../lib/db.js';
import { PUBLIC } from '../lib/public.js';
import { LUNA, askLuna } from '../lib/luna.js';
import { normId, validId } from '../src/avatar/options.js';

// 有研究編號：組別由資料庫決定，回答後存進 chat_log。沒有編號：測試模式，不存。
async function record(id, session, prompt, { reply, sources, condition }) {
  const row = { p_id: id, p_session: String(session || '').slice(0, 64), p_question: `[${condition}] ${prompt}`, p_answer: reply, p_sources: sources || '' };
  for (const last of [false, true]) {
    try { if (await rpc('log_world_chat', row)) return true; throw new Error('沒有寫入'); } catch (err) { if (last) console.error('luna-world chat_log:', err.message); }
  }
  return false;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  const { participant, session, prompt, history } = req.body || {};
  let { version } = req.body || {};
  const id = participant ? normId(participant) : null;
  if (id ? !validId(id) : PUBLIC || !Object.hasOwn(LUNA, String(version))) return res.status(400).json({ error: '缺少研究編號或版本' });
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 1000) return res.status(400).json({ error: '請輸入 1000 字以內的問題' });
  const past = (Array.isArray(history) ? history : []).slice(-12)
    .filter((m) => m && ['user', 'model'].includes(m.role) && typeof m.text === 'string')
    .map(({ role, text }) => ({ role, text: text.slice(0, 8000) }));
  try {
    if (id) version = await versionOf(id);
    if (!version) return res.status(404).json({ error: '找不到研究編號' });
    const { condition, ...out } = await askLuna(version, prompt.trim(), past);
    return res.status(200).json(id ? { ...out, logged: await record(id, session, prompt.trim(), { ...out, condition }) } : out);
  } catch (err) {
    console.error('luna-world chat:', err.message);
    return res.status(503).json({ error: err.message });
  }
}
