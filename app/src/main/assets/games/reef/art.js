import {atlas} from '../../shared/scene.js';

export const specimens=atlas('reef','specimens',4,4);
export function card(face){
  return `<rect width="100" height="100" rx="10" fill="#003744" stroke="#ecc078" stroke-width="4"/>
    <g transform="translate(5 5) scale(.9)">${specimens.icon(face)}</g>`;
}
