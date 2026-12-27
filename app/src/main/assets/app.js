import {language,localize,setLanguage} from './shared/locale.js';
import {bindPreferences} from './shared/preferences.js';
import {games} from './shared/registry.js';
import {createProfile} from './shared/profile.js';
import {bindCatalog} from './shared/catalog.js';
import {platform} from './shared/platform.js';
import {createPauseController} from './shared/pause.js';
import {showDialog,dismissDialog} from './shared/dialogs.js';
import {migrate,settingsKey,scopedStorage} from './shared/storage.js';
import {createAudio} from './shared/audio.js';
import {createWinter} from './winter/model.js';
const get=id=>document.getElementById(id);
migrate(platform.storage);
const settings={music:true,musicVolume:100,sound:true,soundVolume:100,vibration:true,controls:'auto',language:'system',theme:'system',...platform.storage.read(settingsKey)};
function applyTheme() {
  const dark = settings.theme === 'dark' || (settings.theme === 'system' && platform.theme.isDark());
  const theme = dark ? 'dark' : 'light';
  if (document.documentElement.dataset.theme === theme) return;
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = dark ? '#101321' : '#f7f6f1';
  platform.theme.apply(dark);
}
applyTheme();
platform.theme.subscribe(applyTheme);
const audio=createAudio(settings);
setLanguage(settings.language);
document.documentElement.lang=language;
const translate = localize(document.body);
const profile = createProfile(platform.storage, games);
const winter=createWinter(platform.storage,profile,games);
const refreshCatalog = bindCatalog(games, profile, launch,winter,audio);
let active=null,loading=false,launchButton;
const pause=createPauseController(()=>{
  if(pause.paused) audio.stopEffects();
  active?.setPaused(pause.paused);
});
const root=get('session-root');
function home() {
  if (active) {
    const session = active;
    active = null;
    session.save();
    session.dispose();
    root.replaceChildren();
  }
  audio.stopJingles();
  audio.setGame(null);
  pause.set('menu', false);
  refreshCatalog();
  get('menu').hidden = false;
  if (launchButton?.closest('[hidden]')) get('favorites-only').focus();
  else launchButton?.focus();
}
bindPreferences(get('preferences'),settings,(name,live)=>{
  if(!live) platform.storage.write(settingsKey,settings);
  if(name==='theme') applyTheme();
  if(name==='sound'||name==='music'||name==='musicVolume'||name==='soundVolume') {
    audio.syncSettings(live);
    if(!live && name==='soundVolume' && settings.sound && settings.soundVolume>0) audio.place();
  }
  if(!live && name==='language'){
    setLanguage(settings.language);
    document.documentElement.lang=language;
    translate();
    refreshCatalog();
    active?.refreshLanguage?.();
  }
});
get('settings').onclick=()=>{showDialog(get('preferences'));pause.set('settings',true);};
get('reload-game')?.addEventListener('click',()=>location.reload());
get('preferences').onclose=()=>pause.set('settings',get('preferences').open);
window.handleGameBack=()=>dismissDialog() || Boolean(active?.back?.());
document.addEventListener('keydown',event=>{
 if(event.key==='Escape' && !document.querySelector('dialog[open]') && active?.back?.()) event.preventDefault();
});
platform.lifecycle.subscribe(value=>{pause.set('background',value);audio.setBackground(value);if(value)active?.save();});
pause.set('background',platform.lifecycle.background());
audio.setBackground(platform.lifecycle.background());
async function launch(game, button) {
  if (active || loading) return;
  loading = true;
  launchButton = button;
  button.disabled = true;
  try {
    const module = await game.load();
    audio.setGame(game.id);
    active = module.createSession({
      root, settings, audio:audio.forGame(game.id), pause, exit: home,
      description: game.description,
      storage: scopedStorage(platform.storage, game.id),
      haptics: platform.haptics,
      openSettings: () => get('settings').click(),
      localize: node => localize(node, game.resources),
      isFavorite: () => profile.isFavorite(game.id),
      setFavorite(enabled) {
        profile.setFavorite(game.id, enabled);
        if (!get('menu').hidden) refreshCatalog();
      },
      recordWin(level,stars) {
        profile.recordWin(game.id);
        return winter.win(game.id,level,stars);
      }
    });
    active.open();
  } catch (error) {
    console.error(error);
    home();
    root.replaceChildren();
    if(get('launch-error')) showDialog(get('launch-error'));
  } finally {
    loading = false;
    button.disabled = false;
  }
}
document.documentElement.classList.remove('booting');
