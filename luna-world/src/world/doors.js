// 每個入口的門：鏡頭會推向這裡。n 是門朝外的方向
import { BOARD, GATE, HOUSES, PLACES } from './layout.js';

const spin = (ry, x, z) => [x * Math.cos(ry) + z * Math.sin(ry), -x * Math.sin(ry) + z * Math.cos(ry)];
const make = (id, x, y, z, ry = 0) => ({ x: PLACES[id].at[0] + x, y, z: PLACES[id].at[1] + z, nx: Math.sin(ry), nz: Math.cos(ry) });
const house = (i) => { const [x, z, ry] = HOUSES[i], d = spin(ry, -0.36, 0.9); return make('village', x + d[0], 0.62, z + d[1], ry); };
const DOOR = { plaza: make('plaza', BOARD[0], 1, BOARD[1], BOARD[2]), village: make('village', GATE[0], 1, GATE[1], GATE[2]), station: make('station', -0.5, 0.95, -0.4), clinic: make('clinic', 0, 0.9, 1), hub: make('hub', 0, 1.55, 2.4) };
export const doorOf = (id, spot) => (spot?.type === 'topic' ? house(spot.topic) : spot?.id === 'luna-plaza' ? make('plaza', 0, 1.7, 1.7) : DOOR[id]);
