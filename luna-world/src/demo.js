// 試玩頁沒有伺服器：在瀏覽器內執行同一套檢索，再用 Luna 的固定組句程式組成回答，不呼叫 Gemini。
import rows from './demo-data.json';
import * as L from './demo-engine.js';
import { CORE } from './core.js';
import { search } from '../lib/query.js';

const field = (e, f) => e.content.match(new RegExp(`(?:^|\\n)${f}:[ \\t]*([^\\n]+)`, 'i'))?.[1]?.trim() || '';
const FIELDS = ['chunk_id', 'title', 'question', 'type', 'answer_zh', 'answer_id', 'red_flags_zh', 'red_flags_id', 'source_name', 'source_url'];
const pick = (ids) => ids.map((id) => { const e = rows.find((r) => field(r, 'chunk_id') === id); return Object.fromEntries(FIELDS.map((f) => [f, field(e, f)])); });
const same = (a, b) => a.replace(/[\s?？]/g, '') === b.replace(/[\s?？]/g, '');

// 版本 1 的語氣句：取自資料庫中 2026-08 儲存的 A 組回答（A 組程式碼讀不到）
const TONE_1 = [
  [/^聽起來，[^\n]*/, '為了讓妳更容易掌握目前狀況與下一步，Luna會先說明有資料支持的醫療重點。妳可以選擇先整理症狀出現的時間，或先整理最困擾的變化，再依自己的需要補充其他資訊；這些內容可作為和醫師討論的參考，不代表診斷。'],
  ['看到不同的可能原因與處理方向時，感到不安或不知道該先注意什麼是可以理解的。我們先慢慢把醫療重點整理清楚。', '先了解這些可能原因與處理方向，是為了讓妳知道哪些變化值得記錄，也更容易和醫師討論；以下資訊可作為判斷與準備的參考。'],
  ['看到警訊可能會讓人更緊張，這樣的反應可以理解，妳不需要獨自猜測嚴重程度；若出現下列情況，請儘快前往婦產科或急診。', '由於下列警訊可能需要較快的醫療評估，因此不建議延後；妳可以依當下可近用的資源，選擇前往婦產科或急診。'],
  ['準備看診時，擔心說不完整或被誤解，可能會讓人更緊張；妳不需要為此自責。我們可以一步一步把下面的問題和說明句整理好。', '為了讓醫師更容易理解妳的狀況，妳可以選擇先使用下面的問題，或先填好看診說明句，再依自己的步調補充另一部分。'],
  ['如果一時不知道怎麼回答也沒關係，我們可以慢慢整理。請告訴 Luna：', '妳可以依方便的順序，先補充其中一項，不需要一次完成：'],
  [/Kedengarannya keluhan[^\n]*/, 'Supaya kamu lebih mudah memahami keadaan dan langkah berikutnya, Luna akan menjelaskan informasi medis yang didukung sumber terlebih dahulu. Kamu boleh mulai dengan mencatat kapan gejala muncul atau perubahan yang paling mengganggu, lalu melengkapi bagian lain sesuai kebutuhanmu. Informasi ini bisa dipakai sebagai bahan diskusi dengan dokter, bukan diagnosis pribadi.'],
  ['Melihat berbagai kemungkinan penyebab dan penanganan bisa membuat kamu cemas atau bingung harus memperhatikan yang mana dulu. Perasaan itu bisa dipahami; kita rapikan dulu informasi medisnya pelan-pelan.', 'Memahami kemungkinan penyebab dan arah penanganannya membantu kamu menentukan perubahan apa yang perlu dicatat dan dibahas dengan dokter. Informasi berikut bisa kamu jadikan bahan pertimbangan dan persiapan.'],
  ['Membaca tanda bahaya bisa membuat kamu makin tegang, dan reaksi itu bisa dipahami. Kamu tidak perlu menebak sendiri seberapa serius kondisinya; kalau ada tanda berikut, segera periksa ke dokter kandungan atau IGD.', 'Karena tanda berikut mungkin perlu dinilai lebih cepat, sebaiknya jangan ditunda. Kamu boleh memilih layanan kebidanan dan kandungan atau IGD yang paling mudah dijangkau saat itu.'],
  ['Menjelang periksa, kekhawatiran tidak bisa menjelaskan dengan lengkap atau takut disalahpahami bisa membuat kamu makin tegang. Kamu tidak perlu menyalahkan diri sendiri; kita bisa merapikan pertanyaan dan kalimat berikut pelan-pelan.', 'Supaya dokter lebih mudah memahami kondisimu, kamu boleh mulai dari pertanyaan di bawah atau mengisi kalimat persiapan periksa lebih dulu, lalu melengkapi bagian lainnya sesuai ritmemu.'],
  ['Kalau belum tahu harus menjawab dari mana, tidak apa-apa. Kita bisa merapikannya pelan-pelan. Ceritakan kepada Luna: ', 'Kamu boleh menjawab satu bagian dulu sesuai urutan yang paling nyaman; tidak perlu sekaligus: '],
];
const NONE = '目前的知識庫找不到和這個問題相符的婦科資料，所以我不會猜測答案。可以換個方式描述症狀，例如哪裡不舒服、從什麼時候開始。若症狀嚴重或快速惡化，請儘快就醫。\n---\nBasis pengetahuan saat ini tidak punya informasi kewanitaan yang cocok dengan pertanyaan ini, jadi aku tidak akan menebak. Coba jelaskan dengan cara lain, misalnya bagian mana yang tidak nyaman dan sejak kapan. Kalau gejalanya berat atau cepat memburuk, segera periksa ke dokter.';

export function reply(version, prompt, history = []) {
  const core = CORE.find((c) => same(c.zh, prompt) || same(c.id, prompt));
  let context, sources, opt = { prompt };
  if (core) {
    context = pick(core.chunks).map((h, i) => [`【證據 ${i + 1}】`, ...FIELDS.filter((f) => h[f]).map((f) => `${f}: ${h[f]}`)].join('\n')).join('\n\n');
    sources = core.chunks.join(' ; ');
  } else {
    const rag = search(L.retrieve, rows, prompt, history);
    if (!rag.hits.length || (rag.intent === 'general' && !(rag.hits[0]._score > 0))) return { reply: NONE, sources: '' };
    if (rag.needsClarification && rag.intent === 'menstruation' && version === '2') return { reply: L.ensureSafetyBoundary(L.buildClarificationReply()), sources: '' };
    context = rag.context; sources = rag.sources; opt = { prompt, isContinuation: rag.isContinuation, previousQuestion: rag.previousQuestion };
  }
  let text = L.renderGroundedPlan(L.buildDeterministicOfficialPlan(context), opt);
  if (version === '1') for (const [b, a] of TONE_1) text = text.replace(b, () => a);
  return { reply: L.ensureSafetyBoundary(text), sources };
}
export function answer(path, body) {
  if (path.startsWith('/api/knowledge')) return { entries: pick(path.split('ids=')[1].split(',')) };
  return new Promise((r) => setTimeout(() => r(reply(String(body.version), body.prompt, body.history)), 700));
}
