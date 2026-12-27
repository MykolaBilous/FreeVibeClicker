import {captions} from '../../shared/scene.js';

export const {resources,label}=captions();
export const ember={
  id:'ember',genre:'arcade',resources,cover:'games/ember/cover.webp',
  keywords:['рогалик','роуглайк','роглайк','roguelike','roguelite','арбалет','орда','survival','horde','виживання'],
  title:label('Варта жарини','Ember Watch'),
  alt:label('Мисливець в смарагдовому плащі з арбалетом серед орди нежиті','A hunter in an emerald cloak facing the undead with a crossbow'),
  description:label('Почни з однією зброєю. Шукай скрині, розвивай навички й здолай боса кожної мапи.','Start with one weapon. Hunt for chests, evolve your skills and defeat each region’s boss.'),
  load:()=>import('./session.js')
};
