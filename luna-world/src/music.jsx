import { useSyncExternalStore } from 'react';
import island from './music/island.mp3?url';
import room from './music/room.mp3?url';

// 背景音樂（原創，由 scripts/make-music.py 產生）。用 Web Audio 播放，循環沒有空隙，換場景時交叉淡化。
const LEAD = 0.2, TRACK = { island: { url: island, length: (32 * 4 * 60) / 108, gain: 0.3 }, room: { url: room, length: (16 * 4 * 60) / 66, gain: 0.16 } };
const KEY = 'luna-world-music', read = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };
let ctx = null, on = read(), now = 'island';
const live = {}, subs = new Set();
const wake = () => { if (ctx && on && !document.hidden && ctx.state !== 'running') ctx.resume().catch(() => {}); };
async function load(name) {
  if (live[name]) return;
  const slot = (live[name] = {}), t = TRACK[name];
  try {
    const buffer = await ctx.decodeAudioData(await (await fetch(t.url)).arrayBuffer()), src = ctx.createBufferSource(), gain = ctx.createGain();
    Object.assign(src, { buffer, loop: true, loopStart: LEAD, loopEnd: LEAD + t.length }); gain.gain.value = 0;
    src.connect(gain).connect(ctx.destination); src.start(0, LEAD); slot.gain = gain; mix();
  } catch { delete live[name]; } // 載不到音樂時安靜地繼續，不影響使用
}
function mix() {
  if (!ctx) return;
  for (const [name, s] of Object.entries(live)) if (s.gain) s.gain.gain.setTargetAtTime(on && name === now ? TRACK[name].gain : 0, ctx.currentTime, on ? 0.6 : 0.08);
}
export const music = {
  start() {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    if (!ctx) { ctx = new A(); addEventListener('pointerdown', wake); addEventListener('keydown', wake); document.addEventListener('visibilitychange', () => { if (document.hidden) ctx.suspend().catch(() => {}); else wake(); }); if (import.meta.env.DEV) window.__music = () => ({ state: ctx.state, on, now, gains: Object.fromEntries(Object.entries(live).map(([k, s]) => [k, +(s.gain?.gain.value ?? -1).toFixed(3)])) }); }
    if (!on) return; // 關閉音樂的人不下載檔案
    wake(); load(now).then(() => load(now === 'room' ? 'island' : 'room'));
  },
  scene(name) { now = name; if (ctx && on) load(name); mix(); },
  toggle() { on = !on; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* 無痕模式 */ } if (on) { if (ctx) music.start(); } else if (ctx) setTimeout(() => { if (!on) ctx.suspend().catch(() => {}); }, 500); mix(); subs.forEach((f) => f()); },
};
export function MusicButton() {
  const v = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => on);
  return <button type="button" className="music" aria-pressed={v} aria-label={v ? '關閉音樂 / Matikan musik' : '開啟音樂 / Nyalakan musik'} title={v ? '關閉音樂 / Matikan musik' : '開啟音樂 / Nyalakan musik'} onClick={(e) => { e.stopPropagation(); e.currentTarget.blur(); music.toggle(); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5.5L20 3v12.5" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinejoin="round" /><ellipse cx="6.2" cy="18" rx="3.2" ry="2.6" fill="currentColor" /><ellipse cx="17.2" cy="15.5" rx="3.2" ry="2.6" fill="currentColor" />{!v && <path d="M3 3 21 21" stroke="#c2372a" strokeWidth="2.8" strokeLinecap="round" />}</svg></button>;
}
