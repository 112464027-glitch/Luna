import { byIds, loadEntries } from '../lib/luna.js';

export default async function handler(req, res) {
  const ids = String(req.query.ids || '').split(',').filter((id) => /^V\d-[A-Z]+-\d{3}$/.test(id)).slice(0, 12);
  if (!ids.length) return res.status(400).json({ error: '缺少片段編號' });
  try {
    return res.status(200).json({ entries: byIds(await loadEntries(), ids) });
  } catch (err) {
    console.error('luna-world knowledge:', err.message);
    return res.status(503).json({ error: err.message });
  }
}
