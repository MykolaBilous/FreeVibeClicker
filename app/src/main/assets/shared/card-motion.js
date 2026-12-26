// A flight uses the cached face and (for turns) the back of the card.
// The same path can run backwards for undo without changing the game state.
export function fly(ctx,face,from,to,p,back,lift=1){
  const t=p*p*(3-2*p), arc=Math.sin(Math.PI*p)*lift;
  const mix=(a,b)=>a+(b-a)*t;
  const w=mix(from.w,to.w), h=mix(from.h,to.h);
  const turn=back ? Math.cos(Math.PI*p) : -1;
  const x=mix(from.x,to.x)+w/2, y=mix(from.y,to.y)+h/2;
  ctx.save();
  ctx.translate(x,y-arc*Math.min(w*.36,26));
  ctx.rotate(arc*Math.max(-.12,Math.min(.12,(to.x-from.x)*.00065)));
  ctx.scale(Math.max(.035,Math.abs(turn))*(1+.05*arc),1+.05*arc);
  ctx.fillStyle='#03142b47';
  ctx.fillRect(-w*.48+arc*3,-h*.48+arc*8,w*.96,h*.97);
  ctx.drawImage(turn>0 ? back : face,-w/2,-h/2,w,h);
  ctx.restore();
}

// Deal by rows. Waiting cards share one deck, so only the travelling
// cards need transforms. Keep the total time bounded on large boards.
export function openingDeal(cards,from,back,temporaryDeck=false){
  const delay=Math.min(34,690/cards.length), travel=265;
  return {
    duration:delay*(cards.length-1)+travel,
    draw(ctx,elapsed,sprite,place){
      if(temporaryDeck && elapsed<(cards.length-1)*delay){
        ctx.drawImage(sprite(back),from.x,from.y,from.w,from.h);
      }
      for(let i=0;i<cards.length;i++){
        const {value,to,covered}=cards[i];
        const p=(elapsed-i*delay)/travel;
        if(p<=0) break;
        if(p>=1) place(cards[i]);
        else fly(ctx,sprite(value,covered),from,to,p,value===back ? null : sprite(back));
      }
    }
  };
}
