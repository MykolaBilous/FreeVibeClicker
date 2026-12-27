import {captions} from '../../shared/scene.js';

export const {resources,label}=captions();
export const ember={
  id:'ember',genre:'arcade',resources,cover:'games/ember/cover.webp',
  keywords:['рогалик','роуглайк','роглайк','roguelike','roguelite','арбалет','орда','survival','horde','виживання'],
  title:label('Варта жарини','Ember Watch'),
  alt:label('Мисливець в смарагдовому плащі з арбалетом серед орди нежиті','A hunter in an emerald cloak facing the undead with a crossbow'),
  description:label('Здолай орду. Прокачай два види зброї до III рангу й обери картку злиття.','Defeat the horde. Raise two different weapons to rank III and choose their fusion.'),
  load:()=>import('./session.js')
};
