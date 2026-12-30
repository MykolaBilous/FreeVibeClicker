import {captions} from '../../shared/scene.js';

export const {resources,label}=captions();

const coverSvg=`<svg viewBox="0 0 320 200" aria-hidden="true">
  <defs>
    <linearGradient id="tide-sky" x2="0" y2="1">
      <stop stop-color="#48bbf4"/><stop offset=".56" stop-color="#a6f4f6"/>
      <stop offset=".9" stop-color="#ffdf98"/><stop offset="1" stop-color="#ffad6d"/>
    </linearGradient>
    <linearGradient id="tide-sea" x2=".15" y2="1">
      <stop stop-color="#53f9dd"/><stop offset=".48" stop-color="#0fbfd2"/><stop offset="1" stop-color="#1062b6"/>
    </linearGradient>
    <linearGradient id="tide-sail" x1=".3" x2=".63" y2="1">
      <stop stop-color="#fff09f"/><stop offset=".35" stop-color="#fffef1"/>
      <stop offset=".8" stop-color="#ffefbd"/><stop offset="1" stop-color="#f3ad67"/>
    </linearGradient>
    <linearGradient id="tide-wood" x2=".2" y2="1">
      <stop stop-color="#ffb347"/><stop offset=".6" stop-color="#c35036"/><stop offset="1" stop-color="#63274a"/>
    </linearGradient>
  </defs>
  <path fill="url(#tide-sky)" d="M0 0H320V116H0z"/>
  <circle cx="79" cy="78" r="50" fill="#fff7ac" opacity=".41"/>
  <circle cx="79" cy="78" r="38" fill="#fffcc6"/>
  <path fill="#fffef2" d="M0 38Q22 23 30 46Q45 43 49 58H0M320 48Q297 39 289 68Q270 59 263 79Q243 74 238 87H320"/>
  <path fill="#56b3bf" d="M320 82L300 88L285 101L258 98L229 116H320M0 79L58 99L93 93L110 116H0"/>
  <path fill="url(#tide-sea)" d="M0 115H320V200H0z"/>
  <g stroke="#23527a" stroke-width="2.5" stroke-linejoin="round">
    <path fill="none" stroke-linecap="round" d="M38 18q6-1 10 5 2-8 10-9M232 41q7 0 12 6 2-9 12-10M211 26q4 0 7 4 1-6 7-7"/>
    <path fill="#fff5ce" d="M28 104L34 66H49L55 104M34 66V54H49V66"/>
    <path fill="#ed4945" d="M31 54L41 45L52 54zM33 74L50 69L52 81L31 87Z"/>
    <path fill="#ffe055" d="M30 66H53M41 54V66"/>
    <path fill="#309685" d="M0 92L19 86L28 98Q36 88 43 97Q57 88 69 103L84 111L0 114"/>
    <path fill="#ffd16b" d="M0 105L35 100L64 107L81 107L92 117L43 121L0 120"/>
  </g>
  <path fill="#fff7c7" d="M0 121L112 117L75 124L133 127L0 126M17 136L80 131L66 136M263 125L320 121L320 124"/>
  <g stroke="#113458" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
    <path stroke-width="2" fill="none" d="M79 142L136 29L206 64L267 120M141 38L204 149M204 64L250 132"/>
    <path fill="#b34931" d="M145 147L132 25L138 25L153 148M204 141L198 51L203 51L211 140"/>
    <path fill="#11dbd8" d="M134 24C115 35 95 4 73 19L86 24L71 35C99 20 108 51 136 38Z"/>
    <path fill="#007ac7" stroke="none" d="M79 32C102 20 109 46 134 32V37C111 49 98 20 79 32"/>
    <path fill="url(#tide-sail)" d="M208 66Q242 83 267 108L217 119Q224 92 208 66"/>
    <path fill="url(#tide-sail)" d="M166 74L212 62Q229 90 218 121L172 132Q183 100 166 74"/>
    <path fill="#00acd7" stroke="none" d="M183 115L218 106L217 117L181 126"/>
    <path fill="url(#tide-sail)" d="M99 59L159 41Q205 82 180 128Q132 121 84 139C105 107 108 83 99 59Z"/>
    <path fill="#ffce80" stroke="none" d="M157 45C181 76 176 101 161 124L179 125Q200 81 157 45"/>
    <path fill="#0086c4" stroke="none" d="M101 111Q141 96 186 103L183 115Q140 109 95 126Z"/>
    <path fill="#ffbe42" stroke-width="2.5" d="M136 60L144 75L161 77L146 85L143 101L135 87L119 84L133 76Z"/>
    <path fill="#f58c37" d="M91 60L166 39M162 73L217 60M230 135L279 111"/>
    <path fill="url(#tide-wood)" d="M77 132L120 134L130 144Q197 147 264 116Q257 151 222 171L116 178Q92 164 77 132Z"/>
    <path stroke="#ffe278" stroke-width="5" fill="none" d="M88 139L117 141L127 150Q196 154 257 125"/>
    <path stroke="#7a2c2a" stroke-width="3" fill="none" d="M107 157Q182 174 241 145"/>
    ${[[114,152],[140,161],[166,160],[192,156],[218,149],[241,139]].map(([x,y])=>
      `<circle cx="${x}" cy="${y}" r="4" fill="#073757" stroke="#ffd477" stroke-width="2.5"/>`).join('')}
  </g>
  <path fill="#076ca7" d="M0 141Q70 155 123 175Q176 184 232 164Q277 138 320 143V200H0"/>
  <path fill="#f4fffa" d="M0 137Q36 129 86 159Q74 148 66 142Q85 139 103 157Q119 153 137 172Q188 181 216 162Q226 147 251 149Q258 124 305 128L286 143Q307 136 320 137V174L120 190L0 161Z"/>
  <path fill="#24eddb" d="M0 145Q36 135 102 174Q84 158 78 152Q99 156 117 174Q128 166 138 181Q195 185 230 162Q243 156 259 159Q269 139 292 135L272 157Q302 143 320 145V185L119 196L0 166Z"/>
  <path fill="#118fc5" d="M0 161Q37 161 77 179L53 163Q112 193 193 187Q252 180 320 151V200H0"/>
  <path fill="#0c5ba1" d="M0 167Q38 204 114 191L97 200H0M185 200Q251 194 285 171L272 184L320 168V200"/>
  <path fill="white" d="M62 151Q36 148 45 140Q53 136 62 151M278 119Q280 105 289 105Q300 112 278 119M254 177L307 156L284 170M30 158L64 170L42 166"/>
  <g fill="#fff"><circle cx="56" cy="132" r="3"/><circle cx="304" cy="116" r="4"/><circle cx="268" cy="131" r="3"/></g>
</svg>`;

export const tide={
  id:'tide',genre:'arcade',resources,coverSvg,
  keywords:['флот','стратегія','захоплення територій','fleet','strategy','conquest','islands'],
  title:label('Острови припливу','Tidebound'),
  description:label('Веди флот від острова до острова, захоплюй маяки й перемагай суперників.',
    'Sail from island to island, capture lighthouses and defeat rival fleets.'),
  load:()=>import('./session.js')
};
