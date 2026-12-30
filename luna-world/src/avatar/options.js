// 角色設定的唯一來源：選項、預設值、檢查、隨機。前端與 API 共用，不可引入 three 或 React。
// 印尼文為初稿，需由印尼語讀者確認。
const o = (v, zh, id) => ({ v, zh, id });

export const SKIN = ['#fbe0cd', '#f3c9a8', '#e6b088', '#d49a6e', '#bd8056', '#9c6440', '#7a4a2e', '#573321'];
export const HAIR = ['#2a1d24', '#46302a', '#6d4530', '#96603a', '#c98f4e', '#a8443a', '#8d8a96', '#5c4a9c', '#d5679a', '#2f7d86'];
export const EYES = ['#4a2c1e', '#7a4c28', '#4e7a46', '#3b74b8', '#6b5bb0', '#5b6472'];
export const CLOTH = ['#fff8ee', '#f3c64b', '#f08a4a', '#e8477f', '#f7a8c4', '#a583ea', '#5a49a8', '#4a9df0', '#2fbfb0', '#58a861', '#a86d4a', '#33304f'];

export const OPTIONS = {
  gender: [o('feminine', '女性化', 'Feminin'), o('neutral', '中性', 'Netral'), o('masculine', '男性化', 'Maskulin')],
  face: [o('round', '圓臉', 'Bulat'), o('oval', '鵝蛋臉', 'Oval'), o('heart', '心形臉', 'Hati'), o('square', '方臉', 'Persegi')],
  eyes: [o('round', '圓眼', 'Bulat'), o('almond', '杏眼', 'Almond'), o('large', '大眼', 'Besar'), o('gentle', '垂眼', 'Sayu')],
  hair: [o('bob', '鮑伯短髮', 'Bob'), o('long', '長直髮', 'Panjang lurus'), o('ponytail', '馬尾', 'Kuncir kuda'), o('bun', '丸子頭', 'Cepol'), o('braids', '雙辮', 'Kepang dua'), o('curly', '捲髮', 'Keriting'), o('short', '俐落短髮', 'Pendek'), o('hijab', '頭巾', 'Hijab')],
  body: [o('slim', '纖細', 'Ramping'), o('average', '一般', 'Sedang'), o('curvy', '豐滿', 'Berisi'), o('broad', '壯碩', 'Tegap')],
  top: [o('tee', 'T 恤', 'Kaus'), o('stripe', '條紋上衣', 'Kaus garis'), o('blouse', '襯衫', 'Kemeja'), o('hoodie', '帽 T', 'Hoodie'), o('cardigan', '開襟衫', 'Kardigan'), o('tunic', '長版上衣', 'Tunik')],
  bottom: [o('jeans', '長褲', 'Celana panjang'), o('wide', '寬褲', 'Celana kulot'), o('shorts', '短褲', 'Celana pendek'), o('skirt', '短裙', 'Rok pendek'), o('longskirt', '長裙', 'Rok panjang')],
  dress: [o('none', '不穿洋裝', 'Tanpa gaun'), o('summer', '短袖洋裝', 'Gaun pendek'), o('pinafore', '吊帶裙', 'Overall rok'), o('gamis', '長袍洋裝', 'Gamis')],
  shoes: [o('sneakers', '球鞋', 'Sneaker'), o('boots', '短靴', 'Sepatu bot'), o('flats', '平底鞋', 'Sepatu datar'), o('sandals', '涼鞋', 'Sandal')],
  accessory: [o('none', '無', 'Tidak ada'), o('earrings', '耳環', 'Anting'), o('necklace', '項鍊', 'Kalung'), o('scarf', '圍巾', 'Syal'), o('flower', '花朵別針', 'Bros bunga')],
  glasses: [o('none', '無', 'Tidak ada'), o('round', '圓框眼鏡', 'Bulat'), o('square', '方框眼鏡', 'Kotak'), o('sun', '太陽眼鏡', 'Kacamata hitam')],
  hat: [o('none', '無', 'Tidak ada'), o('cap', '棒球帽', 'Topi bisbol'), o('beret', '貝雷帽', 'Baret'), o('sunhat', '草帽', 'Topi pantai'), o('beanie', '毛帽', 'Kupluk')],
  bag: [o('none', '無', 'Tidak ada'), o('backpack', '後背包', 'Ransel'), o('crossbody', '斜背包', 'Tas selempang'), o('tote', '托特包', 'Tote bag')],
  personality: [o('cheerful', '開朗', 'Ceria'), o('gentle', '溫和', 'Lembut'), o('calm', '沉穩', 'Tenang'), o('playful', '俏皮', 'Jenaka')],
};
export const PALETTE = { skin: SKIN, eyeColor: EYES, hairColor: HAIR, hijabColor: CLOTH, topColor: CLOTH, bottomColor: CLOTH, dressColor: CLOTH, shoesColor: CLOTH, accessoryColor: CLOTH, hatColor: CLOTH, bagColor: CLOTH };
export const HEIGHT = [0.9, 1.1];
export const AGE = [18, 99];
export const NAME_MAX = 20;

export const DEFAULT = {
  profile: { name: '', age: 25, preferred: '' },
  appearance: { gender: 'feminine', face: 'round', skin: SKIN[2], eyes: 'round', eyeColor: EYES[0], hair: 'bob', hairColor: HAIR[0], hijabColor: CLOTH[4], height: 1, body: 'average' },
  clothing: { top: 'tee', topColor: CLOTH[1], bottom: 'jeans', bottomColor: CLOTH[6], dress: 'none', dressColor: CLOTH[3], shoes: 'sneakers', shoesColor: CLOTH[0], accessory: 'none', accessoryColor: CLOTH[1], glasses: 'none', hat: 'none', hatColor: CLOTH[3], bag: 'none', bagColor: CLOTH[10] },
  personality: { type: 'cheerful' },
};

const text = (s) => (typeof s === 'string' ? s.replace(/[\p{C}<>]/gu, '').trimStart().slice(0, NAME_MAX) : '');
const clamp = (v, [a, b], d) => (Number.isFinite(+v) && v !== '' && v !== null ? Math.min(b, Math.max(a, +v)) : d);
const pick = (group, src) => Object.fromEntries(Object.entries(DEFAULT[group]).map(([k, d]) => {
  const v = src?.[k];
  if (k === 'height') return [k, Math.round(clamp(v, HEIGHT, d) * 100) / 100];
  const ok = PALETTE[k] ? PALETTE[k].includes(v) : OPTIONS[k].some((q) => q.v === v);
  return [k, ok ? v : d];
}));
// 任何來源（資料庫、瀏覽器、請求）的設定都先經過這裡，只留下已知選項。
export function clean(c) {
  return {
    profile: { name: text(c?.profile?.name), age: Math.round(clamp(c?.profile?.age, AGE, DEFAULT.profile.age)), preferred: text(c?.profile?.preferred) },
    appearance: pick('appearance', c?.appearance),
    clothing: pick('clothing', c?.clothing),
    personality: { type: OPTIONS.personality.some((q) => q.v === c?.personality?.type) ? c.personality.type : DEFAULT.personality.type },
  };
}
export function randomLook(c, r = Math.random) {
  const one = (a) => a[Math.floor(r() * a.length)];
  const roll = (group, keep = []) => Object.fromEntries(Object.keys(DEFAULT[group]).map((k) => {
    if (keep.includes(k)) return [k, c[group][k]];
    if (k === 'height') return [k, Math.round((HEIGHT[0] + r() * (HEIGHT[1] - HEIGHT[0])) * 100) / 100];
    if (PALETTE[k]) return [k, one(PALETTE[k])];
    const list = OPTIONS[k];
    // 配件類有一半機率不戴，避免每次都太滿
    return [k, list[0].v === 'none' && r() < 0.5 ? 'none' : one(list).v];
  }));
  return { ...c, appearance: roll('appearance', ['gender']), clothing: roll('clothing') };
}
export const callName = (c) => (c.profile.preferred || c.profile.name).trim();

// 匿名研究編號：英數、- 與 _，3–24 字；擋掉看起來像手機號碼或只有長數字的內容。
export const validId = (s) => typeof s === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{2,23}$/.test(s) && !/^\d{8,}$/.test(s);
export const normId = (s) => String(s || '').trim().toUpperCase();
