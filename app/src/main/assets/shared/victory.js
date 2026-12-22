import {starLabel, starRow} from './campaign-stars.js';

const firstStar = 180, interval = 255;
const colors = ['#ffb21b', '#fc5383', '#7855ea', '#009e99', '#318bf5', '#ff7846'];

// The result is already final. Only the presentation runs on this clock.
// Start alongside the last move, even if the view still has a completion callback.
export function bindFinale(board, {winDuration=1100, endFrame}, reveal) {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let frame, last, duration, elapsed=0;
  function stop(){
    cancelAnimationFrame(frame);
    frame=last=undefined;
  }
  function tick(now){
    frame=undefined;
    elapsed=Math.min(duration,elapsed+Math.max(0,now-(last ?? now)));
    last=now;
    endFrame?.(elapsed/duration);
    if(elapsed<duration) frame=requestAnimationFrame(tick);
    else reveal();
  }
  return {
    ready(lost,paused){
      if(duration===undefined){
        duration=reduced.matches ? 0 : lost ? 520 : winDuration;
        board.dataset.ending=lost ? 'loss' : 'win';
        board.style.setProperty('--ending-time',duration+'ms');
      }
      if(elapsed>=duration) return true;
      board.classList.toggle('ending-paused',paused);
      if(paused) stop();
      else if(frame===undefined) frame=requestAnimationFrame(tick);
      return false;
    },
    reset(){
      stop();
      elapsed=0;
      duration=undefined;
      delete board.dataset.ending;
      board.style.removeProperty('--ending-time');
      board.classList.remove('ending-paused');
    }
  };
}

function confetti(overlay) {
  const layer = document.createElement('div');
  layer.className = 'victory-confetti';
  layer.setAttribute('aria-hidden', 'true');
  overlay.append(layer);
  const {width, height} = overlay.getBoundingClientRect();
  const animations = [];
  for (let i = 0; i < 64; i++) {
    const side = i % 2 ? 1 : -1;
    const piece = document.createElement('i');
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.left = side > 0 ? '0' : '100%';
    layer.append(piece);
    // Two side jets. Gravity brings each ribbon back down past the board.
    const rise = (.4 + Math.random() * .58) * height;
    const travel = side * width * (.14 + Math.random() * .96);
    const spin = side * (360 + Math.random() * 600);
    const frames = Array.from({length: 21}, (_, j) => {
      const t = j / 20;
      const x = travel * t * (1.5 - .5*t);
      const y = -4 * rise * t * (1-t) + .37 * height * t*t;
      return {
        transform: `translate(${x}px,${y}px) rotate(${spin*t}deg) rotateX(${spin*t*1.6}deg)`,
        opacity: Math.min(1, (1-t)*6)
      };
    });
    animations.push(piece.animate(frames, {
      duration: 1450 + Math.random()*650, delay: Math.random()*230, fill: 'both'
    }));
  }
  Promise.allSettled(animations.map(a => a.finished)).then(() => layer.remove());
  return layer;
}

// A zero rating celebrates an unranked win. Reset between boards or on exit.
export function bindVictory(overlay, rating, t) {
  let active = false, layer, currentAudio;
  function reset() {
    if (!active) return;
    active = false;
    layer?.remove();
    layer = undefined;
    currentAudio?.stopJingles?.();
    currentAudio = undefined;
    overlay.classList.remove('is-victory');
    rating.replaceChildren();
    rating.hidden = true;
  }
  function show(count = 0, audio) {
    if (count) rating.setAttribute('aria-label', starLabel(count, t));
    if (active) return;
    active = true;
    currentAudio = audio;
    rating.hidden = !count;
    if (count) {
      const row = starRow(count);
      [...row.children].forEach((star, i) => {
        star.style.animationDelay = (firstStar + interval*i) + 'ms';
      });
      rating.replaceChildren(row);
    }
    overlay.classList.add('is-victory');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && Element.prototype.animate) {
      layer = confetti(overlay);
    }
    try { audio?.victory?.(count); } catch { /* Audio is optional. */ }
  }
  return {show, reset};
}
