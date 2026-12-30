import {captions} from '../../shared/scene.js';

export const {resources,label}=captions();

// Centered artwork for the catalog, controls and in-flight sprite cache.
export const ship=`<g stroke-linejoin="round">
  <path d="M46 0-42-38-26-9-37 0-26 9-42 38Z" fill="#f6ffff" stroke="#101533" stroke-width="6"/>
  <path d="M46 0-42 38-26 9-37 0" fill="#05d9d1"/>
  <path d="M46 0-42 38-12 15" fill="#05809f"/>
  <path d="M-42-38-10-14 37-4M-26-9-37 0 33 0" fill="#9dfff7"/>
  <path d="M-42-38-26-9 28-2-13-16-27-18M-42 38-26 9 28 2-12 15-26 17" fill="#193964"/>
  <path d="M-8-9 23 0-8 9-20 0Z" fill="#15224a" stroke="#111733" stroke-width="2"/>
  <path d="M-7-6 16 0-7 5-13 0Z" fill="#267dda"/>
  <path d="M-7-6 16 0-12-1Z" fill="#a1ffff"/>
  <path d="M-36 0-26-5-26 5Z" fill="#fff"/>
</g>`;

export const coin=`<g>
  <circle r="47" fill="#ef841b" stroke="#5b254a" stroke-width="5"/>
  <circle cy="-3" r="40" fill="#ffc526" stroke="#fff297" stroke-width="6"/>
  <circle cy="-2" r="33" fill="#f29a16"/>
  <path d="M0-31 9-13 30-10 15 5 19 25 0 15-19 25-15 5-30-10-9-13Z" fill="#fffaab"/>
  <path d="M0-31V0L-30-10-9-13Z" fill="#fff"/>
</g>`;

export const saw=`<g>
  <circle r="33" fill="#ef305b"/>
  ${Array.from({length:12},(_,i)=>`<path transform="rotate(${30*i})" d="M-12-28-3-46 6-30" fill="#ff4b65" stroke="#ff9886" stroke-width="4"/>`).join('')}
  <circle r="27" fill="#472052" stroke="#ff6a75" stroke-width="4"/>
  <circle r="15" fill="#fa2554"/>
  <circle r="8" fill="#ffebbc"/>
</g>`;

export const place=(art,x,y,size,angle=0)=>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size/100})">${art}</g>`;

const trail='M-10 130 42 78 106 142 148 100';
const coverSvg=`<svg viewBox="0 0 320 200" aria-hidden="true">
  <defs>
    <linearGradient id="prism-sky" x2="0" y2="1">
      <stop stop-color="#191957"/><stop offset=".44" stop-color="#6b35bf"/>
      <stop offset=".74" stop-color="#fb78ae"/><stop offset="1" stop-color="#ffc28a"/>
    </linearGradient>
    <linearGradient id="prism-sun" x2="0" y2="1">
      <stop stop-color="#ffda82"/><stop offset="1" stop-color="#ff4387"/>
    </linearGradient>
    <radialGradient id="prism-glow"><stop stop-color="#ff623f"/><stop offset="1" stop-color="#ff528b" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="320" height="200" fill="url(#prism-sky)"/>
  <circle cx="218" cy="118" r="101" fill="url(#prism-glow)"/>
  <path d="M160 107a59 59 0 0 1 116 0ZM159 111h118v10H159zm1 15h116v8H160zm5 14h106v5H165zm9 11h88v4h-88z" fill="url(#prism-sun)"/>
  <path fill="#8241b4" d="M0 129 44 89 64 118 82 107 110 146 144 125 176 139 203 120 229 139 252 112 265 119 296 85 320 123V200H0"/>
  <path fill="#483095" d="M0 127 28 106 63 139 82 131 120 172 161 131 205 155 235 137 263 154 320 93V200H0"/>
  ${[[31,88,7],[52,43,12],[98,78,5],[87,55,6],[175,42,10],[191,58,4],[216,22,5],[265,63,12],[291,77,4],[134,169,7]].map(([x,y,s])=>
    place('<path d="M0-50 9-9 50 0 9 9 0 50-9 9-50 0-9-9Z" fill="#fff9eb"/>',x,y,s)).join('')}
  <path d="M-4 81 36 24 70 38 90 17 129 64 177 6 200 19 224-4H-4ZM256-4 302 58 324 39V-4Z
    M-4 165 48 114 111 185 155 169 173 180 229 123 265 179 324 109V204H-4Z" fill="#171747" stroke="#d38bff" stroke-width="5"/>
  <path fill="#5336aa" d="M0 71 36 20 0 36M70 34 90 13 84 0M129 59 176 3 137 20M262 0 302 53 293 17
    M0 168 48 118 33 171 0 200M111 189 155 173 134 200M176 182 229 128 202 189 174 200M268 180 320 118 320 149"/>
  <path fill="#342177" d="M37 19 66 33 51 0M96 20 129 59 120 0M302 53 320 37 303 14
    M48 118 111 189 102 200 65 170M229 128 265 184 233 169M291 200 320 155V200"/>
  <g fill="none" stroke-linejoin="round">
    <path d="${trail}" stroke="#00ffdc" stroke-opacity=".24" stroke-width="25"/>
    <path d="${trail}" stroke="#0fffd4" stroke-width="13"/>
    <path d="${trail}" stroke="white" stroke-width="5"/>
  </g>
  ${place(saw,273,136,50)}
  ${place(coin,206,42,34)}
  ${place(ship,148,100,120,-45)}
</svg>`;

export const prism={
  id:'prism',genre:'arcade',resources,coverSvg,
  title:label('Політ призми','Prism Flight'),
  description:label('Лети зигзагом між кристалами, оминай пилки й збирай золоті монети.',
    'Zigzag between crystals, dodge spinning saws and collect gold coins.'),
  keywords:['wave','хвиля','зигзаг','zigzag'],
  load:()=>import('./session.js')
};
