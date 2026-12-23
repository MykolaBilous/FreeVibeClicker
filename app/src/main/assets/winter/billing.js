// Only loopback previews and native debug builds without a Play configuration
// can simulate a subscription. Production entitlement never comes from storage.
export function seasonBilling(onChange,env=window) {
  const bridge=env.WinterBilling;
  const demo=bridge?.isDemo() ?? ['localhost','127.0.0.1','[::1]'].includes(env.location.hostname);
  const key='free-vibe-clickers:winter-test:v1';
  let trial=false;
  if (demo) {
    try { trial=env.localStorage.getItem(key)==='on'; } catch { /* memory only */ }
  }
  function state() {
    if (demo) return {demo:true,active:trial,status:'demo'};
    try {
      const data=JSON.parse(bridge.status());
      return {status:data.status,price:data.price,active:data.status==='active'};
    } catch {return {status:'unavailable',active:false};}
  }
  if (bridge && !demo) env.addEventListener('winter-billing',onChange);
  return {
    state,
    refresh() { if(!demo) bridge?.refresh(); },
    subscribe() {
      if(demo) {
        trial=!trial;
        try {env.localStorage.setItem(key,trial?'on':'off');} catch { /* memory only */ }
        onChange();
      } else if (state().status==='available') bridge.subscribe();
    }
  };
}
