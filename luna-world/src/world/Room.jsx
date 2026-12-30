import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Avatar } from '../avatar/Avatar.jsx';
import { NPC } from '../content.js';
import { mat, view } from './kit.js';
import { room } from './room.js';

const AT = [300, 0, 0]; // 房間放在離島很遠的地方，互不干擾
export const HOST = { plaza: 'sari', village: 'dewi', station: 'tomo', clinic: 'mei' };
const Shade = ({ r }) => <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}><circleGeometry args={[r, 24]} /><meshBasicMaterial color="#3b2350" transparent opacity={0.16} depthWrite={false} /></mesh>;

// 進門之後的室內：左邊是自己，右邊是這一區的人（對話中心是 Luna）。頁面內容浮在上面。
export function Room({ zone, avatar, walk, children }) {
  const { camera, size, gl } = useThree(), geo = useMemo(() => room(zone), [zone]), me = useRef(), host = useRef(), left = useRef(), right = useRef(), t0 = useRef(0);
  useEffect(() => () => geo.dispose(), [geo]);
  // 室內看不到島，陰影先停止更新，手機比較省電
  useEffect(() => { t0.current = performance.now(); view.uOn.value = 0; gl.shadowMap.autoUpdate = false; return () => { gl.shadowMap.autoUpdate = true; gl.shadowMap.needsUpdate = true; }; }, [gl, zone]);
  useFrame(() => {
    const tall = size.height > size.width, far = tall ? 13.5 : 11, half = Math.tan((camera.fov / 2) * (Math.PI / 180)) * far * (size.width / size.height), x = tall ? half * 0.56 : Math.min(3.6, half - 0.75);
    left.current.position.x = -x; right.current.position.x = x;
    camera.near = 1; camera.position.set(AT[0], 1.9, far); camera.lookAt(AT[0], 1.5, 0);
    camera.setViewOffset(size.width, size.height, 0, tall ? size.height * 0.27 : 0, size.width, size.height);
    const now = performance.now(), mood = walk.mood && now < walk.mood.until ? walk.mood.clip : 'Idle';
    me.current?.play(mood === 'Sit' ? 'Idle' : mood); host.current?.play(now - t0.current < 3200 ? 'Wave' : 'Idle');
  });
  return (
    <group position={AT}>
      <ambientLight intensity={0.75} color="#fff6ee" />
      <mesh geometry={geo} material={mat} />
      <group ref={left} position={[-3, 0.03, 0.4]}><Shade r={0.36} />{avatar && <group rotation={[0, 0.55, 0]}><Avatar config={avatar} clip={null} rigRef={me} scale={0.95} /></group>}</group>
      <group ref={right} position={[3, 0.03, 0.4]}><Shade r={zone === 'hub' ? 0.5 : 0.36} />{HOST[zone] ? <group rotation={[0, -0.5, 0]}><Avatar key={zone} config={NPC[HOST[zone]].look} clip={null} rigRef={host} scale={0.95} /></group> : children}</group>
    </group>
  );
}
