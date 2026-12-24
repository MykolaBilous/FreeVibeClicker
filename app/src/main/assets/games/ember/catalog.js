import {captions} from '../../shared/scene.js';

export const {resources,label}=captions();
export const ember={
  id:'ember',genre:'arcade',resources,cover:'games/ember/cover.webp',
  keywords:['рогалик','роуглайк','роглайк','roguelike','dungeon','підземелля'],
  title:label('Варта жарини','Ember Watch'),
  alt:label('Лисеня у смарагдовому плащі освітлює руїни вогняним ліхтарем','A fox in an emerald cloak lights the ruins with a fiery lantern'),
  description:label('Веди лисеня крізь руїни. Ухиляйся від ударів, поєднуй сили реліквій і здолай Короля попелу.','Guide a fox through the ruins. Dodge attacks, combine relic powers and defeat the Ash King.'),
  load:()=>import('./session.js')
};
