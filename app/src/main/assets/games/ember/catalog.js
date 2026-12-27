import {captions} from '../../shared/scene.js';

export const {resources,label}=captions();
export const ember={
  id:'ember',genre:'arcade',resources,cover:'games/ember/cover.webp',
  keywords:['рогалик','роуглайк','роглайк','roguelike','roguelite','арбалет','орда','survival','horde','виживання'],
  title:label('Варта жарини','Ember Watch'),
  alt:label('Мисливець в смарагдовому плащі з арбалетом серед орди нежиті','A hunter in an emerald cloak facing the undead with a crossbow'),
  description:label('Проведи шістьох героїв крізь орди нежиті. Шукай проходи, збирай кристали й поєднуй зброю з рунами.','Lead six heroes through the undead. Find openings, collect crystals and pair weapons with runes.'),
  load:()=>import('./session.js')
};
