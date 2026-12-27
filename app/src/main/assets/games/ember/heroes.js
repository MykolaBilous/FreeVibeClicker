import {currentStage} from '../../shared/campaign.js';
import {maps} from './terrain.js';

export const heroes=[
  {id:'hunter',level:1,weapon:'bolt'},
  {id:'dancer',level:4,weapon:'sickle'},
  {id:'monk',level:9,weapon:'nova'},
  {id:'storm',level:16,weapon:'chain'},
  {id:'smith',level:26,weapon:'meteor'},
  {id:'queen',level:40,weapon:'frostRay'}
];
export const heroById=new Map(heroes.map(h=>[h.id,h]));
export function availableHero(id,completed){
  const stage=currentStage(Number.isSafeInteger(completed) && completed>0 ? completed : 0);
  return heroById.get(id)?.level<=stage;
}

// Introduce a new hero on their unlock stage, then rotate through the
// available party. Shift the locations each circuit to vary the pairings.
export function assignment(stage){
  const last=heroes.filter(h=>stage>=h.level).length-1;
  const offset=stage-heroes[last].level;
  const hero=heroes[(last+offset)%(last+1)].id;
  const map=maps[(stage-1+Math.floor((stage-1)/maps.length))%maps.length];
  return {hero,map};
}

export function freeOptions(options,completed){
  return {
    hero:availableHero(options?.hero,completed) ? options.hero : heroes[0].id,
    map:maps.includes(options?.map) ? options.map : maps[0]
  };
}
