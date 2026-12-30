// 建置時從兩個正式的 Luna 網頁讀取（只讀）：檢索程式、開場白、資料庫讀取設定。
// 檢索邏輯原封不動沿用，Luna World 不另寫一套。標記找不到就停止建置。
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const SITES = {
  1: process.env.LUNA_SRC_1 || 'https://luna-health-beryl.vercel.app/',
  2: process.env.LUNA_SRC_2 || 'https://luna-theta-two.vercel.app/',
};
const load = async (src) => {
  if (!src.startsWith('http')) return readFile(src, 'utf8');
  const res = await fetch(src);
  if (!res.ok) throw new Error(`${src} ${res.status}`);
  return res.text();
};
const pick = (html, re, what) => {
  const m = html.match(re);
  if (!m) throw new Error(`找不到 ${what}，正式網頁的結構可能改了`);
  return m[1];
};
const welcomeOf = (html) => pick(html, /const welcome='((?:[^'\\]|\\.)*)'/, '開場白').replace(/\\n/g, '\n').replace(/\\'/g, "'");

const html = { 1: await load(SITES[1]), 2: await load(SITES[2]) };
const retriever = pick(html[2], /(function getConditionLabel\(\) \{[\s\S]*?)\/\/ ═+\s*\/\/ CHAT RENDER/, '檢索程式');
const config = {
  url: pick(html[2], /SUPABASE_URL = '([^']+)'/, 'SUPABASE_URL'),
  key: pick(html[2], /SUPABASE_ANON = '([^']+)'/, 'SUPABASE_ANON'),
};
await mkdir('lib', { recursive: true });
await writeFile('lib/generated.js', `// 自動產生，請勿手改（scripts/sync-luna.mjs）
export const db = ${JSON.stringify(config)};
export function retrieve(dbEntries, ragCondition, prompt, history) {
${retriever}
return buildRetrievedDbContext(prompt, history);
}
`);
await writeFile('src/generated.json', JSON.stringify({ welcome: { 1: welcomeOf(html[1]), 2: welcomeOf(html[2]) } }, null, 1));
console.log('已同步 Luna 檢索程式與開場白');
