import {scene,sparks} from '../../shared/scene.js';
export const colors=['#ff6079','#ffa735','#ffe251','#36e6cc','#918aff'];
export function brick(i) {
  return `<rect y="28" width="100" height="44" rx="10" fill="${colors[i]}"/>
  <path fill="#fff" opacity=".58" d="M6 43Q5 33 14 33H90L84 38H16Z"/>
  <path fill="#1e0e54" opacity=".35" d="M0 58Q6 64 13 64H86Q99 64 100 56V63Q100 72 90 72H10Q0 72 0 63Z"/>`;
}
export const ship='<path fill="#4ddfff" stroke="#163581" stroke-width="2" d="M1 56 10 42H90L99 56 86 61H14Z"/><path fill="white" d="M9 51 14 44H86L91 51Z"/><path fill="#5542ba" d="M34 44H66L60 58H40Z"/><path fill="#ffdb6a" d="M43 48H57L54 54H46Z"/>';
export const coverSvg=scene('orbit','#0e1245','#653c9e',`
  <circle cx="396" cy="223" r="118" fill="#cc5bc2" opacity=".48"/>
  <ellipse cx="395" cy="235" rx="175" ry="32" transform="rotate(-28 395 235)" fill="none" stroke="#ffa7cc" stroke-width="13" opacity=".66"/>
  ${sparks}
  <g transform="translate(75 8) rotate(-6 160 90) scale(.65)">
  ${Array.from({length:15},(_,i)=>[7,11,12,13].includes(i)?'':`<g transform="translate(${i%5*105} ${Math.floor(i/5)*50})">${brick((i+Math.floor(i/5))%5)}</g>`).join('')}
  </g><path fill="#77edff" d="M180 242 254 131 274 148Z"/><circle cx="265" cy="139" r="29" fill="#69f4ff" opacity=".38"/><circle cx="265" cy="139" r="18" fill="#fffbea"/>
  <g transform="translate(106 161) scale(1.65)">${ship}</g>`);
