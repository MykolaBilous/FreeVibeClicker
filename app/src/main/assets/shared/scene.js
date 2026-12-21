export const scene = (id,top,bottom,art) => `<svg class="scene" viewBox="0 0 480 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs><linearGradient id="${id}-sky" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>
  <rect width="480" height="300" fill="url(#${id}-sky)"/>${art}</svg>`;
export const stamp = (svg,x,y,size,angle=0) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size/100}) translate(-50 -50)">${svg}</g>`;
export const sparks = Array.from({length:38},(_,i)=>
  `<path fill="#fff" opacity="${0.35+i%5/8}" transform="translate(${i*137%480} ${i*i*17%300}) scale(${0.4+i%4/4})" d="M0-6 1-1 5 0 1 1 0 6-1 1-5 0-1-1Z"/>`).join('');

// Keep each caption and its translation together while using the shell's
// source-text localization for both catalog cards and controls.
export function captions() {
  const resources = {
    'Продовжити збережену гру':'Resume saved game','Сід: {seed}':'Seed: {seed}',
    'Створити нову гру':'Create new game','Створити нову гру?':'Create a new game?',
    'Три зірки':'Three stars','Правила':'Rules','Поради':'Tips'
  };
  return {resources, label(uk,en){ resources[uk]=en; return uk; }};
}
