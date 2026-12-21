// The same atlas supplies Canvas pieces and inline control diagrams.
export function atlas(game,name,cols,rows){
  const url='games/'+game+'/'+name+'.webp';
  return {url,
    icon(i,height=100){
      return `<svg x="0" y="${(100-height)/2}" width="100" height="${height}" viewBox="${i%cols} ${Math.floor(i/cols)} 1 1" preserveAspectRatio="none" overflow="hidden"><image href="${url}" width="${cols}" height="${rows}" preserveAspectRatio="none"/></svg>`;
    },
    draw(ctx,image,i,x,y,w,h){
      if(!image.naturalWidth) return;
      const sw=image.naturalWidth/cols, sh=image.naturalHeight/rows;
      ctx.drawImage(image,(i%cols)*sw,Math.floor(i/cols)*sh,sw,sh,x,y,w,h);
    }
  };
}

export const stamp = (svg,x,y,size,angle=0) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size/100}) translate(-50 -50)">${svg}</g>`;
// Keep each caption and its translation together while using the shell's
// source-text localization for both catalog cards and controls.
export function captions() {
  const resources = {
    'Продовжити збережену гру':'Resume saved game','Сід: {seed}':'Seed: {seed}',
    'Створити нову гру':'Create new game','Створити нову гру?':'Create a new game?',
    'Три зірки':'Three stars','Правила':'Rules','Поради':'Tips'
  };
  return {resources, label(uk,en){ resources[uk]=en; return uk; }};
}
