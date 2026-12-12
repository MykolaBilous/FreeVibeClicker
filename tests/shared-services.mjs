import assert from 'node:assert/strict';
import {resolveLocale} from '../app/src/main/assets/shared/locale.js';
import {createPauseController} from '../app/src/main/assets/shared/pause.js';
for(const [prefs,expected] of [[['uk-UA'],'uk'],[['en-GB','uk-UA'],'en'],[['pl-PL','uk-UA','en-US'],'uk'],[['de-DE'],'en'],[[],'en']]) assert.equal(resolveLocale(prefs),expected);
const pause=createPauseController(()=>{}); for(const reason of ['menu','settings','background','agent'])pause.set(reason,true);for(const reason of ['settings','menu','background']){pause.set(reason,false);assert.equal(pause.paused,true);}pause.set('agent',false);assert.equal(pause.paused,false);
console.log('Locale and pause tests passed');
