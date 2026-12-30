import {reef} from '../games/reef/catalog.js';
import {cardGames} from '../games/solitaire/catalog.js';
import {grove} from '../games/grove/catalog.js';
import {orbit} from '../games/orbit/catalog.js';
import {prism} from '../games/prism/catalog.js';
import {tide} from '../games/tide/catalog.js';
import {starpaws} from '../games/starpaws/catalog.js';
import {ember} from '../games/ember/catalog.js';
import {skyfleet} from '../games/skyfleet/catalog.js';
import {nectar} from '../games/nectar/catalog.js';
import {coverSvg} from '../games/shop/art.js';
import {shopEnglish} from '../games/shop/locales.js';
import {cubeEnglish} from '../games/arrow-cube/locales.js';
import {coverSvg as sudokuCoverSvg} from '../games/sudoku/art.js';
import {sudokuEnglish} from '../games/sudoku/locales.js';
import {mosaic} from '../games/mosaic/catalog.js';
import {aurora} from '../games/aurora/catalog.js';
import {jigsaw} from '../games/jigsaw/catalog.js';
import {bastionEnglish} from '../games/bastion/locales.js';
export const games=[{id:'arrow-cube',genre:'puzzle',title:'Куб стрілок',description:'Розплутуй лінії, щоб звільнити червону стрілку.',cover:'cover.webp',alt:'Куб із чорними ламаними стрілками й червоною ціллю на сітці',resources:cubeEnglish,load:()=>import('../cube-session.js')}];
games.push({
  id:'sweet-shop', genre:'puzzle', title:'Солодка крамниця',
  description:'Збирай по три однакові товари на одній полиці.',
  coverSvg, resources:shopEnglish, load:()=>import('../games/shop/session.js')
});
games.push({
  id:'sudoku', genre:'puzzle', title:'Судоку',
  description:'Заповнюй клітинки цифрами без повторів у рядках, стовпцях і блоках.',
  coverSvg:sudokuCoverSvg, resources:sudokuEnglish, load:()=>import('../games/sudoku/session.js')
});
games.push(aurora);
games.push(jigsaw,mosaic);
games.push({
  id:'color-bastion', genre:'arcade', title:'Кольоровий бастіон',
  description:'Обороняй бастіон: стріляй із баштової гармати кольоровими снарядами та підривай колони з трьох і більше.',
  cover:'games/bastion/cover.webp',
  alt:'Бій із колоною різнокольорових снарядів навколо вежі з поворотною гарматою',
  resources:bastionEnglish, load:()=>import('../games/bastion/session.js')
});
games.push(ember,skyfleet,nectar);
games.push({...reef,genre:'cards'},{...grove,genre:'puzzle'},{...orbit,genre:'arcade'},starpaws);
games.push(prism,tide);
games.push(...cardGames);
