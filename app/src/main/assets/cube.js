import {add} from './model.js';

const palette = [
  ['#ae98f2', '#573aa2'], ['#5fd5b1', '#18775e'], ['#f6b088', '#a14934'],
  ['#79aef7', '#315da8'], ['#f4cf70', '#9b6820'], ['#e893b1', '#a03765']
];
const axisVector = (axis, sign = 1) => [0, 1, 2].map(index => index === axis ? sign : 0);

function makeMesh(piece) {
  const faces = [];
  function box(low, high) {
    for (let axis = 0; axis < 3; axis++) {
      const u = (axis + 1) % 3;
      const v = (axis + 2) % 3;
      for (const sign of [-1, 1]) {
        const points = [[0,0], [1,0], [1,1], [0,1]].map(([a,b]) => {
          const point = [...low];
          if (sign > 0) point[axis] = high[axis];
          if (a) point[u] = high[u];
          if (b) point[v] = high[v];
          return point;
        });
        faces.push({points, normal: axisVector(axis, sign)});
      }
    }
  }

  const radius = .225;
  for (let index = 0; index < piece.path.length - 1; index++) {
    const point = piece.path[index];
    const next = piece.path[index + 1];
    const toward = next.map((value, axis) => value - point[axis]);
    const last = index === piece.path.length - 2;
    const start = point;
    const end = add(next, toward, last ? -.24 : .04);
    box(start.map((value, axis) => Math.min(value, end[axis]) - radius),
      start.map((value, axis) => Math.max(value, end[axis]) + radius));
  }

  const head = piece.path.at(-1);
  const direction = piece.direction;
  const axis = direction.findIndex(value => value);
  const u = axisVector((axis + 1) % 3);
  const v = axisVector((axis + 2) % 3);
  const base = add(head, direction, -.14);
  const tip = add(head, direction, .47);
  const ring = [[-1,-1], [1,-1], [1,1], [-1,1]].map(([a,b]) =>
    add(add(base, u, a * .39), v, b * .39));
  faces.push({points: ring, normal: add([0,0,0], direction, -1)});
  const sides = [add([0,0,0], v, -1), u, v, add([0,0,0], u, -1)];
  ring.forEach((point, index) => faces.push({
    points: [point, ring[(index + 1) % ring.length], tip],
    normal: add(sides[index], direction, .64)
  }));
  return faces;
}

function pointInPolygon(points, x, y) {
  const signs = points.map(([ax, ay], index) => {
    const [bx, by] = points[(index + 1) % points.length];
    return (bx - ax) * (y - ay) - (by - ay) * (x - ax);
  });
  return signs.every(value => value >= 0) || signs.every(value => value <= 0);
}

export function createCube(canvas, onPiece, canInteract = () => false) {
  const context = canvas.getContext('2d');
  const pointers = new Map();
  let pitch = -.43;
  let yaw = -.55;
  let zoom = 1;
  let size = 3;
  let pieces = [];
  let meshes = new Map();
  let highlight;
  let hittable = [];
  let frame = 0;
  let running = false;
  let previousTime = 0;
  let motions = new Map();
  let gestureMoved = false;

  function render() {
    const {width, height} = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    const pixelWidth = Math.round(width * ratio), pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    const scale = Math.min(width, height) * .67 / size * zoom;
    const middle = (size - 1) / 2;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);

    function rotate([x, y, z]) {
      const depth = z * cy - x * sy;
      return [x * cy + z * sy, y * cp - depth * sp, y * sp + depth * cp];
    }
    function project(point, direction, offset) {
      const moved = add(point, direction, offset).map(value => value - middle);
      const [x, y, z] = rotate(moved);
      return [width / 2 + x * scale, height * .48 + y * scale, z];
    }

    const shadow = context.createRadialGradient(width / 2, height * .83, 1,
      width / 2, height * .83, Math.min(width, height) * .29);
    shadow.addColorStop(0, '#745cad37');
    shadow.addColorStop(1, '#745cad00');
    context.save();
    context.translate(0, height * .83);
    context.scale(1, .27);
    context.translate(0, -height * .83);
    context.fillStyle = shadow;
    context.fillRect(0, 0, width, height);
    context.restore();

    const surfaces = [];
    const actors = [...pieces, ...[...motions.values()].filter(motion => motion.departing).map(motion => motion.piece)];
    for (const piece of actors) {
      const motion = motions.get(piece.id);
      const fraction = motion ? motion.elapsed / motion.duration : 0;
      const offset = motion?.departing ? (size + 3) * fraction ** 1.45 :
        motion ? motion.distance * Math.sin(fraction * Math.PI) : 0;
      const opacity = motion?.departing ? Math.min(1, (1 - fraction) * 3) : 1;
      const [color, edge] = highlight === piece.id ? ['#fff2a1', '#896b24'] : palette[piece.id % palette.length];
      for (const {points, normal} of meshes.get(piece.id)) {
        const [nx, ny, nz] = rotate(normal);
        if (nz <= .0001) continue;
        const vertices = points.map(point => project(point, piece.direction, offset));
        const depth = vertices.reduce((sum, vertex) => sum + vertex[2], 0) / vertices.length;
        const shade = Math.max(0, Math.min(.48, .23 + nx * .11 + ny * .15 - nz * .12));
        surfaces.push({piece, vertices, depth, color, edge, shade, opacity, flying: motion?.departing});
      }
    }
    surfaces.sort((a, b) => a.depth - b.depth);
    hittable = [];
    for (const surface of surfaces) {
      const {vertices} = surface;
      context.beginPath();
      context.moveTo(vertices[0][0], vertices[0][1]);
      for (const [x, y] of vertices.slice(1)) context.lineTo(x, y);
      context.closePath();
      context.globalAlpha = surface.opacity;
      context.fillStyle = surface.color;
      context.fill();
      context.globalAlpha = surface.opacity * surface.shade;
      context.fillStyle = surface.edge;
      context.fill();
      context.globalAlpha = surface.opacity * .32;
      context.strokeStyle = surface.edge;
      context.lineWidth = .85;
      context.lineJoin = 'round';
      context.stroke();
      if (!surface.flying) hittable.push(surface);
    }
    context.globalAlpha = 1;
  }

  function animate(now) {
    frame = 0;
    if (!running || !motions.size) return;
    if (previousTime) {
      for (const [id, motion] of motions) {
        motion.elapsed += now - previousTime;
        if (motion.elapsed >= motion.duration) motions.delete(id);
      }
    }
    previousTime = now;
    render();
    if (motions.size) frame = requestAnimationFrame(animate);
    else previousTime = 0;
  }

  function startMotion(piece, departing, distance) {
    motions.set(piece.id, {piece, departing, distance, elapsed: 0, duration: departing ? 420 : 215});
    if (running && !frame) frame = requestAnimationFrame(animate);
  }

  canvas.addEventListener('pointerdown', event => {
    if (!canInteract() || event.button !== 0 || pointers.size >= 2) return;
    gestureMoved = pointers.size > 0;
    pointers.set(event.pointerId, {x: event.clientX, y: event.clientY});
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    const previous = pointers.get(event.pointerId);
    if (!previous || !canInteract()) return;
    const dx = event.clientX - previous.x, dy = event.clientY - previous.y;
    if (!gestureMoved && Math.hypot(dx, dy) < 7) return;
    gestureMoved = true;
    const other = [...pointers].find(([id]) => id !== event.pointerId)?.[1];
    if (other) {
      const oldDistance = Math.hypot(previous.x - other.x, previous.y - other.y);
      const newDistance = Math.hypot(event.clientX - other.x, event.clientY - other.y);
      if (oldDistance > 0) zoom = Math.max(.72, Math.min(1.5, zoom * newDistance / oldDistance));
    } else {
      yaw -= dx * .012;
      pitch -= dy * .012;
    }
    pointers.set(event.pointerId, {x: event.clientX, y: event.clientY});
    render();
  });
  canvas.addEventListener('pointerup', event => {
    if (!pointers.delete(event.pointerId) || gestureMoved || !canInteract()) return;
    const bounds = canvas.getBoundingClientRect();
    const hit = hittable.findLast(({vertices}) =>
      pointInPolygon(vertices, event.clientX - bounds.left, event.clientY - bounds.top));
    if (hit) onPiece(hit.piece);
  });
  canvas.addEventListener('lostpointercapture', event => pointers.delete(event.pointerId));
  new ResizeObserver(render).observe(canvas);

  return {
    load(level) {
      size = level.size;
      pieces = level.pieces;
      meshes = new Map(pieces.map(piece => [piece.id, makeMesh(piece)]));
      motions = new Map();
      yaw = -.55;
      pitch = -.43;
      zoom = 1;
      render();
    },
    update(remaining, selection) {
      pieces = remaining;
      highlight = selection?.id;
      render();
    },
    turn(direction) {
      if (direction === 'left') yaw += .52;
      if (direction === 'right') yaw -= .52;
      if (direction === 'up') pitch += .52;
      if (direction === 'down') pitch -= .52;
      render();
    },
    show(piece) {
      const [x, y, z] = piece.direction;
      yaw = y ? -.55 : Math.atan2(-x, z);
      pitch = y * Math.PI / 2;
      zoom = 1;
      render();
    },
    release(piece) { startMotion(piece, true, 0); },
    bump(piece, distance) { startMotion(piece, false, Math.min(.58, .26 + distance * .12)); },
    setRunning(active) {
      running = active;
      if (active && motions.size && !frame) frame = requestAnimationFrame(animate);
      if (!active) {
        cancelAnimationFrame(frame);
        frame = previousTime = 0;
        pointers.clear();
      }
    }
  };
}
