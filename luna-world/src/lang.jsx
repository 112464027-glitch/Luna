import { createContext, useContext } from 'react';
export const Lang = createContext('both');
export function T({ zh, id }) {
  const m = useContext(Lang);
  return <span className="t">{m !== 'id' && <span lang="zh-Hant">{zh}</span>}{m !== 'zh' && <span className="idn" lang="id">{id}</span>}</span>;
}
