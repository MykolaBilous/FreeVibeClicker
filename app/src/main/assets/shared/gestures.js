// One contact belongs to the game. A second cancels the drag and starts
// a locked two-finger gesture until both fingers have been lifted.
export function bindGestures(surface, {
  canInteract,pan,magnify,rotate,render,startDrag,drag,drop,tap,cancel
}) {
  const pointers = new Map();
  let gestureMoved = false, dragStart, twoFingerGesture, gestureFrame = 0;
  function fingerPair() {
    const [first, second] = pointers.values();
    const dx = second.x - first.x, dy = second.y - first.y;
    return {x: (first.x+second.x)/2, y: (first.y+second.y)/2, dx, dy, distance: Math.hypot(dx, dy)};
  }

  function applyTwoFingerGesture() {
    gestureFrame = 0;
    if (!canInteract()) return;
    const gesture = twoFingerGesture;
    const {start, previous} = gesture;
    const current = fingerPair();
    const dx = current.x - previous.x, dy = current.y - previous.y;
    // A very short line between the fingers has no reliable direction.
    const turn = Math.min(previous.distance, current.distance) < 8 ? 0 : Math.atan2(
      previous.dx*current.dy - previous.dy*current.dx, previous.dx*current.dx + previous.dy*current.dy);
    if (!gesture.mode) {
      // Compare the three motions as travel in CSS pixels.
      const [strongest, runnerUp] = Object.entries({
        pan: Math.hypot(dx, dy),
        zoom: Math.abs(current.distance-previous.distance)/2,
        rotate: rotate ? Math.abs(turn)*(previous.distance+current.distance)/4 : 0,
      }).sort((a, b) => b[1] - a[1]);
      const [mode, travel] = strongest;
      if (travel < 9 || (travel < 20 && travel < runnerUp[1]*1.25)) return;
      gesture.mode = mode;
    }
    gesture.previous = current;
    switch (gesture.mode) {
      case 'pan':
        pan(dx,dy);
        break;
      case 'zoom':
        magnify(Math.max(8, current.distance)/Math.max(8, previous.distance), start.x, start.y);
        break;
      case 'rotate':
        rotate(turn);
        break;
    }
    render?.();
  }
  const listeners=[];
  function listen(type,handler,options){surface.addEventListener(type,handler,options);listeners.push([type,handler,options]);}
  function cancelGestureFrame() {
    cancelAnimationFrame(gestureFrame);
    gestureFrame = 0;
  }
  function clearPointers() {
    cancelGestureFrame();
    for (const id of pointers.keys()) if (surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
    pointers.clear();
    twoFingerGesture = undefined;
    gestureMoved = false;
    cancel?.();
  }
  function removePointer(id, finishGesture = false) {
    if (!pointers.has(id)) return false;
    if (gestureFrame) {
      cancelGestureFrame();
      if (finishGesture) applyTwoFingerGesture();
    }
    pointers.delete(id);
    if (!pointers.size) twoFingerGesture = undefined;
    return true;
  }
  listen('wheel',event=>{
    if (!canInteract()) return;
    event.preventDefault();
    magnify(Math.exp(-event.deltaY*.002),event.clientX,event.clientY);
    render?.();
  },{passive:false});
  listen('pointerdown', event => {
    if (!canInteract() || event.button !== 0 || pointers.size >= 2) return;
    gestureMoved = pointers.size > 0;
    const position = {x: event.clientX, y: event.clientY};
    if (!gestureMoved) {
      dragStart = position;
      startDrag?.(event);
    } else cancel?.();
    pointers.set(event.pointerId, position);
    surface.setPointerCapture(event.pointerId);
    if (pointers.size === 2) {
      const start = fingerPair();
      twoFingerGesture = {start, previous: start, mode: null};
    }
  });
  listen('pointermove', event => {
    const previous = pointers.get(event.pointerId);
    if (!previous || !canInteract()) return;
    const position = {x: event.clientX, y: event.clientY};
    pointers.set(event.pointerId, position);
    if (twoFingerGesture) {
      // Use both contacts from the same frame before deciding which motion wins.
      if (pointers.size === 2 && !gestureFrame) gestureFrame = requestAnimationFrame(applyTwoFingerGesture);
      return;
    }
    const anchor = gestureMoved ? previous : dragStart;
    const dx = position.x - anchor.x, dy = position.y - anchor.y;
    if (!gestureMoved && Math.hypot(dx, dy) < 7) return;
    gestureMoved = true;
    drag(dx,dy,event);
    render?.();
  });
  listen('pointerup', event => {
    const pair = !!twoFingerGesture;
    if (!removePointer(event.pointerId,true) || pair || !canInteract()) return;
    if (gestureMoved) drop?.(event);
    else tap?.(event);
  });
  function interrupted(event) {
    if (removePointer(event.pointerId)) cancel?.();
  }
  listen('pointercancel',interrupted);
  listen('lostpointercapture',interrupted);

  return {
    clear:clearPointers,
    dispose(){
      clearPointers();
      for (const args of listeners) surface.removeEventListener(...args);
    }
  };
}
