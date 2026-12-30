import { useEffect, useState } from 'react';
// 圓形頭像。who：'luna' 或角色設定。無法產生 3D 圖時顯示文字
export function Face({ who, name = 'Luna', className = '' }) {
  const [src, setSrc] = useState(null);
  useEffect(() => { let on = true; if (who) import('./avatar/portraits.js').then((m) => { const s = m.portrait(who); if (on) setSrc(s); }).catch(() => {}); return () => { on = false; }; }, [who]);
  return <span className={`face ${who === 'luna' ? 'luna' : ''} ${className}`} aria-hidden="true">{src ? <img src={src} alt="" /> : [...name][0]}</span>;
}
