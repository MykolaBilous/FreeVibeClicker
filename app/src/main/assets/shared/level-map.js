import {starLabel, starRow} from './campaign-stars.js';
import {showDialog} from './dialogs.js';

// The route uses a 400-unit canvas. Each illustrated scene spans ten stops.
export function showLevelMap(dialog, {scenes, best, completed, current, available, play, explainLock, t}) {
  const trail = dialog.querySelector('.level-trail');
  const height = scenes.length * 800;
  const stops = [];
  trail.style.aspectRatio = `400 / ${height}`;
  trail.replaceChildren();
  scenes.forEach(({art, x, mirrored}, i) => {
    const scene = document.createElement('div');
    scene.className = 'map-scene';
    scene.style.setProperty('--night-scene', `url("${art}-night.webp")`);
    scene.style.setProperty('--day-scene', `url("${art}.webp")`);
    if (mirrored) scene.style.transform = 'scaleX(-1)';
    scene.style.bottom = (i * 100 / scenes.length) + '%';
    trail.append(scene);
    x.forEach((left, j) => stops.push({
      x: mirrored ? 400 - left : left,
      y: height - i * 800 - 55 - j * 77
    }));
  });
  let path = `M${stops[0].x} ${stops[0].y}`, passed = path;
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i-1], b = stops[i];
    const mid = (a.y + b.y) / 2;
    path += ` C${a.x} ${mid} ${b.x} ${mid} ${b.x} ${b.y}`;
    if (i < current) passed = path;
  }
  trail.insertAdjacentHTML('beforeend', `<svg aria-hidden="true" viewBox="0 0 400 ${height}">
    <path d="${path}" class="trail-edge"/><path d="${path}" class="trail-line"/>
    <path d="${passed}" class="trail-done"/></svg>`);

  let active, selected;
  stops.forEach(({x, y}, index) => {
    const level = index + 1;
    const button = document.createElement('button');
    button.type = 'button';
    button.value = level;
    button.textContent = level;
    button.style.left = x / 4 + '%';
    button.style.top = y * 100 / height + '%';
    const locked = !available(level);
    const done = level <= completed;
    button.className = locked ? 'locked' : done ? 'passed' : 'upcoming';
    const state = locked ? 'Заблоковано' : done ? 'Виконано' : 'Доступно';
    const count = done && !locked && best?.(level);
    const label = `${t('Рівень')} ${level}, ${t(state)}`;
    button.setAttribute('aria-label', count ? `${label}, ${starLabel(count, t)}` : label);
    if (count) {
      button.classList.add('rated');
      button.append(starRow(count));
    }
    if (level === current) {
      button.setAttribute('aria-current', 'step');
      active = button;
    }
    if (locked) {
      button.setAttribute('aria-haspopup','dialog');
      button.setAttribute('aria-controls','locked-level');
      button.onclick = () => {
        selected = button;
        explainLock(level);
      };
      button.innerHTML += '<i class="lock-icon" aria-hidden="true"></i>';
    } else {
      button.onclick = () => {
        dialog.close();
        play(level);
      };
    }
    trail.append(button);
  });
  const locate = dialog.querySelector('#locate-level');
  locate.textContent = current;
  function center() {
    active.focus({preventScroll: true});
    active.scrollIntoView({block: 'center'});
  }
  locate.onclick = center;
  showDialog(dialog);
  center();
  preserveMapPosition(dialog, trail, () => selected);
}

// Remember the same point on the route even when rotation rescales the artwork.
function preserveMapPosition(dialog, trail, selection) {
  const viewport = trail.parentElement;
  let height = trail.clientHeight, visible = viewport.clientHeight, position, frame;
  function remember() {
    if (frame || height !== trail.clientHeight || visible !== viewport.clientHeight) return;
    const top = viewport.scrollTop;
    position = top <= 1 ? 0 : top + visible >= height - 1 ? 1 : (top + visible / 2) / height;
  }
  remember();
  viewport.addEventListener('scroll', remember);
  const observer = new ResizeObserver(() => {
    if (!dialog.open || (height === trail.clientHeight && visible === viewport.clientHeight)) return;
    // A dialog can restore focus at the edge of the old viewport. Keep that
    // stop visible when the new viewport shows fewer levels.
    const selected = selection();
    if (selected) {
      const point = parseFloat(selected.style.top) / 100;
      if (Math.abs(position - point) * height <= visible / 2) position = point;
    }
    height = trail.clientHeight;
    visible = viewport.clientHeight;
    const restore = () => { viewport.scrollTop = position * height - visible / 2; };
    restore();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      frame = 0;
      restore();
    });
  });
  observer.observe(viewport);
  observer.observe(trail);
  dialog.addEventListener('close', () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    viewport.removeEventListener('scroll', remember);
  }, {once: true});
}
