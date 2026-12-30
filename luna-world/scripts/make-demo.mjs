// 產生試玩頁用的離線回答程式：沿用正式網頁的檢索程式，以及 GitHub 上 Luna repo 的固定組句程式（api/chat.js）。
// 用法：node scripts/make-demo.mjs <chat.js> <db_entries.json>
import { readFile, writeFile } from 'node:fs/promises';
const [chatPath, rowsPath] = process.argv.slice(2);
const chat = await readFile(chatPath, 'utf8'), gen = await readFile('lib/generated.js', 'utf8');
const rows = JSON.parse(await readFile(rowsPath, 'utf8')).filter((r) => /chunk_id:\s*V[23]-/.test(r.content)).map(({ id, name, content }) => ({ id, name, content }));
const fn = (name) => { const m = chat.match(new RegExp(`(?:^|\\n)(function ${name}\\([\\s\\S]*?\\n\\})\\r?\\n`)); if (!m) throw new Error(name); return m[1]; };
const names = ['buildClarificationReply', 'parseEvidenceContext', 'getOfficialDialogueSupport', 'buildDeterministicOfficialPlan', 'renderGroundedPlan', 'ensureSafetyBoundary'];
await writeFile('src/demo-engine.js', `// 自動產生，請勿手改（scripts/make-demo.mjs）\n${gen.slice(gen.indexOf('export function retrieve'))}\n${names.map(fn).join('\n')}\nexport { ${names.join(', ')} };\n`);
await writeFile('src/demo-data.json', JSON.stringify(rows));
console.log(rows.length, '筆官方片段');
