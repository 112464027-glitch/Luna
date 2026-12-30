import { LUNA, askLuna } from '../lib/luna.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  const { version, prompt, history } = req.body || {};
  if (!Object.hasOwn(LUNA, String(version))) return res.status(400).json({ error: '缺少版本' });
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > 1000) return res.status(400).json({ error: '請輸入 1000 字以內的問題' });
  const past = (Array.isArray(history) ? history : []).slice(-12)
    .filter((m) => m && ['user', 'model'].includes(m.role) && typeof m.text === 'string')
    .map(({ role, text }) => ({ role, text: text.slice(0, 8000) }));
  try {
    return res.status(200).json(await askLuna(version, prompt.trim(), past));
  } catch (err) {
    console.error('luna-world chat:', err.message);
    return res.status(503).json({ error: err.message });
  }
}
