import {captions,stamp} from '../../shared/scene.js';
import {vector} from './art.js';

export const {resources,label}=captions();

const coverSvg=`<svg viewBox="0 0 320 200" aria-hidden="true">
  <defs>
    <linearGradient id="paws-sky" x2=".3" y2="1">
      <stop stop-color="#212560"/><stop offset=".62" stop-color="#6350c3"/><stop offset="1" stop-color="#fd8c9c"/>
    </linearGradient>
    <linearGradient id="paws-planet" x2=".8" y2=".8">
      <stop stop-color="#fff6af"/><stop offset=".6" stop-color="#ff997a"/><stop offset="1" stop-color="#e1579e"/>
    </linearGradient>
  </defs>
  <rect width="320" height="200" fill="url(#paws-sky)"/>
  <path d="M0 187L281 0H318L0 198M0 100L171 0H185L0 103" fill="#74ecff24"/>
  <g transform="translate(49 45) rotate(-25)">
    <circle r="31" fill="url(#paws-planet)"/>
    <path d="M-24 -10Q16 -18 29 -7M-27 8Q0 1 24 7" fill="none" stroke="#ffce89" stroke-width="4"/>
    <path d="M-31 -8C-120 5 112 17 31 -8C135 10 -143 18 -31 -8" fill="#fff3bc" stroke="#fff3bc" stroke-width="2"/>
  </g>
  ${[[16,94,10],[91,26,12],[106,80,7],[114,155,22],[206,16,10],[230,126,20],[292,96,10],[58,132,19],[255,70,8],[213,176,10]].map(([x,y,s])=>stamp(vector('spark'),x,y,s)).join('')}
  <path d="M0 145Q10 129 40 153Q75 141 94 175Q154 173 185 195Q230 153 254 165Q265 119 320 125V200H0" fill="#ffc3d9"/>
  <path d="M0 167Q53 151 89 200H0M217 200Q259 154 285 171Q296 147 320 145V200" fill="#ab7ed3"/>
  <g transform="translate(26 170) scale(1.09)">${vector('plain')}</g>
  <g transform="translate(243 110) scale(.86)">${vector('plain')}</g>
  <g transform="translate(269 83) scale(.34 .28)">${vector('spring')}</g>
  <path d="M71 161Q98 104 134 100L125 127L148 138Q110 135 71 161" fill="#76ffdf"/>
  ${stamp(vector('cat'),162,93,147,12)}
  ${stamp(vector('crystal'),247,49,44,14)}
</svg>`;

export const starpaws={
  id:'starpaws',genre:'arcade',resources,coverSvg,
  title:label('Лапи до зірок','Starpaws'),
  description:label('Стрибай між островами й дістанься до позначки висоти.','Bounce between islands and reach the target height.'),
  load:()=>import('./session.js')
};
