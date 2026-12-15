import {coverSvg} from '../games/shop/art.js';
import {shopEnglish} from '../games/shop/locales.js';
import {cubeEnglish} from '../games/arrow-cube/locales.js';
export const games=[{id:'arrow-cube',title:'Куб стрілок',description:'Розплутуй лінії, щоб звільнити червону стрілку.',cover:'cover.webp',alt:'Куб із чорними ламаними стрілками й червоною ціллю на сітці',resources:cubeEnglish,load:()=>import('../cube-session.js')}];
games.push({
  id:'sweet-shop', title:'Солодка крамниця',
  description:'Збирай по три однакові товари на одній полиці.',
  coverSvg, resources:shopEnglish, load:()=>import('../games/shop/session.js')
});
