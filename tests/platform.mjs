import assert from 'node:assert/strict';
import {createWebPlatform,createAndroidPlatform} from '../app/src/main/assets/shared/platform.js';
const env={navigator:{languages:['uk-UA','en-US']},location:{search:'?lang=en-GB%2Cuk-UA'},get localStorage(){throw Error('blocked');}};
const web=createWebPlatform(env);assert.deepEqual(web.languages(),['uk-UA','en-US']);assert.equal(web.storage.write('save',{seed:0}),false);assert.deepEqual(web.storage.read('save'),{seed:0});assert.equal(web.haptics.pulse(10),false);assert.deepEqual(createAndroidPlatform(env).languages(),['en-GB','uk-UA']);

const events = new EventTarget();
let systemDark = false, windowDark;
const {theme} = createAndroidPlatform({
  location:env.location,
  matchMedia: () => ({matches:true}),
  addEventListener: events.addEventListener.bind(events),
  AppTheme: {isSystemDark: () => systemDark, apply: value => {windowDark = value;}}
});
assert.equal(theme.isDark(), false);
theme.subscribe(() => theme.apply(theme.isDark()));
systemDark = true;
events.dispatchEvent(new Event('systemthemechange'));
assert.equal(windowDark, true);
console.log('Platform adapter tests passed');
