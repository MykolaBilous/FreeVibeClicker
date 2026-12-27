// Each painting fills a square in a local atlas.
const sheet=(name,columns)=>Array.from({length:columns*2},(_,i)=>({
  url:'games/jigsaw/'+name+'.webp',columns,col:i%columns,row:Math.floor(i/columns)
}));
export const pictures=[...sheet('woodland',2),...sheet('voyage',2),...sheet('wonders',3),
  ...sheet('roam',3),...sheet('wonderland',3),...sheet('seasons',3),...sheet('explorers',3),...sheet('meadow',2)];

// The tray follows the long axis of the available area. Rotate the layout
// in landscape, keeping the artwork and individual pieces upright.
export function layout(width,height,size){
  const side=width>height;
  const length=Math.max(height,width), breadth=Math.min(height,width);
  const span=Math.min(breadth-12,720);
  const columns=Math.max(3,Math.min(6,Math.floor((span-84)/(size>=5 ? 70 : 88))));
  const across=(span-84)/columns;
  const rows=length<455 ? 1 : 2;
  const space=Math.min(rows*across,Math.max(rows*62,(length-54)*.32));
  const dim=Math.max(1,Math.floor(Math.min(span-14,length-space-54)));
  const depth=Math.min(rows*116,length-dim-54), along=depth/rows;
  const start=(length-dim-depth-26)/2, offset=(breadth-dim)/2;
  const pos=(u,v)=>side ? {x:v,y:u} : {x:u,y:v};
  const board=pos(offset,start), step=dim/size;
  const cells=Array.from({length:size*size},(_,id)=>({
    x:board.x+(id%size+.5)*step, y:board.y+(Math.floor(id/size)+.5)*step
  }));
  const edge=(breadth-span)/2, top=start+dim+20;
  const slots=Array.from({length:rows*columns},(_,i)=>
    pos(edge+42+(i%columns+.5)*across,top+(Math.floor(i/columns)+.5)*along));
  const arrows=[edge+21,breadth-edge-21].map(u=>pos(u,top+depth/2));
  return {side,board,dim,step,cells,slots,arrows,trayStart:top,slotW:side?along:across,slotH:side?across:along};
}
