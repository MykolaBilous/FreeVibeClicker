import {freshSeed,seededRandom} from '../random.js';
import {createCountdown} from './countdown.js';

// Store the parameters immediately after a win, but build the board only
// when play starts. Leaving during the celebration cannot replay that win.
export function nextRound(sizes,previous){
  const streak=previous ? previous.streak+1 : 0;
  const seed=freshSeed(previous?.seed);
  const random=seededRandom(seed);
  const last=sizes.length-1;
  const low=Math.floor(last*Math.min(.68,.27+.055*streak));
  const high=Math.min(last,Math.ceil(last*(.45+.075*streak)));
  const choices=sizes.slice(low,high+1).filter(n=>n!==previous?.size);
  const size=choices.length ? choices[random(choices.length)] : sizes[low];
  return {seed,size,streak,series:previous?.series ?? seed};
}

export function validRun(run,sizes){
  const uint=n=>Number.isInteger(n) && n>=0 && n<=0xffffffff;
  return run && uint(run.seed) && uint(run.series) && sizes.includes(run.size) &&
    Number.isSafeInteger(run.streak) && run.streak>=0;
}

// The starting order is random per run. Deal all the variants before repeating.
export function variant(series,index,items){
  const random=seededRandom(series);
  const order=items.slice();
  for(let i=order.length-1;i>0;i--){
    const j=random(i+1);
    [order[i],order[j]]=[order[j],order[i]];
  }
  return order[index%order.length];
}

// Timers advance only while the game is visible and no dialog is open.
// Re-rendering the HUD (including locale changes) never restarts the timer.
export function recordClock(get,t,pause,next,ready){
  const counter=get('record-countdown');
  const countdown=get('record-ready');
  const digit=get('record-digit');
  let phase,wasPaused=false;
  const timer=createCountdown(left=>{
    if(left>0) return display(left);
    const done=phase==='next' ? next : ready;
    reset();
    done();
  });
  function display(left){
    const seconds=Math.max(1,Math.ceil(left/1000));
    const node=phase==='next' ? counter : digit;
    const text=phase==='next' ? t('Наступний раунд за {seconds} с',{seconds}) : String(seconds);
    if(node.textContent!==text) node.textContent=text;
  }
  function reset(){
    timer.pause();
    phase=null;
    counter.hidden=countdown.hidden=true;
  }
  function prepare(){
    phase='ready';
    timer.reset(3000);
  }
  return {
    get waiting(){return phase==='ready';},
    start(resuming){
      reset();
      wasPaused=false;
      if(resuming && ready) prepare();
    },
    sync(won,finished){
      if(won && !phase){
        phase='next';
        timer.reset(5000);
      } else if(!finished && ready && wasPaused && !pause.paused && !phase){
        prepare();
      }
      wasPaused=pause.paused;
      if(!phase) return;
      counter.hidden=phase!=='next';
      countdown.hidden=phase!=='ready' || pause.paused;
      if(pause.paused) timer.pause();
      else {
        // Pausing in the last fraction of a tick can leave a zero balance.
        if(!timer.remaining()) timer.reset(1);
        timer.resume();
      }
      display(timer.remaining());
    },
    dispose:reset
  };
}
