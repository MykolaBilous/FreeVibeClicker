import {language,localize,setLanguage} from './shared/locale.js';
import {bindPreferences} from './shared/preferences.js';
import {games} from './shared/registry.js';
import {platform} from './shared/platform.js';
import {createPauseController} from './shared/pause.js';
import {showDialog,dismissDialog} from './shared/dialogs.js';
import {migrate,settingsKey,scopedStorage} from './shared/storage.js';
import {createAudio} from './shared/audio.js';
const get=id=>document.getElementById(id);
migrate(platform.storage);
const settings={music:true,musicVolume:100,sound:true,soundVolume:100,vibration:true,controls:'auto',language:'system',...platform.storage.read(settingsKey)};
const audio=createAudio(settings);
setLanguage(settings.language);
document.documentElement.lang=language;
const translations=[localize(document.body)];
let active=null,loading=false,launchButton;
const pause=createPauseController(()=>active?.setPaused(pause.paused));
const root=get('session-root');
function home(){if(active){const session=active;active=null;session.save();session.dispose();root.replaceChildren();}audio.stopJingles();pause.set('menu',false);get('menu').hidden=false;launchButton?.focus();}
get('home').onclick=home;
bindPreferences(get('preferences'),settings,(name,live)=>{
  if(!live) platform.storage.write(settingsKey,settings);
  if(name==='sound'||name==='music'||name==='musicVolume'||name==='soundVolume') {
    audio.syncSettings(live);
    if(!live && name==='soundVolume' && settings.sound && settings.soundVolume>0) audio.place();
  }
  if(!live && name==='language'){
    setLanguage(settings.language);
    document.documentElement.lang=language;
    for(const refresh of translations) refresh();
    active?.refreshLanguage?.();
  }
});
get('settings').onclick=()=>{showDialog(get('preferences'));pause.set('settings',true);};
get('preferences').onclose=()=>pause.set('settings',get('preferences').open);
window.handleGameBack=()=>dismissDialog() || Boolean(active?.back?.());
document.addEventListener('keydown',event=>{
 if(event.key==='Escape' && !document.querySelector('dialog[open]') && active?.back?.()) event.preventDefault();
});
platform.lifecycle.subscribe(value=>{pause.set('background',value);audio.setBackground(value);if(value)active?.save();});
pause.set('background',platform.lifecycle.background());
audio.setBackground(platform.lifecycle.background());
for(const game of games){
 const card=document.createElement('article');card.className='game-card';
 card.dataset.game=game.id;
 const image=document.createElement(game.coverSvg ? 'div' : 'img');
 image.className='game-cover';
 if(game.coverSvg) image.innerHTML=game.coverSvg;
 else {image.src=game.cover;image.alt=game.alt;}
 const content=document.createElement('div');content.className='card-content';
 const description=document.createElement('div'),title=document.createElement('h2'),p=document.createElement('p');
 title.textContent=game.title;p.textContent=game.description;description.append(title,p);
 const button=document.createElement('button');button.className='primary';button.textContent='Грати';button.setAttribute('aria-haspopup','dialog');
 button.onclick=async()=>{if(active||loading)return;loading=true;launchButton=button;button.disabled=true;try{const module=await game.load();active=module.createSession({root,settings,audio,storage:scopedStorage(platform.storage,game.id),haptics:platform.haptics,pause,exit:home,openSettings:()=>get('settings').click(),localize:node=>localize(node,game.resources)});active.open();}catch(error){console.error(error);home();root.replaceChildren();}finally{loading=false;button.disabled=false;}};
 content.append(description,button);card.append(image,content);get('catalog').append(card);
 translations.push(localize(card,game.resources));
}
document.documentElement.classList.remove('booting');
