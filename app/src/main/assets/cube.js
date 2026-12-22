import {bindGestures} from './shared/gestures.js';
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
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let pieces = [], faceHits = [];
  let cellOwners = new Map();
  let gridSize = 7, zoom, panX, panY, axes;
  let highlight, motion;
  let frame = 0, previousTime = 0, running = false;

  function resetView() {
    axes = orientation(-.66,-.38);
    panX = panY = 0;
    zoom = 1;
  }
  resetView();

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
    const scale = Math.min(width, height) * .34 * zoom;
    function rotate([x,y,z]) {
      return [0,1,2].map(i=>axes[0][i]*x+axes[1][i]*y+axes[2][i]*z);
    }
    function screen(point) {
      const [x,y] = rotate(point);
      return [width/2+panX+x*scale,height/2+panY+y*scale];
    }
    function project(face, x, y) {
      const point = face.origin.map((value, index) =>
        value + (x * face.u[index] + y * face.v[index]) * 2 / gridSize);
      const [horizontal, vertical] = rotate(point);
      return [width / 2 + panX + horizontal * scale, height / 2 + panY + vertical * scale];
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
      context.lineWidth = Math.max(.8, scale/gridSize*.32);
      context.beginPath();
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
          context.moveTo(...screen(t ? a.map((n,k)=>n+(b[k]-n)*t) : a));
          context.lineTo(...screen(b));
        }
      }
      context.stroke();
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
    // A single band of sunlight travels across all visible faces as the goal leaves.
    let glint;
    if (motion?.complete && !reduced.matches) {
      const t = (motion.elapsed - 170) / (motion.duration + motion.hold - 170);
      if (t > 0) {
        const span = Math.min(width,height) * .6;
        const x = t * (width + height + 2*span) - span;
        glint = context.createLinearGradient(x-span,0,x,span);
        glint.addColorStop(0,'#ffbb2900');
        glint.addColorStop(.36,'#ffbe4199');
        glint.addColorStop(.5,'#fffbd4');
        glint.addColorStop(.64,'#ffbe4199');
        glint.addColorStop(1,'#ffbb2900');
      }
    }
    faceHits = [];
    faces.forEach((face,index) => {
      if (rotate(face.normal)[2] <= .001) return;
      const corners=square(face,0,0,gridSize);
      faceHits.push({index,corners});
      path(corners,true);
      context.fillStyle = colors[index];
      context.fill();
      if (glint) {
        context.fillStyle = glint;
        context.fill();
      }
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

      }
      if (motion?.release && motion.elapsed < motion.duration) {
        const fraction = motion.elapsed / motion.duration;
        context.globalAlpha = 1-fraction;
        drawArrow(face,motion.arrow,fraction*(gridSize+motion.arrow.path.length+2),motion.arrow.goal ? '#cc263c' : '#007fc9');
        context.globalAlpha = 1;
      }
    });
  }

  function animate(now) {
    frame = 0;
    if (!running || !motion) return;
    if (previousTime) motion.elapsed += Math.min(64,now-previousTime);
    previousTime = now;
    if (motion.elapsed >= motion.duration + motion.hold) {
      const complete=motion.complete;
      motion=null;
      complete?.();
    }
    render();
    if (motion) frame = requestAnimationFrame(animate);
  }
  function startMotion(arrow, release, complete) {
    motion = {arrow,release,elapsed:0,complete,duration:release ? 480 : 250,hold:complete ? 350 : 0};
    previousTime = 0;
    if (running && !frame) frame = requestAnimationFrame(animate);
  }
  function pickCell(x,y) {
    for (const {index,corners:[origin,right,,bottom]} of faceHits) {
      const ax=right[0]-origin[0], ay=right[1]-origin[1];
      const bx=bottom[0]-origin[0], by=bottom[1]-origin[1];
      const px=x-origin[0], py=y-origin[1], determinant=ax*by-ay*bx;
      const u=(px*by-py*bx)/determinant, v=(ax*py-ay*px)/determinant;
      if (u>=0 && u<1 && v>=0 && v<1) return cellOwners.get([index,Math.floor(u*gridSize),Math.floor(v*gridSize)].join(','));
    }
  }

  function positionView(x, y, {width, height} = canvas.getBoundingClientRect()) {
    const limit = Math.min(width, height) * .6 * zoom;
    panX = Math.max(-limit, Math.min(limit, x));
    panY = Math.max(-limit, Math.min(limit, y));
  }

  function magnify(factor, x, y) {
    const box = canvas.getBoundingClientRect();
    const offsetX = x - box.left - box.width/2, offsetY = y - box.top - box.height/2;
    const before = zoom;
    zoom = Math.max(.8, Math.min(Math.max(3, gridSize*.9), zoom*factor));
    positionView(offsetX + (panX-offsetX)*zoom/before, offsetY + (panY-offsetY)*zoom/before, box);
  }

  const gestures = bindGestures(canvas,{
    canInteract,render,magnify,
    pan(dx,dy){ positionView(panX+dx,panY+dy); },
    rotate(turn){
      const cos = Math.cos(turn), sin = Math.sin(turn);
      axes = axes.map(([x,y,z]) => [x*cos-y*sin, x*sin+y*cos, z]);
    },
    drag(dx,dy){ axes = spin(axes,dx*.012,-dy*.012); },
    tap(event){
      const bounds = canvas.getBoundingClientRect();
      const hit = pickCell(event.clientX-bounds.left,event.clientY-bounds.top);
      if (hit) onPiece(hit);
    }
  });
  const observer=new ResizeObserver(render);observer.observe(canvas);

  return {
    dispose(){running=false;cancelAnimationFrame(frame);frame=0;gestures.dispose();observer.disconnect();motion=null;pieces=[];faceHits=[];cellOwners.clear();},
    load(level) {
      gestures.clear();
      gridSize = level.size;
      pieces = level.pieces;
      cellOwners.clear();
      motion = null;
      highlight = null;
      resetView();
      render();
    },
    recenter() {
      gestures.clear();
      resetView();
      render();
    },
    update(remaining, selection) {
      if (remaining !== pieces || !cellOwners.size) {
        cellOwners = new Map();
        for (const piece of remaining) for (const cell of piece.path) cellOwners.set(cell.join(','),piece);
      }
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
      panX = panY = 0;
      const {width,height}=canvas.getBoundingClientRect();
      const scale=Math.min(width,height)*.34;
      zoom=Math.max(1,Math.min(gridSize*.9,gridSize*22/(2*scale)));
      if (zoom>1) {
        const [,x,y]=piece.path.at(-1);
        panX=(1-(2*x+1)/gridSize)*scale*zoom;
        panY=(1-(2*y+1)/gridSize)*scale*zoom;
      }
      render();
    },
    release(piece, complete) {
      startMotion(piece,true,complete);
    },
    bump(piece) { startMotion(piece,false); },
    setRunning(active) {
      running = active;
      if (active && motion && !frame) frame = requestAnimationFrame(animate);
      if (!active) {
        cancelAnimationFrame(frame);
        frame = previousTime = 0;
        gestures.clear();
      }
    }
  };
}
