import {scene,stamp,sparks} from '../../shared/scene.js';

const eyes = '<g fill="#162b55"><circle cx="40" cy="48" r="4"/><circle cx="60" cy="48" r="4"/></g><path d="M45 56q5 6 10 0" stroke="#162b55" fill="none" stroke-width="3" stroke-linecap="round"/>';
const shapes = [
  'M5 25 26 40Q54 3 93 49 57 97 26 60L5 76 10 50Z',
  'M50 5 63 33 96 39 73 61 79 94 50 77 20 94 27 61 4 39 37 33Z',
  'M16 55C16 0 84 0 84 55Q98 72 86 84L71 73Q61 98 50 75Q37 98 29 73L14 84Q2 72 16 55',
  'M25 41 10 36 4 12 19 24 29 10 31 32Q50 21 69 32L71 10 81 24 96 12 90 36 75 41Q91 52 74 68L85 86 61 74H39L15 86 26 68Q9 52 25 41',
  'M36 27Q26 2 50 4Q74 2 64 27L86 17 93 31 75 46 93 68 80 81 65 72 50 95 35 72 20 81 7 68 25 46 7 31 14 17Z',
  'M7 56Q4 13 50 9Q96 13 93 56L82 60Q96 80 77 88L68 60Q55 100 49 64Q34 106 28 60L16 88Q3 75 15 60Z',
  'M25 81 6 43Q3 22 21 27Q24 8 39 16Q50 1 61 16Q76 8 79 27Q97 22 94 43L75 81 61 77 65 91H35L39 77Z',
  'M8 61Q12 35 37 29L39 7 63 27Q84 29 81 52L97 39 94 75 76 66Q32 96 8 61',
  'M50 4 57 17 77 9 77 24 94 28 86 44 99 56 82 64 83 83 64 79 50 96 35 79 17 83 18 64 1 56 14 44 6 28 23 24 23 9 43 17Z',
  'M25 14Q50 3 75 14L95 43 61 80 50 96 39 80 5 43Z'
];
const colors=['#ff9138','#ff6680','#bc85ff','#ff574d','#7bd74d','#49d7ec','#ff95c5','#579cff','#ffd23f','#56ebbc'];
export function face(i) {
  const color=colors[(i+(i>=10?5:0))%10];
  return `<path d="${shapes[i%10]}" fill="${color}" stroke="#203c5c" stroke-width="3" stroke-linejoin="round"/>
  <path d="M38 33Q47 26 58 30" stroke="white" opacity=".5" stroke-width="5" fill="none" stroke-linecap="round"/>
  ${eyes}${i>=10 ? '<path fill="#273762" d="M30 42h40l-4 12H54l-4-8-4 8H34Z"/><path stroke="white" d="m34 47 4-3m18 4 5-4"/>' : ''}`;
}

export function card(i) {
  return `<rect x="3" y="5" width="94" height="94" rx="17" fill="#081944" opacity=".55"/>
    <rect x="4" y="3" width="92" height="91" rx="16" fill="${i<0?'#317dcc':'#fff9dc'}" stroke="#d6ffff" stroke-width="3"/>
    ${i<0 ? '<rect x="10" y="9" width="80" height="79" rx="11" fill="#2153a3" stroke="#52bdeb" stroke-width="2"/><path fill="none" stroke="#88eaff" stroke-linecap="round" stroke-width="5" d="M21 57Q34 62 42 44T71 32Q54 26 53 43T78 56M26 69Q37 73 50 66T74 69"/><circle cx="30" cy="31" r="5" fill="#fff"/>' : stamp(face(i),50,48,85)}`;
}

export const coverSvg=scene('reef','#56e8dc','#103374',`
  <path fill="#fff" opacity=".14" d="M170 0h70L40 300H0ZM260 0h25l-41 300H100Z"/>
  ${sparks}
  <path fill="#102464" d="M0 192Q70 289 180 263T480 196V300H0"/>
  <path d="M75 300Q40 253 41 208M49 251Q80 235 69 208M432 300Q411 245 442 179M425 248Q457 251 465 224" stroke="#fa7980" stroke-width="14" stroke-linecap="round" fill="none"/>
  ${stamp(card(1),132,155,143,-17)}${stamp(card(1),347,155,143,17)}${stamp(card(-1),240,139,163,0)}
  ${stamp(face(0),240,222,93,-8)}
  <g fill="none" stroke="#bcffff" stroke-width="3"><circle cx="83" cy="59" r="10"/><circle cx="63" cy="82" r="5"/><circle cx="399" cy="68" r="13"/></g>`);
