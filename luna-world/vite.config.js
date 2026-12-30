import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { PUBLIC } from './lib/public.js';
// 一般版本不打包試玩頁的離線回答程式（那些檔案由 scripts/make-demo.mjs 產生，不進版本控制）
const noDemo = { name: 'no-demo', enforce: 'pre', resolveId: (id) => (id === './demo.js' && process.env.VITE_DEMO !== '1' ? '\0no-demo' : null), load: (id) => (id === '\0no-demo' ? 'export const answer = () => { throw new Error("demo only"); };' : null) };
export default defineConfig({
  plugins: [noDemo, react()],
  define: { __PUBLIC__: JSON.stringify(PUBLIC) },
  build: { chunkSizeWarningLimit: 1200 },
  server: { proxy: { '/api': 'http://localhost:8787' } },
});
