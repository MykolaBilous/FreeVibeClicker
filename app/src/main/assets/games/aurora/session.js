import {canvasSession} from '../../shared/canvas-session.js';
import {sizeRange,lastOpenLevel} from '../../shared/campaign.js';
import {aurora,label} from './catalog.js';
import {LEVELS,baseSeed,createGame,validGame} from './model.js';
import {view} from './view.js';
import {controls,icon,hammer} from './guide.js';

// The builder selects a mission. A campaign mission always uses its fixed
// seed, while record rounds and custom deals can vary the opening board.
const range=sizeRange(LEVELS.map((_,i)=>i+1),lastOpenLevel);
const total=goals=>Object.values(goals).reduce((sum,count)=>sum+count,0);
const cost=s=>s.moves+s.hints;
const limit=s=>Math.floor(s.limit*.8);
const model={
  range,baseSeed,generator:1,
  create(size,seed){
    return {...createGame(size,seed),size,generator:1,hints:0};
  },
  canResume:s=>s.level===s.size && Number.isSafeInteger(s.hints) && s.hints>=0 && validGame(s),
  progress(s){
    const all=total(LEVELS[s.level-1].goals);
    return [all-total(s.goals),all];
  },
  lost:s=>s.status==='lost',
  cost,limit,score:s=>cost(s)<=limit(s) ? 3 : cost(s)<s.limit ? 2 : 1
};

export const createSession=context=>canvasSession(context,{
  ...aurora,model,view:options=>view({...options,pause:context.pause}),controls,
  sizeLabel:label('Завдання','Mission'),
  goal:label('Зібрано','Collected'),
  icon:'M4 9l4-5h8l4 5-8 11zM4 9h16M9 9l3 11 3-11-3-5z',
  rating:label('Ходи й підказки','Moves + hints'),
  actions:`<button type="button" id="aurora-town">${icon(10,'town')}<span>${label('Долина','Valley')}</span><b></b></button>
    <button type="button" id="aurora-hammer" aria-pressed="false">${icon(12,'tool')}<span>${hammer}</span><b></b></button>`,
  win:label('Долина сяє!','The valley shines!'),
  loss:label('Ходи закінчилися','Out of moves')
});
