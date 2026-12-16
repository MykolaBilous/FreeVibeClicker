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
  '<path fill="#56d4ca" d="M8 24L2 10h60L56 24l6 35H2z"/><path fill="#176f80" d="M4 16h56M5 53h54" stroke="#176f80" stroke-width="4"/><path fill="#fff3ad" d="M32 18l5 10 12 2-9 8 2 11-10-6-10 6 2-11-9-8 12-2z"/>',
  '<path fill="#ee3759" d="M32 59C22 59-4 20 17 14q15-5 30 0C68 20 42 59 32 59"/><path fill="#93d949" d="M30 12 15 4l5 11-8 9 17-4 5 9 4-10 16 4-10-10 4-10-12 7-5-9z"/><path stroke="#ffe797" stroke-width="4" d="M20 29v2m7 8v2m8 5v2m4-17v2m7-7v2"/>',
  '<rect x="13" y="3" width="38" height="58" rx="3" fill="#572720"/><path fill="#b86c3c" stroke="#e89858" stroke-width="2" d="M17 7h13v12H17zm17 0h13v12H34zM17 23h13v12H17zm17 0h13v12H34z"/><path fill="#f6d89b" d="M11 23l15 8 14-5 13 7v27H11z"/><path fill="#b53986" d="M11 29l15 8 14-5 13 7v21H11z"/><path fill="#fff6e4" d="M32 38l8 9-8 9-8-9z"/>',
  '<path fill="none" stroke="#ffd778" stroke-width="7" d="M42 28q18-7 16 5T42 47"/><path fill="#ffb738" d="M5 22h42v17q0 17-21 17T5 39z"/><ellipse cx="26" cy="22" rx="21" ry="6" fill="#fff9d6"/><ellipse cx="26" cy="22" rx="17" ry="4" fill="#642c25"/><path stroke="#fff8da" stroke-width="4" fill="none" d="M18 11q-5-4 0-8m13 8q-5-4 0-8M5 58h45"/>',
  '<path d="M9 45Q47 47 44 9l9-2Q69 57 16 57Z" fill="#ffcf26"/><path d="M8 44Q37 43 44 13Q42 51 12 50Z" fill="#fff284"/><path d="M47 9l-2-5M8 46l4 5" stroke="#80be49" stroke-width="6"/>',
  '<rect x="5" y="14" width="54" height="40" rx="19" fill="#b98aff"/><rect x="4" y="31" width="56" height="8" rx="4" fill="#fff3cf"/><path stroke="#844bca" stroke-width="4" d="M7 28h50M8 42h48"/><path stroke="#eedaff" stroke-width="4" d="M19 22h14"/>',
  '<path fill="#68c669" d="M32 5 1 44q31 30 62 0Z"/><path fill="#fff5af" d="M32 5 5 39q27 27 54 0Z"/><path fill="#ff5661" d="M32 5 8 36q24 24 48 0Z"/><path stroke="#562034" stroke-width="4" d="M21 35v2m10-13v2m2 12v2m10-6v2"/>',
  '<path fill="#8acf57" d="M34 19Q31 0 59 4Q50 25 34 19"/><circle cx="23" cy="27" r="16" fill="#879eff"/><circle cx="43" cy="36" r="16" fill="#5480e5"/><circle cx="22" cy="44" r="16" fill="#4767ce"/><path stroke="#27376d" stroke-width="5" d="M18 37l7 7m0-7-7 7m23-15 7 6m0-6-7 6"/><path stroke="#d9eaff" stroke-width="4" d="M14 23l5-5"/>',
  '<path fill="#fff0b3" d="M11 29Q0 12 14 12 17-2 29 8 41-4 47 11 63 8 54 28Z"/><path fill="#fffbe3" d="M7 21h50l-7 39H14z"/><path fill="#f04b45" d="M7 21h8l6 39h-7zm14 0h7l1 39h-6zm15 0h7l-2 39h-6zm13 0h8l-7 39h-7z"/>',
  '<path d="M4 29 41 12 60 29V56H4Z" fill="#ffe09c"/><path d="M4 34h56v7H4zm0 14h56v6H4z" fill="#ed7a57"/><path fill="#ffedeb" d="M4 26 42 9 60 26v6H4z"/><circle cx="40" cy="12" r="9" fill="#e32246"/><circle cx="37" cy="9" r="3" fill="#ffa3a1"/>',
  '<path stroke="#ffe4ad" stroke-width="8" d="M32 27v31"/><circle cx="32" cy="24" r="22" fill="#ff78bc"/><path stroke="#fff5db" fill="none" stroke-width="5" d="M30 25c8 0 4-10-3-6-12 7 4 23 15 11C56 10 18-2 14 23q-1 9 6 15"/>',
  '<path stroke="#ffab42" stroke-width="9" fill="none" d="M18 51C47 33 56 9 39 11c-11 1-17 27-25 19S18 1 29 17s26 23 26 12C55 5 31 10 14 30-8 57 46 62 54 43q4-9-3-16"/><path stroke="#fff9db" stroke-width="3" d="M16 15h1m23 4h1m5 25h1M27 51h1M10 37h1"/>',
  '<path fill="#ffb34c" d="M3 53Q-1 10 32 12q32 0 29 41L47 37q-15-13-30 0Z"/><path fill="#f38232" d="M12 26l8 13 8-7-6-16zm40 0-8 13-8-7 6-16z"/><path fill="#ffe08a" d="M19 14q13-9 26 0l-7 21H26Z"/>'
];
const svg = (box, body,fit="xMidYMax meet") => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box+'" preserveAspectRatio="'+fit+'" stroke-linecap="round" aria-hidden="true">'+body+'</svg>';
const packages={
  2:['#37b7ef','#f9ffff','carton'], 4:['#df245d','#ffe1ae','jar'],
  5:['#ff8c19','#ffed68','bottle'], 7:['#ffbf36','#90441e','bag'],
  9:['#1ccba7','#fff8a4','bag'], 10:['#ec4157','#fff5c6','can'],
  11:['#79442d','#fcb945','bar'], 12:['#2966d6','#e8ffff','cup'],
  13:['#ffce22','#367935','carton'], 15:['#7acc35','#fff2b5','bottle'],
  16:['#8655d6','#efeaff','jar'], 20:['#ff6730','#ffedac','bag']
};
const outlines={
  cup:'M6 10h52l-7 51H13Z',
  can:'M10 4h44l4 6v46l-4 5H10l-4-5V10Z',
  jar:'M11 14h42v6l6 5v31l-4 5H9l-4-5V25l6-5Z',
  carton:'M14 3h38l7 12v46H5V15Z',
  bottle:'M21 8h22v7c0 6 15 5 15 16l-2 18q6 13-6 13H14Q2 62 8 49L6 31c0-11 15-10 15-16Z',
  bag:'M5 4h54l-4 11 3 35 2 11H4l2-11 3-35Z',
  bar:'M13 3h38v58H13Z'
};
// Different silhouettes, seals and label designs stay readable at low zoom.
function packageArt(id) {
  const [color,accent,shape]=packages[id];
  const path=outlines[shape];
  const label={
    bottle:'M7 32Q32 34 57 27L56 47Q31 53 8 50Z',
    bag:'M9 14L24 21 31 12 38 21 55 16 48 29 56 39 44 41 36 53 27 45 12 49 16 37 7 29 16 24Z',
    jar:'M6 30H58V52H6Z',cup:'M9 27H55L52 47H12Z',
    can:'M6 32Q37 32 58 13V31Q24 44 6 55Z',
    carton:'M5 15H46V50Q19 44 5 54Z',
    bar:'M13 22L46 30V53L13 47Z'
  }[shape];
  const seal={
    bottle:'<rect x="18" y="2" width="28" height="9" rx="2"/><path d="M19 14H45M11 54Q33 58 53 54" stroke-width="2" stroke="#ffffff70"/>',
    jar:'<rect x="5" y="6" width="54" height="11" rx="3" stroke="#87502a"/><path d="M10 8H54" stroke="white"/>',
    carton:'<path d="M5 15L14 4H52L46 15Z" fill="#ffffff66"/><path d="M46 15L52 4 59 15V61H46Z" fill="#25133e40"/><path d="M14 4H52M6 15H45" stroke="white" stroke-width="2"/>',
    can:'<path fill="none" d="M10 4H54M10 60H54" stroke="#eff9ff" stroke-width="4"/><path d="M11 7H53M11 57H53" stroke="#81121e"/>',
    cup:'<path d="M3 14V9H8L11 3H53L56 9H61V14Z"/><path d="M7 10H57" stroke="#9599a9" stroke-width="2"/>',
    bar:'<path d="M15 5H30V17H15ZM34 5H49V17H34Z" fill="#a65c40" stroke="#f5ad6e"/><path d="M13 23L51 17V61H13Z" fill="#cb1666"/>',
    bag:'<path d="M6 7H58M6 58H58" stroke-dasharray="2 2" stroke-width="5" stroke="#fff9c2"/>'
  }[shape];
  const badge=shape==='carton' ? 'translate(7 17) scale(.58)' : shape==='bag' ? 'translate(13 14) scale(.59)' : 'translate(17 23) scale(.47)';
  const emblem={
    2:'<path d="M32 0Q3 34 10 48C18 70 49 66 54 46Q57 32 32 0" fill="#249ce8"/><path d="M20 39Q20 35 25 29" fill="none" stroke="#c9f5ff" stroke-width="6"/>',
    4:'<path d="M32 59C-24 25 14-9 32 14C50-9 88 25 32 59" fill="#e22c47"/>',
    5:'<circle cx="32" cy="32" r="31" fill="#fff9da"/><circle cx="32" cy="32" r="27" fill="#ff9219"/><path stroke="white" stroke-width="3" d="M5 32H59M32 5V59M13 13L51 51M13 51L51 13"/>'
  }[id] ?? drawings[id];
  return `<path d="${path}" fill="${color}" stroke="#563013" stroke-width="1.4"/>
    <path d="${label}" fill="${accent}"/>
    <g fill="${shape==='bottle' ? (id===5?'#42ac41':'#ffda28') : accent}">${seal}</g>
    <g transform="${badge}">${emblem}</g>
    <path d="${path}" fill="url(#shop-gloss)"/>
    <path d="M14 24v8m0 16v3" stroke="#fff" opacity=".58" stroke-width="3"/>`;
}
export const gloss = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <linearGradient id="shop-gloss"><stop stop-opacity=".34"/><stop offset=".24" stop-color="white" stop-opacity=".44"/>
    <stop offset=".5" stop-color="white" stop-opacity="0"/><stop offset=".87" stop-opacity=".27"/><stop offset="1" stop-color="white" stop-opacity=".25"/>
  </linearGradient></defs></svg>`;
export const product = id => packages[id] ? svg('0 0 64 64',packageArt(id),'none') : svg('0 0 64 64',drawings[id]);
const sign = [1,1,1,2,5,2,6,3,6,4,4,4].map((id,i) =>
  '<g transform="translate('+(30+i%6*55+(i%6>=3?15:0))+' '+(65+Math.floor(i/6)*82)+') scale(.87)">'+drawings[id]+'</g>').join('');
export const coverSvg = svg('0 0 400 250',`
  <rect x="17" y="33" width="366" height="193" rx="15" fill="#ae5c36"/>
  <path fill="#673628" stroke="#f6b35d" stroke-width="9" d="M24 44h352v169H24zM200 44v169M24 128h352"/>
  ${sign}
  <path d="M8 43L28 14h344l20 29v10H8z" fill="#fff4ce"/>
  ${Array.from({length:6},(_,i)=>'<path fill="#ee5755" d="M'+(28+58*i)+' 14h29l'+(i*3-12)+' 29q-16 29-32 0z"/>').join('')}
`);
