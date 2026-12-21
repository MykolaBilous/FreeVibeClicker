import {captions} from '../../shared/scene.js';

export const {resources,label} = captions();
export const orbit = {
  id:'orbit',cover:'games/orbit/cover.webp',alt:'',resources,
  title:label('Зоряна орбіта','Star Orbit'),
  description:label('Лови капсули, змінюй корабель і розбивай кристали орбітальним ударом.','Catch capsules, transform your ship and shatter crystals with orbital strikes.'),
  load:()=>import('./session.js')
};
