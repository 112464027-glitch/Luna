// 五個區域的文字。兩個版本共用，刻意維持中性，不帶自主支持或情緒支持語氣。
// 印尼文為初稿，需由印尼語讀者確認。
export const ZONES = [
  { id: 'plaza', no: 1, en: 'Luna Welcome Plaza', zh: '歡迎廣場', idn: 'Plaza Selamat Datang', sz: '廣場', si: 'Plaza', color: '#e8477f' },
  { id: 'village', no: 2, en: 'Health Knowledge Village', zh: '健康知識村', idn: 'Desa Pengetahuan Kesehatan', sz: '知識村', si: 'Desa', color: '#f08a1d' },
  { id: 'station', no: 3, en: 'Symptom Exploration Station', zh: '症狀探索站', idn: 'Stasiun Penjelajahan Gejala', sz: '探索站', si: 'Stasiun', color: '#159e90' },
  { id: 'clinic', no: 4, en: 'Medical Communication Center', zh: '醫病溝通中心', idn: 'Pusat Komunikasi Medis', sz: '溝通中心', si: 'Komunikasi', color: '#2f80d8' },
  { id: 'hub', no: 5, en: 'Luna AI Hub', zh: 'Luna AI 對話中心', idn: 'Pusat Obrolan Luna AI', sz: 'Luna AI', si: 'Obrolan', color: '#8359cf' },
];

export const SCENARIO = {
  zh: '請想像：最近兩天下腹悶痛，分泌物變多，氣味和平常不同。',
  id: 'Bayangkan: selama dua hari terakhir perut bawah terasa nyeri tumpul, keputihan bertambah banyak, dan baunya berbeda dari biasanya.',
};

// 知識村：內容直接讀取既有知識庫片段，不另外撰寫醫療文字
export const TOPICS = [
  { id: 'discharge', zh: '分泌物', idn: 'Keputihan', ids: ['V2-VAG-001', 'V2-VAG-004'] },
  { id: 'pelvic', zh: '下腹與骨盆痛', idn: 'Nyeri perut bawah', ids: ['V2-PID-001', 'V2-PID-002'] },
  { id: 'cycle', zh: '月經週期', idn: 'Siklus haid', ids: ['V2-MEN-001', 'V2-MEN-003'] },
  { id: 'cramps', zh: '經痛', idn: 'Nyeri haid', ids: ['V2-DYSM-001', 'V2-DYSM-002'] },
  { id: 'cervical', zh: '子宮頸篩檢', idn: 'Skrining serviks', ids: ['V2-HPV-001', 'V2-HPA-001'] },
  { id: 'contraception', zh: '避孕', idn: 'Kontrasepsi', ids: ['V2-CONTRA-001', 'V2-CONTRA-002'] },
];

const o = (v, zh, id, red) => ({ v, zh, id, red });
export const STOPS = [
  { key: 'when', zh: '什麼時候開始？', id: 'Sejak kapan?', opts: [o('today', '今天', 'hari ini'), o('2d', '兩天前', 'dua hari yang lalu'), o('week', '大約一週前', 'sekitar seminggu yang lalu'), o('long', '超過兩週前', 'lebih dari dua minggu yang lalu')] },
  { key: 'pain', zh: '哪裡痛？有多痛？', id: 'Nyeri di mana? Seberapa berat?', opts: [o('none', '沒有疼痛', 'tidak nyeri'), o('lower', '下腹悶痛', 'nyeri tumpul di perut bawah'), o('oneside', '下腹單側疼痛', 'nyeri di satu sisi perut bawah')], scale: true },
  { key: 'discharge', multi: true, zh: '分泌物有什麼變化？', id: 'Apa yang berubah pada keputihan?', opts: [o('more', '量變多', 'lebih banyak'), o('smell', '氣味和平常不同', 'baunya berbeda dari biasanya'), o('color', '顏色改變', 'warnanya berubah'), o('same', '沒有變化', 'tidak ada perubahan')] },
  { key: 'other', multi: true, zh: '還有其他情況嗎？', id: 'Ada keluhan lain?', opts: [o('itch', '搔癢或灼熱', 'gatal atau rasa terbakar'), o('blood', '非經期出血', 'perdarahan di luar haid', true), o('fever', '發燒', 'demam', true), o('vomit', '持續嘔吐', 'muntah terus-menerus', true), o('faint', '昏厥', 'pingsan', true), o('preg', '可能懷孕', 'mungkin hamil', true), o('no', '以上都沒有', 'tidak ada')] },
];
export const NONE = ['none', 'same', 'no'];

// 就醫警訊：逐字取自知識庫 V2-PID-002、V2-VAG-002
export const RED = [
  { src: 'V2-PID-002', zh: '劇烈骨盆痛、持續嘔吐、高燒、懷孕可能或昏厥屬於需要迅速評估的警訊。', id: 'Nyeri panggul berat, muntah terus-menerus, demam tinggi, kemungkinan hamil, atau pingsan adalah tanda bahaya yang memerlukan penilaian cepat.' },
  { src: 'V2-VAG-002', zh: '分泌物異常若合併下腹或骨盆疼痛、發燒、性交痛、異常出血或懷孕可能，需較快接受醫療評估。', id: 'Keputihan tidak normal yang disertai nyeri perut bawah atau panggul, demam, nyeri saat berhubungan, perdarahan tidak normal, atau kemungkinan hamil perlu dinilai lebih cepat.' },
];

// 可帶去看診的問題：逐字取自既有 Luna 的 VAG、PID 看診問法
export const QUESTIONS = [
  { zh: '這次需要做分泌物採樣或感染檢驗嗎？', id: 'Apakah kali ini perlu pengambilan sampel keputihan atau tes infeksi?' },
  { zh: '檢查前有哪些藥物或清潔用品需要暫停？', id: 'Obat atau produk pembersih apa yang perlu dihentikan sebelum pemeriksaan?' },
  { zh: '我的症狀是否需要感染檢驗或其他檢查？', id: 'Apakah gejala saya memerlukan tes infeksi atau pemeriksaan lain?' },
  { zh: '若開始治療，哪些變化表示不必等滿72小時就要回診？', id: 'Jika pengobatan sudah dimulai, perubahan apa yang berarti saya tidak perlu menunggu 72 jam untuk kembali?' },
];

export { CORE } from './core.js';

export function visitCard(rec) {
  const names = (key, lang) => { const s = STOPS.find((q) => q.key === key); return [].concat(rec[key] || []).map((v) => s.opts.find((p) => p.v === v)[lang]); };
  const zh = [], id = [];
  if (rec.when) { zh.push(`症狀從${names('when', 'zh')[0]}開始。`); id.push(`Keluhan mulai sejak ${names('when', 'id')[0]}.`); }
  if (rec.pain === 'none') { zh.push('沒有疼痛。'); id.push('Tidak ada nyeri.'); }
  else if (rec.pain) { zh.push(`${names('pain', 'zh')[0]}，程度約 ${rec.scale ?? 0}／10 分。`); id.push(`Ada ${names('pain', 'id')[0]}, tingkatnya sekitar ${rec.scale ?? 0} dari 10.`); }
  if (rec.discharge?.length) { const no = rec.discharge[0] === 'same'; zh.push(no ? '分泌物沒有變化。' : `分泌物${names('discharge', 'zh').join('、')}。`); id.push(no ? 'Keputihan tidak berubah.' : `Keputihan: ${names('discharge', 'id').join(', ')}.`); }
  if (rec.other?.length) { const no = rec.other[0] === 'no'; zh.push(no ? '沒有其他不舒服。' : `另外有：${names('other', 'zh').join('、')}。`); id.push(no ? 'Tidak ada keluhan lain.' : `Keluhan lain: ${names('other', 'id').join(', ')}.`); }
  return { zh: zh.join(''), id: id.join(' ') };
}
