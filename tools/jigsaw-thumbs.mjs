// Regenerate the Builder's 7 × 6 catalogue after editing a drawing.
// The playable puzzles always use vector.js, never this thumbnail sheet.
import {readFile,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';

const assets=new URL('../app/src/main/assets/',import.meta.url);
const browser=await chromium.launch(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'});
try{
  const page=await browser.newPage();
  await page.route('**/*',async route=>{
    const name=new URL(route.request().url()).pathname.slice(1);
    if(!name) return route.fulfill({contentType:'text/html',body:'<!doctype html>'});
    const file=new URL(name,assets);
    if(!file.href.startsWith(assets.href) || !name.endsWith('.js')) return route.abort();
    await route.fulfill({contentType:'text/javascript',body:await readFile(file)});
  });
  await page.goto('http://jigsaw.test/');
  const webp=await page.evaluate(async()=>{
    const {vector}=await import('/games/jigsaw/vector.js');
    const {pictures}=await import('/games/jigsaw/art.js');
    if(pictures.length!==42) throw Error('Update the gallery grid for the new picture count');
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    const side=168;
    canvas.width=7*side;
    canvas.height=6*side;
    pictures.forEach((_,i)=>{
      ctx.save();
      ctx.translate(i%7*side,Math.floor(i/7)*side);
      ctx.beginPath();
      ctx.rect(0,0,side,side);
      ctx.clip();
      const art=vector(i,side);
      art.draw(ctx,0,0,side);
      art.dispose();
      ctx.restore();
    });
    return canvas.toDataURL('image/webp',.94).split(',')[1];
  });
  await writeFile(new URL('games/jigsaw/vector-thumbs.webp',assets),Buffer.from(webp,'base64'));
}finally{
  await browser.close();
}
