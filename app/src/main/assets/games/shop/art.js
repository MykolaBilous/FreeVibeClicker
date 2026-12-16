// Pixel bounds in products.webp, indexed by the stable item IDs in saves.
const atlas = [
  null,
  [8,84,239,237], [262,63,178,269], [463,65,195,274], [672,79,196,250],
  [904,57,151,282], [1086,50,203,284], [1301,87,225,234],
  [33,365,166,295], [235,394,207,251], [465,381,172,279], [658,392,216,256],
  [879,388,200,262], [1097,385,185,268], [1301,420,221,208],
  [33,693,153,300], [218,727,199,257], [425,702,222,283], [646,702,218,278],
  [870,707,185,279], [1056,744,241,222], [1297,742,237,212]
];

// Fit each crop to one shelf slot. Keep the sprite viewport tight so that
// every shape squashes from its base and no neighboring pixels show.
function spriteSize(id) {
  const [,,w,h]=atlas[id];
  const scale=Math.min(45/w,73/h);
  return {width:w*scale,height:h*scale};
}

export function product(id) {
  const {width,height}=spriteSize(id);
  return `<svg viewBox="${atlas[id].join(' ')}" width="${width}" height="${height}"
    overflow="hidden" preserveAspectRatio="none" aria-hidden="true">
    <image href="games/shop/products.webp" width="1536" height="1024"/>
  </svg>`;
}

const sign = [1,1,1,2,5,2,6,3,6,4,4,4].map((id,i) => {
  const x=35+i%6*55+(i%6>=3?15:0);
  const y=(i<6 ? 121 : 204)-spriteSize(id).height;
  return `<g transform="translate(${x} ${y})">${product(id)}</g>`;
}).join('');
export const coverSvg = `<svg viewBox="0 0 400 250" aria-hidden="true">
  <rect x="17" y="33" width="366" height="193" rx="15" fill="#ae5c36"/>
  <path fill="#673628" stroke="#f6b35d" stroke-width="9" d="M24 44h352v169H24zM200 44v169M24 128h352"/>
  ${sign}
  <path d="M8 43L28 14h344l20 29v10H8z" fill="#fff4ce"/>
  ${Array.from({length:6},(_,i)=>'<path fill="#ee5755" d="M'+(28+58*i)+' 14h29l'+(i*3-12)+' 29q-16 29-32 0z"/>').join('')}
</svg>`;
