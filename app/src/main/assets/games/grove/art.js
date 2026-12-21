import {atlas} from '../../shared/scene.js';

export const pieces=atlas('grove','pieces',2,2);
export const [fox,star,den,plate]=[0,1,2,3].map(i=>pieces.icon(i));
