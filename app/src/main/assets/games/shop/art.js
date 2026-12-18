// Pixel bounds within each sheet, indexed by the stable item IDs in saves.
export const atlas = [
  null,
  [8,84,239,237], [262,63,178,269], [463,65,195,274], [672,79,196,250],
  [904,57,151,282], [1086,50,203,284], [1301,87,225,234],
  [33,365,166,295], [235,394,207,251], [465,381,172,279], [658,392,216,256],
  [879,388,200,262], [1097,385,185,268], [1301,420,221,208],
  [33,693,153,300], [218,727,199,257], [425,702,222,283], [646,702,218,278],
  [870,707,185,279], [1056,744,241,222], [1297,742,237,212],
  // groceries.webp
  [14,6,132,148], [167,6,145,148], [343,6,113,148], [486,17,148,125],
  [20,166,120,148], [166,169,148,141], [330,166,140,148], [527,166,66,148],
  [13,326,133,148], [171,326,137,148], [358,326,84,148], [486,339,148,121],
  [13,486,133,148], [166,507,148,106], [332,486,136,148], [486,498,148,124],
  // market-goods.webp
  [21,6,118,148], [182,6,116,148], [333,6,134,148], [509,6,102,148],
  [25,166,110,148], [169,166,142,148], [326,172,148,136], [486,167,148,146],
  [11,326,137,148], [181,326,118,148], [327,326,145,148], [486,332,148,136],
  [6,490,148,140], [209,486,62,148], [326,488,148,143], [487,486,146,148]
];

export const sheets = [
  {last:21,file:'products.webp',width:1536,height:1024},
  {last:37,file:'groceries.webp',width:640,height:640},
  {last:53,file:'market-goods.webp',width:640,height:640}
];

// Fit each crop to one shelf slot. Keep the sprite viewport tight so that
// every shape squashes from its base and no neighboring pixels show.
export function spriteSize(id) {
  const [,,w,h]=atlas[id];
  const scale=Math.min(45/w,73/h);
  return {width:w*scale,height:h*scale};
}

export function sheetIndexFor(id) {
  return id<=21 ? 0 : id<=37 ? 1 : 2;
}

let cachedSheets;
const listeners = new Set();

function makeDimmed(img, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width >> 1);
  canvas.height = Math.max(1, height >> 1);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = 'rgba(28, 12, 4, 0.5)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

// Load each sprite sheet once per app session and pre-bake a dimmed copy for
// back-row stock so rendering never touches per-sprite CSS/Canvas filters.
export function loadSheets(onLoad) {
  if (!cachedSheets) {
    cachedSheets = sheets.map(spec => {
      const img = new Image();
      const entry = {img, dim: null, ready: false};
      img.decoding = 'async';
      img.onload = () => {
        entry.dim = makeDimmed(img, spec.width, spec.height);
        entry.ready = true;
        for (const fn of listeners) fn();
      };
      img.src = 'games/shop/' + spec.file;
      return entry;
    });
  }
  if (onLoad) listeners.add(onLoad);
  return {
    sheets: cachedSheets,
    dispose() { if (onLoad) listeners.delete(onLoad); }
  };
}

export function product(id) {
  const {width,height}=spriteSize(id);
  const sheet=sheets[sheetIndexFor(id)];
  return `<svg viewBox="${atlas[id].join(' ')}" width="${width}" height="${height}"
    overflow="hidden" preserveAspectRatio="none" aria-hidden="true">
    <image href="games/shop/${sheet.file}" width="${sheet.width}" height="${sheet.height}"/>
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
