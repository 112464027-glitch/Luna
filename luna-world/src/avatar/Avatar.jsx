import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AvatarRig } from './rig.js';

// config 改變時只換零件，不重建骨架與動畫。rigRef 讓外層直接控制播放。
export function Avatar({ config, clip = 'Idle', talking = false, rigRef, ...props }) {
  const first = useRef(config), rig = useMemo(() => new AvatarRig(first.current), []);
  useEffect(() => { if (rigRef) rigRef.current = rig; }, [rig, rigRef]);
  useEffect(() => { if (config !== first.current) { rig.apply(config); first.current = config; } }, [rig, config]);
  useEffect(() => { if (clip) rig.play(clip); rig.talking = talking; }, [rig, clip, talking]);
  useFrame((_, dt) => rig.update(Math.min(dt, 0.05)));
  return <group {...props}><primitive object={rig.root} /></group>;
}
