// SVG interiors in a 100 × 100 cell. All shading is baked when the atlas is drawn.
function gradient(name,colors,direction='0 0 0 1'){
  const [x1,y1,x2,y2]=direction.split(' ');
  const stops=colors.split(' ');
  return `<linearGradient id="~${name}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map((c,i)=>
    `<stop offset="${i/(stops.length-1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`;
}

function enamel(shape,colors,edge,rim){
  return `<defs>${gradient('face',colors)}${gradient('rim',rim)}</defs>
    <path d="${shape}" transform="translate(0 3)" fill="${edge}" stroke="#100e32" stroke-opacity=".82" stroke-width="6"/>
    <path d="${shape}" stroke="${edge}" stroke-width="6" fill="none"/>
    <path d="${shape}" fill="url(#~face)" stroke="url(#~rim)" stroke-width="2.8"/>`;
}

const heart=enamel(
  'M50 25C31-1 3 15 7 40Q9 60 45 86Q50 90 55 86Q91 60 93 40C97 15 69-1 50 25Z',
  'ff8c87 ff3a41 ff1021 d30026 ff1644','#79062d','fff2c3 ff6e66 ff5782'
)+`
  <path d="M10 40C7 19 31 3 50 30Q68 6 85 23Q62 13 50 39C39 17 20 8 10 40" fill="#ffb3a5"/>
  <path d="M13 38Q17 15 34 21Q45 27 49 36Q38 48 21 45Q16 44 13 38" fill="#ff7b75"/>
  <path d="M11 48Q35 75 66 65L50 83Z" fill="#b00025"/>
  <path d="M50 83Q80 58 90 42L72 67Z" fill="#ff7670"/>
  <ellipse cx="26" cy="28" rx="10" ry="6" transform="rotate(-30 26 28)" fill="white"/>
  <circle cx="16" cy="40" r="3" fill="#fffacf"/>
  <path d="M62 25Q72 14 83 25Q76 22 68 27Q62 31 62 25" fill="#fff4df"/>
`;

const drop=enamel(
  'M45 10Q50 4 55 10C68 25 87 39 87 57C87 78 70 90 50 90S13 78 13 57C13 39 32 25 45 10Z',
  '8cffff 16ccff 008fff 004bff 239cff','#102786','f5ffff 62edff 57caff'
)+`
  <path d="M50 10L45 28Q32 56 18 62Q15 46 50 10" fill="#9bfcff"/>
  <path d="M50 10Q51 25 80 46Z" fill="#43eaff"/>
  <path d="M26 64Q48 62 75 38Q84 55 66 72Q39 89 26 64" fill="#0768ff"/>
  <path d="M81 46C85 79 56 88 35 81Q77 84 81 46" fill="#53eaff"/>
  <ellipse cx="33" cy="43" rx="6.5" ry="14" transform="rotate(36 33 43)" fill="white"/>
  <circle cx="24" cy="61" r="4" fill="#ebffff"/>
  <path d="M60 74Q70 69 75 60Q75 74 60 74" fill="#d2ffff"/>
`;

const leaf=enamel(
  'M17 76C-5 31 38 13 84 10Q90 10 90 16C94 64 73 94 29 82L18 91Q10 93 9 84Z',
  'cdff3e 87ed07 2bce04 00a23f 1fb739','#075638','f7ff9d a6ff48 6bf05d'
)+`
  <path d="M17 71Q5 20 84 15L46 35Z" fill="#a4f916"/>
  <path d="M85 18Q82 73 36 78L50 64L75 53L61 54Z" fill="#00a933"/>
  <path d="M18 86Q47 42 83 21L54 53L77 47L46 63L22 85Z" fill="#008035"/>
  <path d="M12 84Q23 71 36 59L39 36L42 53Q64 31 83 21L54 49L74 44L47 57L18 89Z" fill="#dbff61"/>
  <path d="M22 42Q31 24 58 22Q42 27 31 44Q21 53 22 42" fill="white"/>
  <circle cx="21" cy="55" r="4" fill="#f7ffce"/>
  <path d="M52 75Q73 71 84 44Q80 71 52 75" fill="#8fff53"/>
`;

const star=enamel(
  'M44 12Q50 2 56 12L67 33L90 37Q98 39 91 47L75 63L78 85Q78 93 70 89L50 79L30 89Q22 93 22 85L25 63L9 47Q2 39 10 37L33 33Z',
  'fffe8e fffe31 ffd400 ff9800 ffb600','#963609','ffffc4 fffd64 ffcc33'
)+`
  <path d="M50 12L42 42L10 41L35 36Z" fill="#ffffc3"/>
  <path d="M50 12L63 36L57 42Z M89 42L70 61L74 86L56 67Z M50 74L26 86L44 66Z M13 46L30 60L27 79L41 54Z" fill="#ff9200"/>
  <path d="M50 22L61 40L81 42L65 56L67 76L50 66L33 76L35 56L19 42L39 40Z" fill="#ffe605"/>
  <path d="M50 22L60 40L77 42Q53 56 35 56L19 42L39 40Z" fill="#ffff72"/>
  <path d="M49 21L47 39Q45 46 30 44L23 42L39 40Z" fill="white"/>
`;

const amethyst=enamel(
  'M44 9Q50 6 56 9L82 24Q88 28 88 34V66Q88 72 82 75L56 90Q50 93 44 90L18 75Q12 72 12 66V34Q12 28 18 24Z',
  'f8aaff d050ff a00eff 7800cd 9526ff','#561189','fff2ff f692ff e372ff'
)+`
  <path d="M50 10L73 37L84 29Z M15 68L50 89L26 62Z" fill="#c369ff"/>
  <path d="M50 10L15 29L27 37L50 24Z" fill="#ffceff"/>
  <path d="M15 29L27 37L26 62L15 68Z" fill="#da86ff"/>
  <path d="M85 29L85 68L73 62L73 37Z" fill="#ad22f6"/>
  <path d="M73 62L85 68L50 89L50 75L26 62Z" fill="#7300b4"/>
  <path d="M84 67L50 89L70 68Z" fill="#ed6eff"/>
  <path d="M50 24L73 37L73 62L50 75L26 62L27 37Z" fill="url(#~face)" stroke="#ed9eff" stroke-width="2"/>
  <path d="M28 37L50 24L72 37Q52 36 27 55Z" fill="#ec7dff"/>
  <path d="M34 22L37 31L49 34L37 38L34 48L30 38L19 34L30 31Z" fill="white"/>
`;

const gold=gradient('gold','fff8b7 ffca19 ff9100 b24705 ffbc22');
const twinkle='<path fill="white" d="M50 29Q53 47 68 50Q53 53 50 71Q47 53 32 50Q47 47 50 29Z"/>';

function rocket(angle){
  return `<defs>${gold}${gradient('red','ffbc77 ff4540 f31413 b60015 ff3840')}</defs>
  <g transform="rotate(${angle} 50 50)" stroke-linejoin="round">
    <path d="M5 50L29 26H71L95 50L71 74H29Z" fill="#80244d" stroke="#1b123a" stroke-width="9"/>
    <path d="M5 50L29 26H71L95 50L71 74H29Z" fill="url(#~red)" stroke="#fff0a0" stroke-width="3"/>
    <path d="M10 49L28 31V41Z M90 49L72 31V41Z" fill="#fff2b8"/>
    <path d="M10 52L28 58V70Z M90 52L72 58V70Z" fill="#9e002b"/>
    <rect x="32" y="23" width="36" height="54" rx="5" fill="url(#~red)" stroke="#811228" stroke-width="3"/>
    <path d="M38 26H62L58 29H38Z" fill="#fff6c2"/>
    <path d="M24 28H34V72H24Q16 50 24 28M76 28H66V72H76Q84 50 76 28" fill="url(#~gold)" stroke="#762219" stroke-width="2"/>
    <path d="M26 31H32L30 42H23ZM74 31H68L70 42H77Z" fill="#fff9b5"/>
    <ellipse cx="50" cy="50" rx="16" ry="17" fill="#9e1b20"/>
    <path d="M50 29L56 44L68 50L56 56L50 71L44 56L32 50L44 44Z" fill="#ffdb23"/>
    <g transform="translate(19 19) scale(.62)">${twinkle}</g>
  </g>`;
}

const bomb=`
  <defs>${gold}${gradient('shell','8c94d1 404795 161445 080826 382c6c','.25 0 .65 1')}</defs>
  <path d="M54 22Q54 5 78 16" fill="none" stroke="#451634" stroke-width="10"/>
  <path d="M54 22Q54 5 78 16" fill="none" stroke="#ffbd3c" stroke-width="5"/>
  <path d="M40 28L43 14L66 20L62 34Z" fill="url(#~gold)" stroke="#441333" stroke-width="3"/>
  <circle cx="45" cy="59" r="35" fill="url(#~shell)" stroke="#100d32" stroke-width="7"/>
  <circle cx="45" cy="59" r="35" fill="none" stroke="#b6d0fc" stroke-width="2"/>
  <path d="M18 69Q46 98 75 66Q67 88 44 89Q25 87 18 69" fill="#594ac0"/>
  <path d="M19 55Q22 35 43 32Q51 37 38 40L26 55Q19 60 19 55" fill="white"/>
  <circle cx="21" cy="63" r="3" fill="#cff6ff"/>
  <path d="M49 42L54 54L66 55L57 64L60 76L49 70L38 76L41 64L32 55L44 54Z" fill="url(#~gold)" stroke="#ffe96b" stroke-width="2"/>
  <path d="M77 3L82 11L93 8L89 17L98 23L87 26L86 37L79 29L68 35L70 24L60 19L71 15Z" fill="#ff7d00"/>
  <circle cx="79" cy="19" r="10" fill="#ffda00"/>
  <circle cx="79" cy="19" r="6" fill="white"/>
`;

const prism=`
  <defs>${gold}${gradient('spectrum','ff1579 ff5019 ffdd22 3dfc32 0fe2ff 1d43ff af16ff ff279b','.15 .12 .84 .88')}</defs>
  <circle cx="50" cy="52" r="43" stroke="#210646" stroke-width="7" fill="#660ba3"/>
  <circle cx="50" cy="49" r="42" fill="url(#~spectrum)" stroke="url(#~gold)" stroke-width="5"/>
  <circle cx="50" cy="49" r="37" fill="none" stroke="white" stroke-opacity=".72" stroke-width="2"/>
  <path d="M13 50Q20 26 41 34Q67 46 82 26Q45 1 20 26Z" fill="white" opacity=".28"/>
  <path d="M20 63Q58 89 87 42Q85 76 58 83Q35 85 20 63" fill="#280093" opacity=".29"/>
  <ellipse cx="32" cy="26" rx="12" ry="6" transform="rotate(-30 32 26)" fill="white"/>
  <circle cx="20" cy="39" r="3.5" fill="white"/>
  <path d="M53 23L59 44L79 50L59 56L53 77L47 56L27 50L47 44Z" fill="#fff03e" stroke="#f49823" stroke-width="2"/>
  <g transform="translate(-7 -10) scale(1.2)">${twinkle}</g>
  <path d="M67 75L79 61Q78 72 67 75" fill="#fff5ff"/>
`;

const crate=`
  <defs>${gradient('wood','ffe587 ffa338 ce6519 b64911 e47715')}</defs>
  <rect x="4" y="5" width="92" height="91" rx="8" fill="url(#~wood)" stroke="#411b2f" stroke-width="5"/>
  <rect x="15" y="16" width="70" height="68" fill="#ab4818" stroke="#6d2e1b" stroke-width="5"/>
  <path d="M19 21H81V32H19ZM19 38H81V50H19ZM19 56H81V66H19ZM19 72H81V80H19Z" fill="#d87c2d"/>
  <path d="M8 11H92M9 14V86M91 15V84M16 88H84" fill="none" stroke="#ffda80" stroke-width="3"/>
  <g fill="url(#~wood)" stroke="#793118" stroke-width="4" stroke-linejoin="round">
    <path d="M11 22L22 11L89 78L78 89Z"/>
    <path d="M11 78L78 11L89 22L22 89Z"/>
  </g>
  <path d="M14 77L78 13M14 22L22 14L41 33" fill="none" stroke="#ffdd80" stroke-width="3"/>
  ${[[19,19],[81,19],[19,81],[81,81]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="#764138"/>
    <circle cx="${x-1}" cy="${y-1}" r="3" fill="#ffe8b5"/>`).join('')}
`;

const lantern=`
  <defs>${gold}${gradient('fire','ff9300 fff64a fffad5 ffcc00 ff6800')}</defs>
  <circle cx="50" cy="17" r="10" fill="none" stroke="#54103e" stroke-width="12"/>
  <circle cx="50" cy="17" r="10" fill="none" stroke="#ffce32" stroke-width="6"/>
  <g stroke-linejoin="round" stroke="#551438" stroke-width="5">
    <path d="M18 36H82L73 82H27Z" fill="url(#~fire)"/>
    <path d="M12 37L39 20H61L88 37V41H12ZM25 80H75L81 92H19Z" fill="url(#~gold)"/>
  </g>
  <path d="M24 34L41 23H46L37 34ZM52 23H59L76 34H64Z M28 85H72L74 89H26Z" fill="#fffb98"/>
  <path d="M20 44H31L38 79H28ZM80 44H69L62 79H72Z" fill="#fa7811"/>
  <path d="M22 45L29 76M78 45L71 76" stroke="#fff776" stroke-width="4"/>
  <path d="M50 38L57 54L73 61L57 67L50 84L43 67L27 61L43 54Z" fill="#fffde4" stroke="#ff9316" stroke-width="3"/>
  <path d="M50 18L58 27L50 36L42 27Z" fill="#16dedc" stroke="#923b08" stroke-width="3"/>
`;

const frost=`
  <defs>${gradient('frost','e8ffff 76efff 35b9ff 52dfff')}</defs>
  <rect x="2" y="2" width="96" height="96" rx="9" fill="#00eaff" fill-opacity=".23" stroke="#bcffff" stroke-width="4"/>
  ${[0,90,180,270].map(a=>`<g transform="rotate(${a} 50 50)">
    <path d="M4 9L10 4H54L43 12L29 11L23 23L12 31L9 55L4 44Z" fill="url(#~frost)"/>
    <path d="M5 8L22 22L11 32ZM19 6L52 5L42 11Z" fill="#fff"/>
    <path d="M10 6L29 10L23 22Z" fill="#48b5ff"/>
    <path d="M8 51L10 31L18 26Z" fill="#94ffff"/>
  </g>`).join('')}
`;

const hammer=`
  <defs>${gold}${gradient('hilt','c485ff 8830cc 54118d','0 0 1 0')}</defs>
  <g transform="rotate(39 50 50)" stroke-linejoin="round">
    <rect x="41" y="27" width="18" height="66" rx="6" fill="url(#~hilt)" stroke="#451547" stroke-width="5"/>
    <path d="M42 54L58 48M42 68L58 62M42 82L58 76" stroke="#ffca39" stroke-width="5"/>
    <path d="M37 84H63V92L50 99L37 92Z M34 39H66L60 52H40Z" fill="url(#~gold)" stroke="#552137" stroke-width="4"/>
    <rect x="11" y="10" width="78" height="33" rx="6" fill="url(#~gold)" stroke="#552137" stroke-width="5"/>
    <path d="M13 15H87M19 20V31M81 20V31" stroke="#fffcd3" stroke-width="4"/>
    <path d="M30 7H70L65 46H35Z" fill="url(#~gold)" stroke="#943805" stroke-width="4"/>
    <path d="M50 11L64 26L50 41L36 26Z" fill="#00a2d7" stroke="#fff790" stroke-width="3"/>
    <path d="M50 14L61 26H39Z" fill="#77ffff"/>
  </g>
`;

// Each use in a shared SVG or HTML document needs its own paint server IDs.
const art=[heart,drop,leaf,star,amethyst,rocket(0),rocket(90),bomb,prism,crate,lantern,frost,hammer];
export function sprite(i,id){
  return art[i].replaceAll('~',id+'-');
}
export const sprites=art.map((_,i)=>sprite(i,'aurora-'+i));
