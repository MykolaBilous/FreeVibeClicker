import {cubeEnglish} from '../games/arrow-cube/locales.js';
export const games=[{id:'arrow-cube',title:'Куб стрілок',description:'Обертай куб і розплутуй лінії, щоб звільнити червону стрілку.',cover:'cover.webp',alt:'Куб із чорними ламаними стрілками й червоною ціллю на сітці',resources:cubeEnglish,load:()=>import('../cube-session.js')}];
