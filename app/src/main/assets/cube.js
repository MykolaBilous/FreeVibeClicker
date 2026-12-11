import {faces, world} from './model.js';
const colors = ['#fffcf5','#ece8df','#f3eee5','#e9e6df','#ffffff','#e2ded5'];

// Each column is a world axis expressed in screen coordinates.
function spin(columns, yaw, pitch) {
  const cy=Math.cos(yaw), sy=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch);
  return columns.map(([x,y,z]) => {
    const depth=z*cy-x*sy;
    return [x*cy+z*sy,y*cp-depth*sp,y*sp+depth*cp];
  });
}
function orientation(yaw,pitch) {
  return spin([[1,0,0],[0,1,0],[0,0,1]],yaw,pitch);
}

export function createCube(canvas, onPiece, canInteract = () => false) {
  const context = canvas.getContext('2d');
  const pointers = new Map();
  let pieces = [], hitAreas = [];
  let gridSize = 7, zoom = 1, axes = orientation(-.66,-.38);
  let highlight, motion;
  let frame = 0, previousTime = 0, running = false, gestureMoved = false;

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
    const scale = Math.min(width, height) * .29 * zoom;
    function rotate([x,y,z]) {
      return [0,1,2].map(i=>axes[0][i]*x+axes[1][i]*y+axes[2][i]*z);
    }
    function screen(point) {
      const [x,y] = rotate(point);
      return [width/2+x*scale,height/2+y*scale];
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

    function drawArrow(face, arrow, distance, color) {
      const [dx,dy] = arrow.direction;
      const cells = arrow.path;
      const head = cells.at(-1);
      context.lineJoin = 'round';
      context.lineCap = 'round';
      context.strokeStyle = color;
      context.lineWidth = Math.max(2, scale/gridSize*.32);
      // Split each crossing exactly on the shared edge so hidden faces stay hidden.
      for (let i=Math.floor(distance); i<cells.length-1; i++) {
        const from=cells[i], to=cells[i+1];
        const start=world(from,gridSize), end=world(to,gridSize);
        const segments=[];
        if (from[0] === to[0]) segments.push([from[0],start,end,0,1]);
        else {
          const seam=start.map((n,k)=>(n+end[k]+(faces[from[0]].normal[k]+faces[to[0]].normal[k])/gridSize)/2);
          segments.push([from[0],start,seam,0,.5],[to[0],seam,end,.5,1]);
        }
        for (const [side,a,b,begin,finish] of segments) {
          if (faces[side] !== face || distance>=i+finish) continue;
          const t=Math.max(0,(distance-i-begin)/(finish-begin));
          path([screen(a.map((n,k)=>n+(b[k]-n)*t)),screen(b)]);
          context.stroke();
        }
      }
      if (faces[head[0]] !== face) return;
      const extent=Math.max(0,distance-cells.length+1);
      const x=head[1]+.5+dx*distance, y=head[2]+.5+dy*distance;
      path([project(face,head[1]+.5+dx*extent,head[2]+.5+dy*extent),project(face,x,y)]);
      context.stroke();
      path([[x+dx*.34,y+dy*.34],[x-dx*.18-dy*.3,y-dy*.18+dx*.3],
        [x-dx*.18+dy*.3,y-dy*.18-dx*.3]].map(point => project(face,...point)), true);
      context.fillStyle = color;
      context.fill();
    }
    hitAreas = [];
    faces.forEach((face,index) => {
      if (rotate(face.normal)[2] <= .001) return;
      path(square(face,0,0,gridSize),true);
      context.fillStyle = colors[index];
      context.fill();
      context.strokeStyle = '#b5b1aa';
      context.lineWidth = 1;
      context.stroke();
      context.beginPath();
      for (let cell = 1; cell < gridSize; cell++) {
        context.moveTo(...project(face, cell, 0));
        context.lineTo(...project(face, cell, gridSize));
        context.moveTo(...project(face, 0, cell));
        context.lineTo(...project(face, gridSize, cell));
      }
      context.strokeStyle = 'rgba(82, 94, 114, 0.34)';
      context.lineWidth = Math.max(0.8, Math.min(1.4, scale / gridSize * 0.08));
      context.stroke();
      for (const arrow of pieces.filter(piece => piece.path.some(cell => cell[0] === index))) {
        const blocked = motion?.arrow === arrow && !motion.release;
        const distance = blocked ? .19 * Math.sin(Math.PI * motion.elapsed / motion.duration) : 0;
        drawArrow(face,arrow,distance,arrow.goal ? '#cc263c' : blocked ? '#b26719' : highlight === arrow.id ? '#007fc9' : '#232733');
        for (const [side,x,y] of arrow.path) if (side === index) hitAreas.push({arrow,polygon:square(face,x,y,1)});
      }
      if (motion?.release) {
        const fraction = motion.elapsed / motion.duration;
        context.globalAlpha = 1-fraction;
        drawArrow(face,motion.arrow,fraction*(gridSize+motion.arrow.path.length),motion.arrow.goal ? '#cc263c' : '#007fc9');
        context.globalAlpha = 1;
      }
    });
  }

  function animate(now) {
    frame = 0;
    if (!running || !motion) return;
    if (previousTime) motion.elapsed += now-previousTime;
    previousTime = now;
    if (motion.elapsed >= motion.duration) motion = null;
    render();
    if (motion) frame = requestAnimationFrame(animate);
  }
  function startMotion(arrow, release) {
    motion = {arrow,release,elapsed:0,duration:release ? 480 : 250};
    previousTime = 0;
    if (running && !frame) frame = requestAnimationFrame(animate);
  }
  function contains(polygon, x, y) {
    const signs = polygon.map(([ax, ay], index) => {
      const [bx, by] = polygon[(index + 1) % polygon.length];
      return (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    });
    return signs.every(value => value >= 0) || signs.every(value => value <= 0);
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
      axes = spin(axes,dx*.012,-dy*.012);
    }
    pointers.set(event.pointerId, {x: event.clientX, y: event.clientY});
    render();
  });
  canvas.addEventListener('pointerup', event => {
    if (!pointers.delete(event.pointerId) || gestureMoved || !canInteract()) return;
    const bounds = canvas.getBoundingClientRect();
    const hit = hitAreas.find(({polygon}) => contains(polygon,event.clientX-bounds.left,event.clientY-bounds.top));
    if (hit) onPiece(hit.arrow);
  });
  canvas.addEventListener('lostpointercapture', event => pointers.delete(event.pointerId));
  new ResizeObserver(render).observe(canvas);

  return {
    load(level) {
      gridSize = level.size;
      pieces = level.pieces;
      motion = null;
      highlight = null;
      axes = orientation(-.66,-.38);
      zoom = 1;
      render();
    },
    update(remaining, selection) {
      pieces = remaining;
      highlight = selection?.id;
      render();
    },
    turn(direction) {
      const delta = {left:[-.52,0],right:[.52,0],up:[0,.52],down:[0,-.52]};
      axes = spin(axes,...delta[direction]);
      render();
    },
    show(piece) {
      axes = orientation(...faces[piece.face].view);
      zoom = 1;
      render();
    },
    release(piece) { startMotion(piece,true); },
    bump(piece) { startMotion(piece,false); },
    setRunning(active) {
      running = active;
      if (active && motion && !frame) frame = requestAnimationFrame(animate);
      if (!active) {
        cancelAnimationFrame(frame);
        frame = previousTime = 0;
        pointers.clear();
      }
    }
  };
}
