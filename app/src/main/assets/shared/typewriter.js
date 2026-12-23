// Keep the hidden suffix in the layout so the bubble never jumps while typing.
// The accessible text lives outside the animated spans and is read only once.
export function typewriter(words, rest, message) {
  let timer, length=0;
  function reveal(n) {
    length=n;
    words.textContent=message.slice(0,n);
    rest.textContent=message.slice(n);
  }
  function stop() {
    clearInterval(timer);
    timer=undefined;
  }
  function finish() {
    if (length===message.length) return false;
    stop();
    reveal(message.length);
    return true;
  }
  function pause(paused) {
    stop();
    if (paused || length===message.length) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) finish();
    else timer=setInterval(()=>{
      if (length+1>=message.length) finish();
      else reveal(length+1);
    },30);
  }
  reveal(0);
  pause(false);
  return {finish,stop,pause};
}
