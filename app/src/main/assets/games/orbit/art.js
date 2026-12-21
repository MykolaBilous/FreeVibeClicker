import {atlas} from '../../shared/scene.js';

export const pieces=atlas('orbit','pieces',2,3);
export const brick=i=>pieces.icon(i,46);
export const ship=pieces.icon(5,42);
