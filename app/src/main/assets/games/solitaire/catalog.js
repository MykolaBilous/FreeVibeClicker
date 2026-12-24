import {captions} from '../../shared/scene.js';

export const {resources,label}=captions();
export const suits=[
  'M50 2C42 16 5 36 5 60C5 84 34 89 45 68Q45 84 31 96H69Q55 84 55 68C66 89 95 84 95 60C95 36 58 16 50 2Z',
  'M50 95C39 80 3 57 3 32C3 4 37 -2 50 21C63 -2 97 4 97 32C97 57 61 80 50 95Z',
  'M42 44A23 23 0 1 1 58 44A23 23 0 1 1 55 69Q55 83 69 96H31Q45 83 45 69A23 23 0 1 1 42 44Z',
  'M50 1L90 50 50 99 10 50Z'
];
export const ink=['#142c48','#ce2041'];
export function symbol(i,x,y,w,color=ink[i%2]){
  return `<path d="${suits[i]}" transform="translate(${x-w/2} ${y-w/2}) scale(${w/100})" fill="${color}"/>`;
}
export function cardSvg(rank,suit){
  return `<rect x="-36" y="-48" width="72" height="100" rx="8" fill="#041930" opacity=".3"/>
    <rect x="-36" y="-50" width="72" height="98" rx="8" fill="#fffcf0" stroke="#c4b697" stroke-width="1.5"/>
    <text x="-30" y="-24" font-family="Arial,sans-serif" font-size="26" font-weight="bold" fill="${ink[suit%2]}">${rank}</text>
    ${symbol(suit,-20,-11,15)}${symbol(suit,5,15,39)}`;
}

function cover(id,light,dark,fan){
  const star='<path d="M0 -13Q1 -1 10 0Q1 1 0 13Q-1 1 -10 0Q-1 -1 0 -13" fill="#fff7b5"/>';
  const web=Array.from({length:10},(_,i)=>`<path transform="rotate(${36*i})" d="M0 0V-200M0-41Q8-31 24-33M0-75Q17-55 44-61M0-113Q26-83 66-91M0-154Q37-113 91-125"/>`).join('');
  const spider=`<g transform="translate(72 91)" stroke="#ffcf71" fill="none">
    <g opacity=".38" stroke-width="2">${web}</g>
    <path d="M-18-7L-33-23 -30-44M-18-2L-40-8 -49-23M-17 4L-39 12 -44 32M-14 12L-26 27 -21 45M18-7L33-23 30-44M18-2L40-8 49-23M17 4L39 12 44 32M14 12L26 27 21 45" stroke-width="6" stroke-linecap="round"/>
    <ellipse cy="-6" rx="21" ry="25" fill="#401f5c" stroke-width="4"/>${symbol(0,0,-8,26,'#ffd371')}
    <circle cy="19" r="12" fill="#401f5c" stroke-width="3"/></g>`;
  const key=`<g transform="translate(58 121) rotate(30)" stroke="#8b531f" stroke-width="3">
    <path d="M-8-48H8V52H-30V39H-19V29H-31V17H-8Z" fill="#ffbf40"/>
    <circle cy="-46" r="29" fill="#ffda6c"/><circle cy="-46" r="19" fill="#124588" stroke="#ffeab4"/>${symbol(3,0,-46,26,'#fff4bd')}</g>`;
  return `<svg viewBox="0 0 320 200" role="presentation" aria-hidden="true">
    <defs><radialGradient id="felt-${id}" cy="42%" r="72%"><stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></radialGradient></defs>
    <rect width="320" height="200" fill="url(#felt-${id})"/>
    ${id==='spider' ? spider : id==='freecell' ? key : symbol(0,160,115,284,'#ffffff18')}
    <g transform="translate(${id==='klondike' ? 160 : 194} 102)">
      ${fan.map(([rank,suit],i)=>`<g transform="rotate(${(i-(fan.length-1)/2)*20} 0 114) scale(1.35)">${cardSvg(rank,suit)}</g>`).join('')}
    </g>
    ${[[24,31],[106,18],[287,140],[127,180],[37,154]].map(([x,y],i)=>`<g transform="translate(${x} ${y}) scale(${i%2 ? .65 : 1})">${star}</g>`).join('')}
  </svg>`;
}
function game(id,title,description,keywords,...art){
  const entry={id,title,description,keywords,resources,genre:'cards',coverSvg:cover(id,...art),
    async load(){
      const {session}=await import('./session.js');
      return {createSession:context=>session(context,entry)};
    }};
  return entry;
}
const solitaire=['пасіанс','пасьянс','солітер','саолітер','solitaire','карти'];
export const cardGames=[
  game('klondike',label('Косинка','Klondike Solitaire'),
    label('Збери чотири масті від туза до короля. У стовпчиках чергуй червоне й чорне.',
      'Build each suit from ace to king. Alternate red and black in the columns.'),
    [...solitaire,'клондайк','косынка'],'#2ab58e','#023f40',[['K',0],['Q',1],['J',2],['A',3]]),
  game('spider',label('Павук','Spider Solitaire'),
    label('Склади вісім рядів від короля до туза. У кожному ряду має бути одна масть.',
      'Complete eight runs from king to ace, each in a single suit.'),
    [...solitaire,'паук'],'#9264cc','#291249',[['9',0],['8',0],['7',0]]),
  game('freecell',label('Вільна комірка','FreeCell'),
    label('Відкладай карти у вільні комірки й збери масті від туза до короля.',
      'Use free cells to set cards aside and build each suit from ace to king.'),
    [...solitaire,'вільна клітинка','free cell'],'#45b7d7','#092c70',[['A',1],['A',2],['A',3]])
];
