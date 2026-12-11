import {gridSize} from './model.js';

const faces = [
  {origin: [-1,-1,1], u: [1,0,0], v: [0,1,0], normal: [0,0,1], view: [0,0]},
  {origin: [1,-1,1], u: [0,0,-1], v: [0,1,0], normal: [1,0,0], view: [-Math.PI/2,0]},
  {origin: [1,-1,-1], u: [-1,0,0], v: [0,1,0], normal: [0,0,-1], view: [Math.PI,0]},
  {origin: [-1,-1,-1], u: [0,0,1], v: [0,1,0], normal: [-1,0,0], view: [Math.PI/2,0]},
  {origin: [-1,-1,-1], u: [1,0,0], v: [0,0,1], normal: [0,-1,0], view: [0,-Math.PI/2]},
  {origin: [-1,1,1], u: [1,0,0], v: [0,0,-1], normal: [0,1,0], view: [0,Math.PI/2]}
];
const colors = ['#7965d9', '#3c82ac', '#ad5688', '#427e77', '#a16b43', '#665eaa'];

export function createCube(canvas, onTile, canInteract) {
  const context = canvas.getContext('2d');
  let yaw = -.48;
  let pitch = -.38;
  let hitAreas = [];
  let tiles = [];
  let highlight;
  let departure;
  let pointer;
  let frame = 0;
  let previousTime = 0;
  let elapsed = 0;
  let running = true;

  function render() {
    const {width, height} = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    const scale = Math.min(width, height) * .255;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);

    function rotate([x,y,z]) {
      const depth = -x * sy + z * cy;
      return [x * cy + z * sy, y * cp - depth * sp, y * sp + depth * cp];
    }
    function project(face, x, y) {
      const point = face.origin.map((value, index) =>
        value + (x * face.u[index] + y * face.v[index]) * 2 / gridSize);
      const [horizontal, vertical] = rotate(point);
      return [width / 2 + horizontal * scale, height / 2 + vertical * scale];
    }
    function path(points, closed = false) {
      context.beginPath();
      context.moveTo(...points[0]);
      for (const point of points.slice(1)) context.lineTo(...point);
      if (closed) context.closePath();
    }
    function square(face, x, y, size) {
      return [[x,y], [x+size,y], [x+size,y+size], [x,y+size]].map(point => project(face, ...point));
    }
    function drawTile(face, tile, offset = 0) {
      const x = tile.x + tile.dx * offset;
      const y = tile.y + tile.dy * offset;
      const selected = highlight?.id === tile.id;
      path(square(face, x + .10, y + .10, .80), true);
      context.fillStyle = selected ? '#dcffa3' : '#1b2039';
      context.fill();
      context.strokeStyle = selected ? '#f0ffc8' : '#ffffff70';
      context.lineWidth = 1;
      context.stroke();
      const {dx, dy} = tile;
      function arrowPoint(along, across) {
        return project(face, x + .5 + along * dx - across * dy, y + .5 + along * dy + across * dx);
      }
      context.strokeStyle = selected ? '#182433' : '#fff9ee';
      context.lineWidth = Math.max(1.5, scale * .027);
      context.lineCap = 'round';
      context.lineJoin = 'round';
      path([arrowPoint(-.23,0), arrowPoint(.22,0)]);
      context.stroke();
      path([arrowPoint(.04,-.15), arrowPoint(.22,0), arrowPoint(.04,.15)]);
      context.stroke();
    }

    hitAreas = [];
    faces.forEach((face, index) => {
      const depth = rotate(face.normal)[2];
      if (depth <= .001) return;
      path(square(face, 0, 0, gridSize), true);
      context.fillStyle = colors[index];
      context.fill();
      context.strokeStyle = '#e2dafaad';
      context.lineWidth = 1.4;
      context.stroke();
      context.strokeStyle = '#f8f0ff44';
      context.lineWidth = 1;
      for (let line = 1; line < gridSize; line++) {
        path([project(face, line, 0), project(face, line, gridSize)]);
        context.stroke();
        path([project(face, 0, line), project(face, gridSize, line)]);
        context.stroke();
      }
      for (const tile of tiles.filter(tile => tile.face === index)) {
        drawTile(face, tile);
        hitAreas.push({tile, polygon: square(face, tile.x, tile.y, 1)});
      }
      if (departure?.face === index) {
        context.globalAlpha = 1 - elapsed / 250;
        drawTile(face, departure, elapsed / 250 * (gridSize + .6));
        context.globalAlpha = 1;
      }
    });
  }

  function animate(now) {
    frame = 0;
    if (!running || !departure) return;
    if (previousTime) elapsed += now - previousTime;
    previousTime = now;
    if (elapsed >= 250) departure = null;
    render();
    if (departure) frame = requestAnimationFrame(animate);
  }
  function contains(polygon, x, y) {
    const signs = polygon.map(([ax, ay], index) => {
      const [bx, by] = polygon[(index + 1) % polygon.length];
      return (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    });
    return signs.every(value => value >= 0) || signs.every(value => value <= 0);
  }

  canvas.addEventListener('pointerdown', event => {
    if (!canInteract() || pointer || event.button !== 0) return;
    pointer = {id: event.pointerId, x: event.clientX, y: event.clientY, moved: false};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (pointer?.id !== event.pointerId || !canInteract()) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (!pointer.moved && Math.hypot(dx, dy) < 8) return;
    yaw -= dx * .012;
    pitch -= dy * .012;
    Object.assign(pointer, {x: event.clientX, y: event.clientY, moved: true});
    render();
  });
  canvas.addEventListener('pointerup', event => {
    if (pointer?.id !== event.pointerId) return;
    const tap = !pointer.moved;
    pointer = null;
    if (!tap || !canInteract()) return;
    const bounds = canvas.getBoundingClientRect();
    const hit = hitAreas.find(({polygon}) => contains(polygon, event.clientX - bounds.left, event.clientY - bounds.top));
    if (hit) onTile(hit.tile);
  });
  canvas.addEventListener('lostpointercapture', event => {
    if (pointer?.id === event.pointerId) pointer = null;
  });
  new ResizeObserver(render).observe(canvas);

  return {
    update(nextTiles, nextHighlight) {
      tiles = nextTiles;
      highlight = nextHighlight;
      render();
    },
    turn(direction) {
      if (direction === 'left') yaw += .58;
      if (direction === 'right') yaw -= .58;
      if (direction === 'up') pitch += .58;
      if (direction === 'down') pitch -= .58;
      render();
    },
    showFace(index) {
      [yaw, pitch] = faces[index].view;
      render();
    },
    release(tile) {
      departure = tile;
      elapsed = previousTime = 0;
      if (running && !frame) frame = requestAnimationFrame(animate);
    },
    clear() {
      departure = null;
      yaw = -.48;
      pitch = -.38;
    },
    setRunning(active) {
      running = active;
      if (active && departure && !frame) frame = requestAnimationFrame(animate);
      if (!active) {
        cancelAnimationFrame(frame);
        frame = previousTime = 0;
        pointer = null;
      }
    }
  };
}
