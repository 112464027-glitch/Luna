// 原檢索只認得「經痛」「痛經」「nyeri haid」。口語說法（例如「月經來很痛」）會被歸到月經沒來。
// 這裡只在送進檢索前補上關鍵詞；原檢索程式與使用者的問題原文都不改，兩個版本相同。
const PERIOD = /月經|經期|生理期|大姨媽|那個來|haid|menstruasi|datang bulan|mens\b/i;
const PAIN = /痛|sakit|nyeri|kram/i;
export const forRetrieval = (q) => (PERIOD.test(q) && PAIN.test(q) && !/經痛|痛經|nyeri haid|haid sakit|dismenore/i.test(q) ? `經痛 nyeri haid ${q}` : q);
export function search(retrieve, rows, prompt, history) {
  const past = history.map((m) => (m.role === 'user' ? { ...m, text: forRetrieval(m.text) } : m));
  const rag = retrieve(rows, '420', forRetrieval(prompt), past);
  const original = history.find((m) => m.role === 'user' && forRetrieval(m.text).trim() === rag.previousQuestion);
  return { ...rag, previousQuestion: original?.text.trim() || rag.previousQuestion };
}
