export function levelTasksMarkup(rows) {
  return `
    <section class="level-tasks" aria-labelledby="level-tasks-title">
      <h2>
        <button id="level-tasks-toggle" class="level-tasks-toggle" type="button" aria-expanded="true" aria-controls="level-task-list">
          <svg class="menu-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>
          </svg>
          <span id="level-tasks-title">Задачі рівня</span>
          <span class="level-tasks-chevron" aria-hidden="true"></span>
        </button>
      </h2>
      <ul id="level-task-list">${rows}</ul>
    </section>`;
}

const previewDuration = 4000;
const motion = {duration: 340, easing: 'cubic-bezier(.4,0,.16,1)', fill: 'both'};

// Keep the expanded text at its natural width while the card folds towards
// the top right. Icons and counts travel to their actual compact positions.
function foldAnimations(panel) {
  const moving = [...panel.querySelectorAll('.task-mark, .task-count')];
  panel.classList.add('is-collapsed');
  const compact = panel.getBoundingClientRect();
  const targets = moving.map(node => node.getBoundingClientRect());
  panel.classList.remove('is-collapsed');
  panel.classList.add('is-folding');
  const expanded = panel.getBoundingClientRect();
  const origins = moving.map(node => node.getBoundingClientRect());
  panel.style.setProperty('--expanded-width', panel.querySelector('ul').getBoundingClientRect().width + 'px');
  const size = rect => ({width: rect.width + 'px', height: rect.height + 'px'});
  // Give the labels a head start so the icons never sweep across readable text.
  const travel = (node, from, to) => node.animate([from, {...from, offset: .12}, to], motion);
  const animations = [travel(panel, size(expanded), size(compact))];
  moving.forEach((node, i) => {
    const from = origins[i], to = targets[i];
    const dx = to.right - from.right, dy = to.top - from.top;
    const transform = `translate(${dx}px, ${dy}px) scale(${to.width / from.width})`;
    const compactOnly = node.classList.contains('task-count-compact');
    animations.push(travel(node,
      {transform: 'none', opacity: compactOnly ? 0 : 1},
      {transform, opacity: 1}
    ));
  });
  for (const node of panel.querySelectorAll('h2, .task-title, progress, .task-lock')) {
    animations.push(node.animate([{opacity: 1}, {opacity: 0, offset: .17}, {opacity: 0}], motion));
  }
  return animations;
}

export function bindLevelTasks(root) {
  const panel = root.querySelector('.level-tasks');
  const button = root.querySelector('#level-tasks-toggle');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let animations = [];
  let remaining = 0, started, timer;

  function settle() {
    const expanded = button.getAttribute('aria-expanded') === 'true';
    panel.classList.toggle('is-collapsed', !expanded);
    panel.classList.remove('is-folding');
    panel.style.removeProperty('--expanded-width');
    for (const animation of animations) {
      animation.onfinish = null;
      animation.cancel();
    }
    animations = [];
  }
  function setExpanded(expanded) {
    button.setAttribute('aria-expanded', String(expanded));
    if (reduceMotion.matches) return settle();
    if (!animations.length) {
      animations = foldAnimations(panel);
      animations[0].onfinish = settle;
    } else {
      // A second tap before the first frame must not rewind to the far end.
      const time = animations[0].currentTime;
      if (expanded ? time <= 0 : time >= motion.duration) return settle();
    }
    for (const animation of animations) {
      animation.playbackRate = expanded ? -1 : 1;
      animation.play();
    }
  }
  function stopPreview() {
    clearTimeout(timer);
    timer = undefined;
    remaining = 0;
  }
  function setRunning(running) {
    if (timer !== undefined && !running) {
      clearTimeout(timer);
      timer = undefined;
      remaining = Math.max(1, remaining - (performance.now() - started));
    } else if (running && remaining > 0 && timer === undefined) {
      started = performance.now();
      timer = setTimeout(() => {
        stopPreview();
        setExpanded(false);
      }, remaining);
    }
  }
  button.onclick = () => {
    stopPreview();
    setExpanded(button.getAttribute('aria-expanded') !== 'true');
  };
  return {
    reset(autoCollapse,hidden=false) {
      stopPreview();
      panel.hidden = hidden;
      button.setAttribute('aria-expanded', String(!hidden));
      settle();
      if (autoCollapse && !hidden) remaining = previewDuration;
    },
    setRunning,
    dispose() {
      stopPreview();
      settle();
    }
  };
}
