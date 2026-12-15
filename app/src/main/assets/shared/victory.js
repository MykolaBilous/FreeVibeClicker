import {starLabel, starRow} from './campaign-stars.js';

const firstStar = 180, interval = 255;
const colors = ['#ffb21b', '#fc5383', '#7855ea', '#009e99', '#318bf5', '#ff7846'];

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

function fanfare(audio, count, notes) {
  if (!audio || audio.state !== 'running') return;
  const start = audio.currentTime;
  function bell(hz, ms, gain, decay) {
    const at = start + ms/1000;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = hz;
    volume.gain.setValueAtTime(0, at);
    volume.gain.linearRampToValueAtTime(gain, at + .012);
    volume.gain.exponentialRampToValueAtTime(.0001, at + decay);
    tone.connect(volume).connect(audio.destination);
    tone.start(at);
    tone.stop(at + decay + .02);
    notes.push(tone);
  }
  bell(392, 0, .055, .36);
  bell(493.88, 85, .045, .35);
  const chimes = [523.25, 659.25, 783.99].slice(0, count || 3);
  chimes.forEach((hz, i) => {
    const delay = firstStar + 125 + interval*i;
    bell(hz, delay, .078, .6);
    bell(hz*2, delay, .023, .3);
  });
  const end = firstStar + 80 + interval*chimes.length;
  bell(523.25, end, .038, .75);
  bell(1046.5, end, .055, .82);
}

// Pass the game's unlocked AudioContext only when sound is enabled.
// A zero rating celebrates an unranked win. Reset between boards or on exit.
export function bindVictory(overlay, rating, t) {
  let active = false, layer;
  const notes = [];
  function reset() {
    if (!active) return;
    active = false;
    layer?.remove();
    layer = undefined;
    for (const tone of notes.splice(0)) tone.stop();
    overlay.classList.remove('is-victory');
    rating.replaceChildren();
    rating.hidden = true;
  }
  function show(count = 0, audio) {
    if (count) rating.setAttribute('aria-label', starLabel(count, t));
    if (active) return;
    active = true;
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
    try { fanfare(audio, count, notes); } catch { /* Audio is optional. */ }
  }
  return {show, reset};
}
