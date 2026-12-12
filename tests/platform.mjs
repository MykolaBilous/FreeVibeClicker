import assert from 'node:assert/strict';
import {createWebPlatform,createAndroidPlatform} from '../app/src/main/assets/shared/platform.js';
const env={navigator:{languages:['uk-UA','en-US']},location:{search:'?lang=en-GB%2Cuk-UA'},get localStorage(){throw Error('blocked');}};
const web=createWebPlatform(env);assert.deepEqual(web.languages(),['uk-UA','en-US']);assert.equal(web.storage.write('save',{seed:0}),false);assert.deepEqual(web.storage.read('save'),{seed:0});assert.equal(web.haptics.pulse(10),false);assert.deepEqual(createAndroidPlatform(env).languages(),['en-GB','uk-UA']);console.log('Platform adapter tests passed');
