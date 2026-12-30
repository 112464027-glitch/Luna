// 角色設定的讀寫。只傳角色資料與匿名研究編號，不傳實驗版本，也不寫入操作紀錄。
import { DEMO, api } from '../api.js';
import { clean, validId } from './options.js';

const KEY = 'luna-world-avatar';
// 有研究編號：存在 localStorage 當離線備份。沒有編號：只留在這個分頁，避免共用裝置時留給下一位。
const box = (id) => (validId(id) ? [localStorage, `${KEY}:${id}`] : [sessionStorage, KEY]);
const readLocal = (id) => { try { const [s, k] = box(id), v = JSON.parse(s.getItem(k)); return v ? clean(v) : null; } catch { return null; } };
const writeLocal = (id, c) => { try { const [s, k] = box(id); s.setItem(k, JSON.stringify(c)); return true; } catch { return false; } };

export async function loadAvatar(id) {
  if (!validId(id) || DEMO) return readLocal(id);
  try {
    const { avatar } = await api(`/api/avatar?participant=${encodeURIComponent(id)}`);
    if (avatar) { const c = clean(avatar); writeLocal(id, c); return c; }
  } catch (e) { console.warn('avatar load:', e.message); }
  return readLocal(id);
}
// 回傳 'cloud'（已存到資料庫）、'device'（只存在這台裝置）、'tab'（只留在這個分頁）
export async function saveAvatar(id, config) {
  const c = clean(config), local = writeLocal(id, c);
  if (!validId(id)) return local ? 'tab' : 'none';
  if (!DEMO) try { await api('/api/avatar', { participant: id, avatar: c }); return 'cloud'; } catch (e) { console.warn('avatar save:', e.message); }
  return local ? 'device' : 'none';
}
