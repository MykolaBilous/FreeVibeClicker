import {captions} from '../../shared/scene.js';

export const {resources,label} = captions();
export const orbit = {
  id:'orbit',cover:'games/orbit/cover.webp',alt:'',resources,
  title:label('Зоряна орбіта','Star Orbit'),
  description:label('Розбивай кристали, лови капсули й керуй п’ятьма кораблями різних розмірів.','Shatter crystals, catch capsules and switch between five ship sizes.'),
  load:()=>import('./session.js')
};
