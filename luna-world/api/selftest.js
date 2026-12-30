// 檢查用：兩個版本的四項核心提問是否使用相同片段。固定片段不會用到 Gemini 額度，也不寫入資料庫。
import { CORE, LUNA, askLuna } from '../lib/luna.js';

export default async function handler(req, res) {
  const out = [];
  for (const version of Object.keys(LUNA)) {
    for (const { zh } of CORE) {
      try {
        const r = await askLuna(version, zh);
        out.push({ version, question: zh, ok: true, sources: r.sources, length: r.reply.length, opening: r.reply.slice(0, 60) });
      } catch (err) {
        out.push({ version, question: zh, ok: false, error: err.message });
      }
    }
  }
  res.status(200).json(out);
}
