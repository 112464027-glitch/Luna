// 一般版本直接呼叫 /api；試玩頁（VITE_DEMO）沒有伺服器，改用預先存好的內容
export const DEMO = import.meta.env.VITE_DEMO === '1';
export async function api(path, body) {
  if (DEMO) return (await import('./demo.js')).answer(path, body);
  const r = await fetch(path.replace('/api', import.meta.env.VITE_API || '/api'), body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || `${r.status}`), { status: r.status });
  return d;
}
