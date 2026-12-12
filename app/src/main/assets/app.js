import {language,localize} from './shared/locale.js';
import {games} from './shared/registry.js';
document.documentElement.lang=language;
localize(document.body);
const play=document.getElementById('play');
let loading=false;
play.onclick=async()=>{if(loading)return;loading=true;play.disabled=true;try{await games[0].load();play.onclick();}catch(error){console.error(error);loading=false;}finally{play.disabled=false;}};
document.documentElement.classList.remove('booting');
