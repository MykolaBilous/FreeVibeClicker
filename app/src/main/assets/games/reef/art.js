import {atlas} from '../../shared/scene.js';

export const specimens=atlas('reef','specimens',4,4);
export const backs='games/reef/backs.webp';
export const marks=['◆','✦','●','▲'];
export const inks=['#ffad83','#e8ce7e','#92d7ee','#b7dea3'];

export function clueCard(group,number){
  return `<image href="${backs}" width="100" height="100"/>
    <text x="50" y="42" text-anchor="middle" font-size="25" fill="${inks[group]}">${marks[group]}</text>
    <text x="50" y="78" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="37" fill="#fff4dd">${number}</text>`;
}
