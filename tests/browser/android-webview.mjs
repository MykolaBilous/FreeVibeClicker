import assert from 'node:assert/strict';
import { _android as android } from 'playwright-core';
import { hint } from '../../app/src/main/assets/games/reef/model.js';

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

  async function tap(selector,cell=null){
    const el=page.locator(selector);
    await el.waitFor({state:'visible'});
    await el.scrollIntoViewIfNeeded();
    const [x,y]=await el.evaluate(async (node,cell)=>{
      // Wait for Android to present the frame after closing a dialog.
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      const rect=node.getBoundingClientRect();
      let x=rect.left+rect.width/2,y=rect.top+rect.height/2;
      if(cell){
        const {cols,rows,i}=cell;
        let dx=i%cols+.5-cols/2,dy=Math.floor(i/cols)+.5-rows/2;
        const landscape=rect.width>rect.height;
        if(landscape) [dx,dy]=[dy,dx];
        const unit=Math.min(rect.width/((landscape ? rows : cols)+.64),
          rect.height/((landscape ? cols : rows)+.64));
        x+=dx*unit;
        y+=dy*unit;
      }
      return [x,y].map(v=>Math.round(v*devicePixelRatio));
    },cell);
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
      const pair=hint(state);
      assert.equal(pair.length,2);
      for(const i of pair) await tap(canvas,{cols:state.cols,rows:state.rows,i});
      await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).boards[1].found===1,key);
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
