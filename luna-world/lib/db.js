// 只呼叫資料庫函式，不直接讀寫資料表
import { db } from './generated.js';

const BASE = process.env.AVATAR_DB_URL || db.url;
export async function rpc(name, args) {
  const res = await fetch(`${BASE}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: db.key, Authorization: `Bearer ${db.key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  if (!res.ok) throw new Error(res.status === 404 ? `資料庫函式 ${name} 尚未建立` : `資料庫錯誤（${res.status}）`);
  return res.status === 204 ? null : res.json().catch(() => null);
}
// 組別 A = 版本 1，組別 B = 版本 2。編號不存在時回傳 null。
export const versionOf = async (id) => ({ A: '1', B: '2' })[await rpc('participant_group', { p_id: id })] || null;
