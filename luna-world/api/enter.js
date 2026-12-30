// 檢查研究編號，回傳該編號的開場白。不回傳組別。
import { readFileSync } from 'node:fs';
import { versionOf } from '../lib/db.js';
import { normId, validId } from '../src/avatar/options.js';

const { welcome } = JSON.parse(readFileSync(new URL('../src/generated.json', import.meta.url), 'utf8'));

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  const id = normId(req.body?.participant);
  if (!validId(id)) return res.status(404).json({ error: '找不到研究編號' });
  try {
    const version = await versionOf(id);
    return version ? res.status(200).json({ welcome: welcome[version] }) : res.status(404).json({ error: '找不到研究編號' });
  } catch (err) {
    console.error('luna-world enter:', err.message);
    return res.status(503).json({ error: err.message });
  }
}
