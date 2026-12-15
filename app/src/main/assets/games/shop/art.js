// Each product uses the same 64-unit drawing on the sign and in the shop.
const drawings = [
  '',
  '<circle cx="32" cy="34" r="27" fill="#d57a32"/><circle cx="32" cy="31" r="25" fill="#ff7098"/><circle cx="32" cy="32" r="9" fill="#753c29"/><path d="M13 25l6-5m24 2 4 6M22 46l6 3m12-5 6-4M29 13h5" stroke="#ffefaa" stroke-width="4"/>',
  '<path fill="#4fa1d4" d="M14 21l9-13h23l5 13v37H14z"/><path fill="#fff9de" d="M14 21h26v37H14zM22 4h24v6H22z"/><path fill="#60c5ee" d="M14 45q6-6 13 0t13 0v13H14z"/><path fill="#338cc5" d="M27 25q-13 16 0 16t0-16"/>',
  '<path fill="#e49432" d="M12 30h40L32 61z"/><path stroke="#ffde83" stroke-width="3" d="M20 36l14 16m10-16L30 52"/><path fill="#72d999" d="M11 27a21 21 0 0 1 42 0q9 15-8 10-5 13-13 0-10 6-13-1-17 5-8-9"/><path stroke="#d7ffa7" stroke-width="5" d="M19 21q2-6 9-7"/>',
  '<path fill="#bb3755" d="M12 26q0-10 20-10t20 10v26q0 7-9 7H21q-9 0-9-7z"/><rect x="10" y="10" width="44" height="12" rx="4" fill="#ffce46"/><path fill="#ffefcc" d="M12 30h40v20H12z"/><path fill="#ea3554" d="M32 36c-11-9-17 3 0 12 17-9 11-21 0-12"/>',
  '<path fill="#ee9736" d="M25 6h14v14l11 11v23q0 5-7 5H21q-7 0-7-5V31l11-11z"/><rect x="22" y="3" width="20" height="10" rx="3" fill="#51984d"/><circle fill="#fff2c5" cx="32" cy="41" r="13"/><circle fill="#ffbc21" cx="32" cy="41" r="10"/><path stroke="white" d="M22 41h20M32 31v20M25 34l14 14M25 48l14-14"/>',
  '<path fill="#a47ade" d="M10 32h44l-6 26H16z"/><path stroke="#7045ab" stroke-width="4" d="M21 38l2 15m9-15v15m11-15-2 15"/><path fill="#ffedd4" d="M11 35q-9-6 3-12-2-10 15-11 15-1 17 7 9 1 6 7 12 11-7 10z"/><circle cx="32" cy="10" r="7" fill="#e84b49"/>',
  '<circle cx="32" cy="33" r="26" fill="#ffc565"/><path fill="#7b422e" d="M17 20h9v9h-9zm22-3h7v7h-7zm-9 16h9v8h-9zm13 9h6v6h-6zm-25 0h7v7h-7z"/>',
  '<rect x="27" y="39" width="10" height="23" rx="5" fill="#ffcf97"/><rect x="13" y="3" width="38" height="45" rx="14" fill="#db3943"/><path fill="#ff8562" d="M13 24v-3a19 18 0 0 1 38 0v3z"/><path stroke="#ffdcc7" stroke-width="5" d="M22 21v-4l4-5"/>',
  '<path fill="#56d4ca" d="M8 24L2 10h60L56 24l6 35H2z"/><path fill="#176f80" d="M4 16h56M5 53h54" stroke="#176f80" stroke-width="4"/><path fill="#fff3ad" d="M32 18l5 10 12 2-9 8 2 11-10-6-10 6 2-11-9-8 12-2z"/>'
];
const svg = (box, body) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box+'" preserveAspectRatio="xMidYMax meet" stroke-linecap="round" aria-hidden="true">'+body+'</svg>';
export const product = id => svg('0 0 64 64',drawings[id]);
const sign = [1,1,1,2,5,2,6,3,6,4,4,4].map((id,i) =>
  '<g transform="translate('+(30+i%6*55+(i%6>=3?15:0))+' '+(65+Math.floor(i/6)*82)+') scale(.87)">'+drawings[id]+'</g>').join('');
export const coverSvg = svg('0 0 400 250',`
  <rect x="17" y="33" width="366" height="193" rx="15" fill="#ae5c36"/>
  <path fill="#673628" stroke="#f6b35d" stroke-width="9" d="M24 44h352v169H24zM200 44v169M24 128h352"/>
  ${sign}
  <path d="M8 43L28 14h344l20 29v10H8z" fill="#fff4ce"/>
  ${Array.from({length:6},(_,i)=>'<path fill="#ee5755" d="M'+(28+58*i)+' 14h29l'+(i*3-12)+' 29q-16 29-32 0z"/>').join('')}
`);
