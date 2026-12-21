import {scene,stamp,sparks} from '../../shared/scene.js';
export const fox=`<path d="M11 54 9 7 36 22Q50 17 64 22L91 7 89 54 97 64Q50 117 3 64Z" stroke="#75342b" stroke-width="4" stroke-linejoin="round" fill="#ff8635"/>
  <path fill="#8f3e38" d="m16 19 14 9-12 12m66-21-14 9 12 12"/>
  <path fill="#fff5cc" d="M7 64Q20 52 50 69Q80 52 93 64Q50 110 7 64"/>
  <path fill="#372638" d="M41 66Q50 61 59 66Q50 83 41 66"/>
  <g fill="#34283e"><ellipse cx="32" cy="52" rx="5" ry="7"/><ellipse cx="68" cy="52" rx="5" ry="7"/></g>
  <path stroke="#fff" stroke-width="3" stroke-linecap="round" d="M31 49h1m35 0h1"/>`;
export const star='<path fill="#ffca27" stroke="#a35820" stroke-width="5" stroke-linejoin="round" d="M50 5 64 33 96 39 73 61 79 93 50 77 21 93 27 61 4 39 36 33Z"/><path fill="#fffab0" d="M50 15V54L19 42 41 39Z"/>';
export const den='<path fill="#95633e" stroke="#493836" stroke-width="4" d="M13 87V49a37 37 0 0 1 74 0V87Z"/><path fill="#39253c" d="M28 87V54a22 22 0 0 1 44 0V87Z"/><path fill="#72be4a" stroke="#30694b" stroke-width="4" d="M5 42Q6 7 43 9Q82 0 95 42L74 37 64 44 50 32 30 40Z"/>';
export const coverSvg=scene('grove','#72dabc','#fff4ad',`
  <circle cx="250" cy="93" r="67" fill="#fff4bf"/>
  ${Array.from({length:12},(_,i)=>`<path transform="translate(${i*46-15} ${45+i*37%70})" fill="#36877b" opacity=".6" d="M0 0 48 105H24L70 170H-70L-24 105H-48Z"/>`).join('')}
  <path fill="#23634e" d="M0 170Q150 99 290 166T480 144V300H0"/>
  <path fill="none" stroke="#ffdfa2" stroke-width="33" stroke-linejoin="round" d="M28 310V232H103V164H217V232H364V153H478"/>
  <path fill="none" stroke="#74c555" stroke-width="28" stroke-linecap="round" d="M-10 197H62V146M66 277H164V201M190 284H419V205H480"/>
  ${sparks}${stamp(star,115,102,57,-15)}${stamp(star,354,69,47,14)}
  ${stamp(den,393,156,94)}${stamp(fox,230,150,174,7)}`);
