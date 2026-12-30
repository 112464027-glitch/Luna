import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { T } from '../lang.jsx';
import { AGE, DEFAULT, HEIGHT, NAME_MAX, OPTIONS, PALETTE, clean, randomLook } from './options.js';
import { Avatar } from './Avatar.jsx';
import { freeThumbs, thumb } from './thumbs.js';
import { usePointerOrbit } from '../world/controls.js';
import { Kit, cyl, mat, torus } from '../world/kit.js';

const TABS = [['basic', '基本', 'Dasar'], ['face', '臉部', 'Wajah'], ['hair', '頭髮', 'Rambut'], ['body', '身形', 'Tubuh'], ['clothes', '服裝', 'Pakaian'], ['extra', '配件', 'Aksesori'], ['mood', '個性', 'Sifat']];
// 每個分頁：[設定群組, 欄位, 標題, 縮圖取景, 顏色欄位]
const FIELDS = {
  face: [['appearance', 'face', '臉型', 'Bentuk wajah', 'face'], ['appearance', 'skin', '膚色', 'Warna kulit'], ['appearance', 'eyes', '眼型', 'Bentuk mata', 'face'], ['appearance', 'eyeColor', '眼睛顏色', 'Warna mata']],
  hair: [['appearance', 'hair', '髮型', 'Gaya rambut', 'head'], ['appearance', 'hairColor', '髮色', 'Warna rambut'], ['appearance', 'hijabColor', '頭巾顏色', 'Warna hijab']],
  body: [['appearance', 'gender', '性別呈現', 'Tampilan gender', 'full'], ['appearance', 'body', '體型', 'Bentuk tubuh', 'full'], ['appearance', 'height', '身高', 'Tinggi badan']],
  clothes: [['clothing', 'dress', '洋裝', 'Gaun', 'full', 'dressColor'], ['clothing', 'top', '上衣', 'Atasan', 'torso', 'topColor'], ['clothing', 'bottom', '下身', 'Bawahan', 'legs', 'bottomColor'], ['clothing', 'shoes', '鞋子', 'Sepatu', 'feet', 'shoesColor']],
  extra: [['clothing', 'accessory', '飾品', 'Perhiasan', 'head', 'accessoryColor'], ['clothing', 'glasses', '眼鏡', 'Kacamata', 'face'], ['clothing', 'hat', '帽子', 'Topi', 'head', 'hatColor'], ['clothing', 'bag', '包包', 'Tas', 'back', 'bagColor']],
  mood: [['personality', 'type', '個性', 'Sifat', 'face']],
};
const FOCUS = { basic: [0.92, 5.9], face: [1.36, 2.7], hair: [1.28, 3.3], body: [0.92, 5.9], clothes: [0.8, 5.2], extra: [1.05, 4.6], mood: [1.05, 4.2] };
const VIEWS = [['front', 0, '正面', 'Depan'], ['side', Math.PI / 2, '側面', 'Samping'], ['back', Math.PI, '背面', 'Belakang']];
const CLIPS = [['Idle', '待機', 'Diam'], ['Walk', '走路', 'Jalan'], ['Run', '跑步', 'Lari'], ['Wave', '揮手', 'Melambai'], ['Sit', '坐下', 'Duduk'], ['Talk', '說話', 'Bicara'], ['Think', '思考', 'Berpikir'], ['Celebrate', '慶祝', 'Merayakan']];
const list = (key) => OPTIONS[key === 'type' ? 'personality' : key];

function Stage({ config, clip, tab, orbit }) {
  const spin = useRef(), st = useRef({ y: 0.92, d: 5.9, off: null }).current, { camera, size, gl } = useThree();
  usePointerOrbit(gl.domElement, orbit);
  const base = useMemo(() => new Kit().add(cyl(0.78, 0.86, 0.12, 48), '#fffaf2', [0, -0.06, 0]).add(torus(0.8, 0.03, Math.PI * 2, 56), '#ff7fae', [0, -0.02, 0], [Math.PI / 2, 0, 0]).add(cyl(1.05, 1.12, 0.08, 48), '#d3c0ff', [0, -0.15, 0]).build(), []);
  const stool = useMemo(() => new Kit().add(cyl(0.19, 0.19, 0.06, 28), '#e8477f', [0, 0.53, 0]).add(cyl(0.045, 0.06, 0.5, 14), '#fffaf2', [0, 0.25, 0]).build(), []);
  useEffect(() => { orbit.zoom = 1; orbit.pitch = 0.06; }, [tab, orbit]);
  useFrame((_, dt) => {
    dt = Math.min(dt, 0.05);
    const [y, d] = FOCUS[tab], tall = size.height / size.width > 1 ? 1 : Math.max(1, 0.8 / (size.width / size.height));
    if (orbit.to !== null) { const gap = Math.atan2(Math.sin(orbit.to - orbit.yaw), Math.cos(orbit.to - orbit.yaw)); orbit.yaw += gap * (1 - Math.exp(-8 * dt)); if (Math.abs(gap) < 0.004) orbit.to = null; }
    else if (!orbit.held) { orbit.yaw += orbit.spin * dt; orbit.spin *= Math.exp(-4 * dt); }
    spin.current.rotation.y = orbit.yaw;
    st.y = THREE.MathUtils.damp(st.y, y * config.appearance.height, 6, dt); st.d = THREE.MathUtils.damp(st.d, d * tall * orbit.zoom, 8, dt);
    camera.position.set(0, st.y + Math.sin(orbit.pitch) * st.d, Math.cos(orbit.pitch) * st.d); camera.lookAt(0, st.y, 0);
    if (import.meta.env.DEV) window.__creator = { yaw: orbit.yaw, dist: st.d };
  });
  return (
    <>
      <hemisphereLight args={['#ffffff', '#d9b9cf', 1.7]} />
      <directionalLight position={[-3, 6, 5]} intensity={2.4} color="#fff3dc" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-2} shadow-camera-right={2} shadow-camera-top={2.6} shadow-camera-bottom={-1} shadow-normalBias={0.02} />
      <group ref={spin}><Avatar config={config} clip={clip} /><mesh geometry={base} material={mat} receiveShadow />{clip === 'Sit' && <mesh geometry={stool} material={mat} castShadow receiveShadow scale={config.appearance.height} position={[0, 0, -0.03]} />}</group>
    </>
  );
}

const Swatches = ({ colors, value, onPick, zh, id }) => <div className="sw" role="group" aria-label={`${zh} / ${id}`}>{colors.map((c, i) => <button key={c} type="button" style={{ '--c': c }} aria-pressed={value === c} aria-label={`${zh} ${i + 1} / ${id} ${i + 1}`} onClick={() => onPick(c)} />)}</div>;

function Choice({ config, set, field: [group, key, zh, id, view, colorKey] }) {
  const [pics, setPics] = useState({}), look = JSON.stringify([config.appearance, config.clothing, config.personality]);
  // 縮圖分批產生，不卡住轉動中的角色
  useEffect(() => {
    if (!view) return;
    let i = 0, timer = 0;
    const next = () => {
      const o = list(key)[i++];
      if (!o) return;
      const one = clean({ ...config, [group]: { ...config[group], ...(['top', 'bottom'].includes(key) ? { dress: 'none' } : {}), [key]: o.v } });
      try { const src = thumb(one, view); setPics((p) => ({ ...p, [o.v]: src })); } catch { return; }
      timer = setTimeout(next, 12);
    };
    timer = setTimeout(next, 140);
    return () => clearTimeout(timer);
  }, [look, key]);
  const value = config[group][key], off = config.clothing.dress !== 'none' && ['top', 'bottom'].includes(key);
  return (
    <section className="field">
      <h3><T zh={zh} id={id} /></h3>
      {off && <p className="small"><T zh="目前穿著洋裝。選這裡會換回上衣與下身。" id="Sekarang memakai gaun. Pilih di sini untuk kembali ke atasan dan bawahan." /></p>}
      <div className="picks">{list(key).map((o) => <button key={o.v} type="button" aria-pressed={!off && value === o.v} onClick={() => set(group, off ? { [key]: o.v, dress: 'none' } : { [key]: o.v })}>{pics[o.v] ? <img src={pics[o.v]} alt="" width="76" height="76" /> : <i />}<T zh={o.zh} id={o.id} /></button>)}</div>
      {colorKey && value !== 'none' && !off && <Swatches colors={PALETTE[colorKey]} value={config[group][colorKey]} onPick={(c) => set(group, { [colorKey]: c })} zh={`${zh}顏色`} id={`Warna ${id.toLowerCase()}`} />}
    </section>
  );
}

export default function Creator({ initial, onDone, onCancel }) {
  const [config, setConfig] = useState(() => clean(initial || DEFAULT)), [tab, setTab] = useState('basic'), [clip, setClip] = useState('Idle'), [saving, setSaving] = useState(false), [tried, setTried] = useState(false), body = useRef();
  const [age, setAge] = useState(String(config.profile.age));
  const orbit = useRef({ yaw: 0.35, pitch: 0.06, zoom: 1, spin: 0, to: 0, held: false, pitchRange: [-0.12, 0.6], zoomRange: [0.45, 1.5], sign: 1 }).current;
  useEffect(() => () => freeThumbs(), []);
  useEffect(() => { if (body.current) body.current.scrollTop = 0; }, [tab]);
  const set = (group, patch) => setConfig((c) => ({ ...c, [group]: { ...c[group], ...patch } }));
  const p = config.profile, ageBad = !(Number.isInteger(+age) && +age >= AGE[0] && +age <= AGE[1]), nameBad = !p.name.trim();
  const done = async () => { setTried(true); if (nameBad || ageBad) return setTab('basic'); setSaving(true); await onDone(clean({ ...config, profile: { name: p.name.trim(), preferred: p.preferred.trim(), age: +age } })); setSaving(false); };
  const reset = () => { setConfig((c) => ({ ...DEFAULT, profile: c.profile })); setClip('Idle'); orbit.to = 0; };
  const fields = (FIELDS[tab] || []).filter(([, k]) => !(k === 'hairColor' && config.appearance.hair === 'hijab') && !(k === 'hijabColor' && config.appearance.hair !== 'hijab'));
  return (
    <main className="creator">
      <div className="stage">
        <Canvas flat shadows={{ type: THREE.PCFShadowMap }} dpr={Math.min(window.devicePixelRatio, 2)} camera={{ fov: 24, near: 0.1, far: 50 }} gl={{ antialias: true }}><Stage {...{ config, clip, tab, orbit }} /></Canvas>
        <div className="plate"><b>{p.name.trim() || '—'}</b>{!ageBad && <span><T zh={`${+age} 歲`} id={`${+age} tahun`} /></span>}</div>
        <div className="views">
          {VIEWS.map(([k, a, zh, id]) => <button key={k} type="button" onClick={() => { orbit.to = a; orbit.spin = 0; }}><T zh={zh} id={id} /></button>)}
          <button type="button" aria-label="放大 / Perbesar" onClick={() => { orbit.zoom = Math.max(orbit.zoomRange[0], orbit.zoom * 0.82); }}>＋</button>
          <button type="button" aria-label="縮小 / Perkecil" onClick={() => { orbit.zoom = Math.min(orbit.zoomRange[1], orbit.zoom * 1.22); }}>－</button>
        </div>
      </div>
      <section className="maker" aria-label="角色創建中心 / Pusat Pembuatan Karakter">
        <div className="mhead"><h1><T zh="角色創建中心" id="Pusat Pembuatan Karakter" /></h1>
          <div className="row"><button type="button" className="btn" onClick={() => setConfig(randomLook(config))}><T zh="隨機外觀" id="Acak" /></button><button type="button" className="btn" onClick={reset}><T zh="重設" id="Atur ulang" /></button></div></div>
        <div className="tabs" role="tablist">{TABS.map(([k, zh, id]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}><T zh={zh} id={id} /></button>)}</div>
        <div className="mbody" ref={body}>
          {tab === 'basic' && (
            <>
              <p className="small"><T zh="這是遊戲角色，不是本人資料。請取一個虛構的名字，不要填真實姓名。" id="Ini karakter permainan, bukan data dirimu. Pakai nama rekaan, jangan nama asli." /></p>
              <label className="field"><h3><T zh="角色名字" id="Nama karakter" /></h3><input value={p.name} maxLength={NAME_MAX} autoComplete="off" aria-invalid={tried && nameBad} onChange={(e) => set('profile', { name: e.target.value })} />{tried && nameBad && <span className="bad"><T zh="請輸入角色名字" id="Isi nama karakter" /></span>}</label>
              <label className="field"><h3><T zh="角色年齡" id="Umur karakter" /></h3><input type="number" inputMode="numeric" min={AGE[0]} max={AGE[1]} value={age} aria-invalid={ageBad} onChange={(e) => { setAge(e.target.value); const n = +e.target.value; if (Number.isInteger(n) && n >= AGE[0] && n <= AGE[1]) set('profile', { age: n }); }} />{ageBad && <span className="bad"><T zh={`請輸入 ${AGE[0]} 到 ${AGE[1]}`} id={`Isi ${AGE[0]} sampai ${AGE[1]}`} /></span>}</label>
              <label className="field"><h3><T zh="希望怎麼被稱呼" id="Ingin dipanggil apa" /></h3><input value={p.preferred} maxLength={NAME_MAX} autoComplete="off" placeholder={p.name.trim()} onChange={(e) => set('profile', { preferred: e.target.value })} /></label>
              <section className="field"><h3><T zh="動作預覽" id="Pratinjau gerakan" /></h3><div className="opts">{CLIPS.map(([v, zh, id]) => <button key={v} type="button" aria-pressed={clip === v} onClick={() => setClip(v)}><T zh={zh} id={id} /></button>)}</div></section>
            </>
          )}
          {fields.map((f) => (f[1] === 'height'
            ? <label className="field" key="height"><h3><T zh="身高" id="Tinggi badan" /></h3><input type="range" min={HEIGHT[0]} max={HEIGHT[1]} step="0.01" value={config.appearance.height} onChange={(e) => set('appearance', { height: +e.target.value })} /></label>
            : f[4] ? <Choice key={f[1]} {...{ config, set, field: f }} />
              : <section className="field" key={f[1]}><h3><T zh={f[2]} id={f[3]} /></h3><Swatches colors={PALETTE[f[1]]} value={config[f[0]][f[1]]} onPick={(c) => set(f[0], { [f[1]]: c })} zh={f[2]} id={f[3]} /></section>))}
          {tab === 'mood' && <p className="small"><T zh="個性只改變角色的表情，不會影響 Luna 的回答。" id="Sifat hanya mengubah ekspresi karakter, tidak memengaruhi jawaban Luna." /></p>}
        </div>
        <div className="mfoot">{onCancel && <button type="button" className="btn" onClick={onCancel}><T zh="取消" id="Batal" /></button>}<button type="button" className="btn main" disabled={saving} onClick={done}><T zh={onCancel ? '儲存角色' : '儲存並進入 Luna World'} id={onCancel ? 'Simpan karakter' : 'Simpan dan masuk'} /></button></div>
      </section>
    </main>
  );
}
