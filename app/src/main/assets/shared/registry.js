import {coverSvg} from '../games/shop/art.js';
import {shopEnglish} from '../games/shop/locales.js';
import {cubeEnglish} from '../games/arrow-cube/locales.js';
import {coverSvg as sudokuCoverSvg} from '../games/sudoku/art.js';
import {sudokuEnglish} from '../games/sudoku/locales.js';
import {coverSvg as zumaCoverSvg} from '../games/zuma/art.js';
import {zumaEnglish} from '../games/zuma/locales.js';
export const games=[{id:'arrow-cube',title:'Куб стрілок',description:'Розплутуй лінії, щоб звільнити червону стрілку.',cover:'cover.webp',alt:'Куб із чорними ламаними стрілками й червоною ціллю на сітці',resources:cubeEnglish,load:()=>import('../cube-session.js')}];
games.push({
  id:'sweet-shop', title:'Солодка крамниця',
  description:'Збирай по три однакові товари на одній полиці.',
  coverSvg, resources:shopEnglish, load:()=>import('../games/shop/session.js')
});
games.push({
  id:'sudoku', title:'Судоку',
  description:'Заповнюй клітинки цифрами без повторів у рядках, стовпцях і блоках.',
  coverSvg:sudokuCoverSvg, resources:sudokuEnglish, load:()=>import('../games/sudoku/session.js')
});
games.push({
  id:'zuma', title:'Зума',
  description:'Стріляй кольоровими кульками в рухомий ланцюжок і збирай комбо з трьох і більше.',
  coverSvg:zumaCoverSvg, resources:zumaEnglish, load:()=>import('../games/zuma/session.js')
});
