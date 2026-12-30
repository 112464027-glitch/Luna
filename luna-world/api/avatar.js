// 角色設定的讀寫。只呼叫 avatar_profiles 的兩個函式；收到的實驗版本一律忽略，不會存進去。
import { db } from '../lib/generated.js';
import { clean, normId, validId } from '../src/avatar/options.js';

const BASE = process.env.AVATAR_DB_URL || db.url;
async function rpc(name, args) {
  const res = await fetch(`${BASE}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: db.key, Authorization: `Bearer ${db.key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  if (!res.ok) throw new Error(res.status === 404 ? 'avatar_profiles 尚未建立' : `角色資料庫錯誤（${res.status}）`);
  return res.status === 204 ? null : res.json().catch(() => null);
}
export const toRow = (id, c) => ({ p_id: id, p_name: c.profile.name, p_age: c.profile.age, p_preferred: c.profile.preferred, p_appearance: c.appearance, p_clothing: c.clothing, p_personality: c.personality });
export const fromRow = (r) => clean({ profile: { name: r.avatar_name, age: r.avatar_age, preferred: r.preferred_name }, appearance: r.appearance_config, clothing: r.clothing_config, personality: r.personality_config });

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!['GET', 'POST'].includes(req.method)) return res.status(405).json({ error: 'Method Not Allowed' });
  const id = normId(req.method === 'GET' ? req.query.participant : req.body?.participant);
  if (!validId(id)) return res.status(400).json({ error: '研究編號格式不正確' });
  try {
    if (req.method === 'GET') { const row = await rpc('get_avatar_profile', { p_id: id }); return res.status(200).json({ avatar: row ? fromRow(row) : null }); }
    const c = clean(req.body.avatar);
    if (!c.profile.name.trim()) return res.status(400).json({ error: '缺少角色名字' });
    await rpc('save_avatar_profile', toRow(id, c));
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('luna-world avatar:', err.message);
    return res.status(503).json({ error: err.message });
  }
}
