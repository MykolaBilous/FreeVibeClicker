import {captions} from '../../shared/scene.js';

export const {resources,label}=captions();
export const ember={
  id:'ember',genre:'arcade',resources,cover:'games/ember/cover.webp',
  keywords:['рогалик','роуглайк','роглайк','roguelike','roguelite','арбалет','орда','survival','horde','виживання'],
  title:label('Варта жарини','Ember Watch'),
  alt:label('Мисливець в смарагдовому плащі з арбалетом серед орди нежиті','A hunter in an emerald cloak facing the undead with a crossbow'),
  description:label('Проривайся крізь орди нежиті. Збирай кристали, поєднуй зброю з рунами і переживи ніч у лісі.','Cut through the undead. Gather crystals, pair weapons with runes and survive a night in the forest.'),
  load:()=>import('./session.js')
};
