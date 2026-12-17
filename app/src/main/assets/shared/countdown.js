// Active-play time. Consumers own persistence, rewards and the expiry screen.
export function createCountdown(onTick) {
  let balance=0, started=null, interval;
  const remaining=()=>Math.max(0,balance-(started===null ? 0 : performance.now()-started));
  function pause() {
    balance=remaining();
    started=null;
    clearInterval(interval);
  }
  function tick() {
    const left=remaining();
    if(!left) pause();
    onTick(left);
  }
  return {
    remaining,pause,
    reset(ms) { pause(); balance=Math.max(0,ms); },
    resume() {
      if(started!==null || balance<=0) return;
      started=performance.now();
      interval=setInterval(tick,150);
    },
    adjust(ms) {
      const running=started!==null;
      pause();
      balance=Math.max(0,balance+ms);
      if(running) this.resume();
    }
  };
}
