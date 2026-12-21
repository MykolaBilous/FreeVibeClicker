import {captions} from '../../shared/scene.js';
import {coverSvg} from './art.js';

export const {resources,label} = captions();
export const orbit = {
  id:'orbit',coverSvg,resources,
  title:label('Зоряна орбіта','Star Orbit'),
  description:label('Відбивай м’яч космічним кораблем і розбивай кольорові блоки.','Bounce the ball off your spaceship to break colorful blocks.'),
  load:()=>import('./session.js')
};
