import assert from 'node:assert/strict';
import { _android as android } from 'playwright-core';
import { hint } from '../../app/src/main/assets/games/reef/model.js';
import { layout } from '../../app/src/main/assets/games/reef/art.js';

// Run on the disposable upgrade emulator. Send taps through Android's input
// system, then inspect what the actual APK saved in its WebView.
const pkg='com.freevibeclickers.game';
const version=process.argv[2];
const [device]=await android.devices({omitDriverInstall:true});
assert.ok(device);
try {
  await device.shell('am start -W -n '+pkg+'/.MainActivity');
  const webview=await device.webView({pkg},{timeout:30000});
  const page=await webview.page();
  page.setDefaultTimeout(15000);
  const errors=[];
  page.on('pageerror',error=>{
    console.error(error.stack);
    errors.push(error.message);
  });
  page.on('console',msg=>{if(msg.text().startsWith('input ')) console.log(msg.text());});
  await page.waitForSelector('#catalog .game-card');
  console.log(await page.evaluate(()=>navigator.userAgent));
  const before=version==='before';
  await page.evaluate(()=>{
    for(const type of ['pointerdown','pointerup','pointercancel','click']){
      document.addEventListener(type,e=>{
        console.log('input '+JSON.stringify({type,target:e.target.id || e.target.tagName,
          x:e.clientX,y:e.clientY,scrollY,hidden:document.hidden}));
      },true);
    }
  });
  if(before){
    await page.evaluate(()=>localStorage.setItem('upgrade-probe','previous'));
  }else{
    assert.equal(await page.evaluate(()=>localStorage.getItem('upgrade-probe')),'previous');
    assert.equal(new URL(page.url()).pathname,'/apk-'+version+'/index.html');
  }

  async function tap(selector,card=null){
    const el=page.locator(selector);
    await el.waitFor({state:'visible'});
    await el.scrollIntoViewIfNeeded();
    const [x,y]=await el.evaluate(async (node,card)=>{
      // Wait for Android to present the frame after closing a dialog.
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      const rect=node.getBoundingClientRect();
      const x=rect.left+(card ? card.x+card.w/2 : rect.width/2);
      const y=rect.top+(card ? card.y+card.h/2 : rect.height/2);
      return [x,y].map(v=>Math.round(v*devicePixelRatio));
    },card);
    console.log('Android tap',selector,x,y);
    await device.shell('input tap '+x+' '+y);
  }

  for(const id of ['orbit','reef']){
    const launch='[data-game="'+id+'"] button';
    if(before){
      // Warm the old game modules without requiring a working old UI.
      if(await page.locator(launch).count()){
        await page.locator(launch).evaluate(button=>button.click());
        await page.locator('#start-mode').evaluate(button=>button.click());
        await page.waitForSelector('#'+id+'-board');
        await page.reload();
        await page.waitForSelector('#catalog .game-card');
      }
      continue;
    }
    await tap(launch);
    await tap('#start-mode');
    const canvas='#'+id+'-board';
    await page.waitForSelector(canvas);
    const key='free-vibe-clickers:game:'+id+':v1';
    if(id==='reef'){
      const state=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).boards[1],key);
      const {width,height}=await page.locator(canvas).boundingBox();
      await tap(canvas,layout(state,width,height).stack(hint(state)));
      await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).boards[1].moves===1,key);
    }else{
      await tap(canvas);
      await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).boards[1].dy<0,key);
    }
    await tap('#pause');
    await tap('#leave');
    await page.waitForSelector('#menu');
    console.log(id,'input, pause and exit passed');
  }
  assert.deepEqual(errors,[]);
}catch(error){
  const windows=await device.shell('dumpsys window windows');
  console.error(windows.toString().split('\n').filter(line=>/Window #|mCurrentFocus|ImmersiveMode/.test(line)));
  throw error;
}finally{
  await device.close();
}
