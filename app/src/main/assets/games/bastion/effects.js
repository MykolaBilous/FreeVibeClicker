import {distanceOf, getTrack, headProgress, sampleTrack, shellPose} from './model.js';
import {tile} from './art.js';
import {obstacle, tower, zone} from './adventure.js';

// Tint, animation, start/end pitch (Hz), length (ms), texture, optional delayed notes.
export const cues = {
  lightning: ['#fff490','spark',1350,160,205,0.58,[1,1.6,0.8]],
  laser: ['#ff6779','spark',1680,155,230,0.07],
  void: ['#c69aff','sink',390,60,390,0.24],
  reverse: ['#72ffe0','rewind',160,640,315,0.09,[1,0.75]],
  rainbow: ['#fff','spectrum',580,650,350,0,[1,1.25,1.5,2]],
  blast: ['#ff883b','burst',170,58,260,0.65],
  prism: ['#edabff','spectrum',870,1020,315,0,[1,1.5,2]],
  bomb: ['#ffac42','burst',205,52,330,0.79,[1,0.7]],
  clock: ['#89ffd6','dial',720,560,270,0.12,[1,0.6]],
  treasure: ['#ffe363','glint',880,880,310,0,[1,1.5,2]],
  armor: ['#ffe5b2','chips',630,250,175,0.38,[1,1.63]],
  ice: ['#bcfbff','chips',1390,990,245,0.32,[1,1.41,0.87]],
  shift: ['#ffadfa','spectrum',490,835,180,0.02],
  curse: ['#ff6693','sink',296,116,275,0.3,[1,1.06]],
  bounce: ['#b4ffff','spark',980,1450,128,0.08],
  shield: ['#ffd3ad','chips',350,110,180,0.45],
  gear: ['#ffd283','chips',426,189,210,0.37,[1,0.75]],
  roots: ['#b7f96c','leaf',220,100,290,0.74,[1,1.32]],
  magnet: ['#ed99ff','sink',186,525,218,0.04,[1,1.045]],
  flood: ['#6fefff','foam',310,780,295,0.22,[1,0.72,1.27]],
  lava: ['#ff7534','burst',132,72,360,0.73,[1,1.45]],
  frost: ['#b3f7ff','snow',950,1350,330,0.15,[1,1.5]],
  wind: ['#cdefff','swirl',200,385,345,0.8],
  rift: ['#cc9eff','swirl',125,540,385,0.18,[1,1.5]],
  warp: ['#ab8bff','swirl',null,null,260],
  fast: ['#ffdf69','rush',290,685,235,0.2],
  slow: ['#87eaff','rewind',650,220,258,0.18],
  switch: ['#a5fffa','dial',355,540,182,0.15,[1,1.25]],
  twins: ['#69ecff','swirl',285,392,280,0.12,[1,1.5]],
  warning: ['#ff8248','crown',415,294,325,0.05,[1,0.8]],
  ready: ['#ffe2a1','glint',660,730,226,0,[1,1.5]],
  arm: ['#fff2a4','swirl',360,820,165,0.05],
  launch: ['#fff6c3','spark',240,95,145,0.44],
  phase: ['#ff856d','crown',169,100,420,0.27,[1,1.5,2]],
  rescue: ['#a1ffe4','rewind',175,740,425,0.08,[1,1.25,1.5]],
  victory: ['#ffd981','crown',392,494,395,0,[1,1.25,1.5,2]]
};

const tau = 2*Math.PI;

// Short swept tones with warm band-shaped transients. Generate once per audio context.
export function synthesize(name, rate) {
  const [,,from,to,ms,noise,chord = [1]] = cues[name];
  const length = Math.round(rate*ms/1000);
  const pcm = new Float32Array(length);
  if (from === null) return pcm;
  const heavy = to <= 120 && noise >= 0.24;
  const chime = noise === 0;
  let seed = (Math.round(from*to) ^ 0x9e3779b9) >>> 0;
  for (let k=0;k<chord.length;k++) {
    const start = Math.floor(length*k*0.58/chord.length);
    const span = Math.max(1,length-start);
    let phase = 0, low1 = 0, low2 = 0;
    for (let i=start;i<length;i++) {
      const t = (i-start)/span;
      const hz = (to+(from-to)*(1-t)**2.6)*chord[k];
      phase += tau*hz/rate;
      seed = (Math.imul(1664525,seed)+1013904223) >>> 0;
      const white = seed/2147483648-1;
      const cut = Math.min(0.42,0.06+hz/4200);
      low1 += (white-low1)*cut;
      low2 += (low1-low2)*Math.min(0.5,cut*1.35);
      const grain = (from > 620 ? low1-low2*0.65 : low2*1.9)*(1-t)**0.7;
      let body = Math.sin(phase)+0.28*Math.sin(phase*2)*(1-t);
      if (heavy) body += 0.45*Math.sin(phase*0.5);
      else if (chime) body += 0.14*Math.sin(phase*3.01)*(1-t)**1.5;
      const attack = Math.min(1,(i-start)/(rate*0.0055));
      const smooth = 0.5-0.5*Math.cos(Math.PI*attack);
      const env = smooth*(1-t)**1.85;
      pcm[i] += env*(body*(1-noise*0.62)+grain*noise*0.9)*(0.5/Math.sqrt(chord.length));
    }
  }
  let peak = 0;
  for (let i=0;i<length;i++) peak = Math.max(peak,Math.abs(pcm[i]));
  if (peak > 1e-6) {
    const target = Math.min(0.68,Math.max(0.42,peak));
    const drive = 1.15/peak;
    const norm = target/Math.tanh(1.15);
    for (let i=0;i<length;i++) pcm[i] = Math.tanh(pcm[i]*drive)*norm;
  }
  return pcm;
}

// Physical turret cannon shot, stone/ceramic shell clack and mechanical breech reload.
export function actionSound(kind, rate) {
  const ms = kind === 'cannon' ? 150 : kind === 'reload' ? 115 : 85;
  const length = Math.round(rate*ms/1000);
  const pcm = new Float32Array(length);
  let seed = (kind.charCodeAt(0)*7919) >>> 0;
  const addVoice = (startMs, durMs, f0, f1, amp, noiseAmt = 0) => {
    const i0 = Math.round(rate*startMs/1000);
    const n = Math.min(length-i0,Math.round(rate*durMs/1000));
    let phase = 0, low = 0;
    for (let j=0;j<n;j++) {
      const t = j/Math.max(1,n);
      const hz = f1+(f0-f1)*(1-t)**2.4;
      phase += tau*hz/rate;
      seed = (Math.imul(1664525,seed)+1013904223) >>> 0;
      const white = seed/2147483648-1;
      low += (white-low)*0.22;
      const att = 0.5-0.5*Math.cos(Math.PI*Math.min(1,j/(rate*0.003)));
      const env = att*(1-t)**2.2;
      const tone = Math.sin(phase)+0.32*Math.sin(phase*1.68)*(1-t);
      pcm[i0+j] += env*(tone*(1-noiseAmt)+low*noiseAmt*1.8)*amp;
    }
  };
  if (kind === 'cannon') {
    addVoice(0,145,225,72,0.52,0.28);
    addVoice(4,90,460,190,0.24,0.18);
  } else if (kind === 'reload') {
    addVoice(0,65,330,275,0.42,0.1);
    addVoice(42,70,490,430,0.44,0.08);
  } else {
    addVoice(0,80,530,395,0.48,0.06);
    addVoice(0,52,1140,980,0.2,0);
  }
  return pcm;
}

const rainbow = ['#ff6293','#ffbd57','#f9ff87','#7cffa3','#5fedff','#9f98ff','#ed91ff'];

const impactArt = {bomb:3,blast:3,lava:3,ice:4,frost:4,armor:5,bounce:5,shield:5,
  gear:5,treasure:5,ready:5,victory:5,lightning:6,magnet:6,void:7,curse:7,rift:7,flood:8};

function paint(ctx, fx, p, magic) {
  const [color, shape] = cues[fx.name];
  const ease = 1-(1-p)**3;
  const radius = 11 + 19*ease;
  ctx.save();
  ctx.translate(fx.x,fx.y);
  ctx.rotate(fx.angle);
  ctx.globalAlpha = (1-p)**1.4;
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.strokeStyle = ctx.fillStyle = color;
  const image = impactArt[fx.name];
  if (fx.name === 'warp' && magic?.ready) {
    tile(ctx,magic,3,6,0,0,36*ease);
    ctx.restore();
    return;
  }
  if (image !== undefined && magic?.ready) {
    const pulse = Math.min(1,p*5);
    const size = image === 3 || image === 7 ? 94 : 68;
    ctx.globalAlpha = Math.min(1,(1-p)*1.6);
    ctx.rotate((image === 7 ? 3 : 0.32)*ease);
    tile(ctx,magic,3,image,0,0,size*(0.28+0.43*pulse+0.29*ease));
    ctx.restore();
    return;
  }
  const arc = (r, a=0, b=tau) => {
    ctx.beginPath();
    ctx.arc(0,0,r,a,b);
    ctx.stroke();
  };
  if (shape === 'dial') {
    arc(16+4*ease);
    ctx.rotate(tau*ease);
    ctx.beginPath();
    ctx.moveTo(0,-15);
    ctx.lineTo(0,0);
    ctx.lineTo(9,0);
    ctx.stroke();
  } else if (shape === 'swirl' || shape === 'sink' || shape === 'spectrum') {
    const n = shape === 'spectrum' ? 7 : 3;
    ctx.lineWidth = 3;
    for (let i=0;i<n;i++) {
      const a = i*tau/n + ease*3.6;
      if (n === 7) ctx.strokeStyle = rainbow[i];
      arc(shape === 'sink' ? 32-28*ease : radius-i*0.9,a,a+tau*0.84/n);
    }
  } else if (shape === 'rewind' || shape === 'rush') {
    if (shape === 'rewind') ctx.rotate(Math.PI);
    for (let i=-1;i<=1;i++) {
      const x = (ease-0.5)*30 + i*10;
      ctx.beginPath();
      ctx.moveTo(x-5,-6);
      ctx.lineTo(x+1,0);
      ctx.lineTo(x-5,6);
      ctx.stroke();
    }
  } else {
    const count = shape === 'snow' ? 6 : 9;
    if (shape === 'burst' || shape === 'crown') arc(radius*1.2);
    for (let i=0;i<count;i++) {
      ctx.rotate(tau/count);
      const r = radius*(i%2 ? 0.78 : 1.18);
      ctx.save();
      ctx.translate(r,0);
      ctx.rotate(p*(i%2 ? -3 : 3));
      ctx.fillStyle = i%3 ? color : '#fffde8';
      if (shape === 'foam') arc(2+(i%3));
      else if (shape === 'chips' || shape === 'leaf' || shape === 'crown') {
        ctx.beginPath();
        ctx.moveTo(-4,-2);
        ctx.lineTo(5,0);
        ctx.lineTo(-1,4);
        ctx.fill();
      } else {
        ctx.fillRect(-5,-1,10,2);
        if (shape !== 'spark') ctx.fillRect(-1,-3,2,6);
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

export function createFeedback(audio, reduced) {
  const active = [], recent = new Map();
  const history = new WeakMap();
  let now = 0, lastSound = -Infinity, voices = 0, lastZone = '', lastRoot = false;
  let lastCharge = false, warned = false;

  function trigger(name, point, quiet = false, rate = 1) {
    const cue = cues[name];
    if (!cue || !point || now-(recent.get(name) ?? -Infinity) < (quiet ? 2100 : 95)) return;
    recent.set(name,now);
    flash(name,point);
    if (cue[2] === null) return; // Visual-only cues keep their animation cooldown.
    // Leave room for the match chord. Quiet sounds yield to impacts.
    if (now-lastSound > 120) voices = 0;
    if (voices < (quiet ? 1 : 3)) {
      audio?.generated?.('bastion/'+name, hz => synthesize(name,hz), quiet ? 0.26 : 0.64, rate);
      voices++;
      lastSound = now;
    }
  }

  function flash(name, point) {
    if (reduced.matches || active.length >= 16) return;
    const angle = point.tx == null ? 0 : Math.atan2(point.ty,point.tx);
    active.push({name, x:point.x, y:point.y, angle, start:now, duration:cues[name][4]+140});
  }

  function rails(state, track) {
    const q = state.quest;
    for (const m of state.chain) {
      const lane = m.lane ? track.secondary : track;
      const s = lane.warp ? distanceOf(m) : 0;
      const old = history.get(m);
      if (old) {
        if (old.color !== m.color || (old.mark && !m.mark)) trigger(old.mark || 'shift',shellPose(track,m));
        if (m.mark && !old.mark) flash(m.mark,shellPose(track,m));
        if (lane.warp && old.s < lane.warp.at && s >= lane.warp.at) {
          trigger('warp',sampleTrack(lane,lane.warp.at),true);
          flash('warp',sampleTrack(lane,lane.warp.at-0.01));
        }
        old.s = s;
        old.color = m.color;
        old.mark = m.mark;
      } else history.set(m,{s,color:m.color,mark:m.mark});
    }
    const primary = headProgress(track,state.chain);
    const second = track.secondary ? headProgress(track.secondary,state.chain,1) : 0;
    const head = Math.max(primary,second);
    const leading = second > primary ? track.secondary : track;
    if (head > 0.82 && !warned) {
      trigger('warning',sampleTrack(leading,leading.length));
      warned = true;
    } else if (head < 0.7) warned = false;
    if (!q) return;
    const z = zone(q);
    let zoneName = '';
    if (z) {
      if (head >= z.start && head <= z.end) {
        zoneName = ['flood','frost','lava'].includes(z.type) ? z.type : z.factor > 1 ? 'fast' : 'slow';
        if (zoneName !== lastZone) {
          trigger(zoneName,sampleTrack(leading,head*leading.length),true);
        }
      }
    }
    lastZone = zoneName;
    const root = q.field === 'roots' && obstacle(q,track);
    const growing = root?.type === 'roots' && root.r > 5;
    if (growing && !lastRoot) trigger('roots',root,true);
    lastRoot = growing;
  }

  return {
    reset(state) {
      active.length = 0;
      recent.clear();
      lastSound = -Infinity;
      lastZone = '';
      lastRoot = lastCharge = warned = false;
      now = performance.now();
      const track = getTrack(state.trackIndex);
      if (state.quest?.boss) trigger('phase',sampleTrack(track,track.length),false,1+state.quest.chapter*0.035);
      if (track.secondary) {
        trigger('twins',sampleTrack(track,0),true);
        flash('twins',sampleTrack(track.secondary,0));
      }
      rails(state,track);
    },
    begin(time) { now = time; },
    trigger,
    action(name, state, point) {
      now = performance.now();
      trigger(name,point ?? tower(state,getTrack(state.trackIndex)));
    },
    update(state, events, oldPhase, casting, charged) {
      const track = getTrack(state.trackIndex), q = state.quest;
      for (const ev of events) {
        if (ev.type === 'pop') {
          if (ev.power) trigger(ev.power,ev);
          for (const item of ev.items) if (item.mark) trigger(item.mark,item);
        }
        if (ev.type === 'clack' && ev.mark) trigger(ev.mark,ev);
        if (ev.type === 'rescue') trigger('rescue',tower(state,track));
      }
      if (q?.boss && (state.won || q.phase !== oldPhase || (q.cast && !casting))) {
        const end = sampleTrack(track,track.length);
        if (state.won) trigger('victory',end);
        else if (q.phase !== oldPhase) trigger('phase',end,false,1+0.15*q.phase);
        if (q.cast && !casting) {
          trigger(q.field,end,false,0.78+0.1*q.phase);
          if (q.field === 'rift' && q.portal) flash('rift',sampleTrack(track,q.portal));
        }
      }
      if (charged && !lastCharge && !state.won) trigger('ready',tower(state,track));
      lastCharge = charged;
      rails(state,track);
    },
    prune(time) {
      for (let i=active.length-1;i>=0;i--) {
        if (time-active[i].start >= active[i].duration || reduced.matches) active.splice(i,1);
      }
    },
    get active() { return active.length > 0; },
    draw(ctx, time, scale, magic) {
      if (!active.length || reduced.matches) return;
      ctx.save();
      ctx.scale(scale,scale);
      for (const fx of active) {
        const p = Math.max(0,(time-fx.start)/fx.duration);
        if (p < 1) paint(ctx,fx,p,magic);
      }
      ctx.restore();
    }
  };
}
