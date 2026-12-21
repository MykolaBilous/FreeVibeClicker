import {captions} from '../../shared/scene.js';

export const {resources,label} = captions();
export const orbit = {
  id:'orbit',cover:'games/orbit/cover.webp',alt:'',resources,
  title:label('Зоряна орбіта','Star Orbit'),
  description:label('Заряджай м’яч, запускай ланцюгові вибухи й бий рекорди.','Charge the ball, trigger chain reactions and beat your high score.'),
  load:()=>import('./session.js')
};
