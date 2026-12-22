import {captions} from '../../shared/scene.js';

export const {resources,label} = captions();
export const reef = {
  id:'reef',cover:'games/reef/cover.webp',alt:'',resources,
  title:label('Пасьянс «Риф»','Reef Solitaire'),
  description:label('Знімай карти на одиницю вище або нижче. Збери серію з п’яти й отримай перлину.','Play one higher or lower. Chain five cards to earn a wild pearl.'),
  load:()=>import('./session.js')
};
