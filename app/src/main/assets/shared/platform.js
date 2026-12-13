// Platform boundary. Native hosts can supply equivalent adapters at bootstrap.
export function createWebPlatform(env=globalThis) {
  const memory=new Map();
  return {
    languages(){const nav=env.navigator;return nav?.languages?.length?Array.from(nav.languages):nav?.language?[nav.language]:[];},
    storage:{
      read(key){if(memory.has(key))return memory.get(key);try{return JSON.parse(env.localStorage.getItem(key));}catch{return null;}},
      write(key,value){memory.set(key,JSON.parse(JSON.stringify(value)));try{env.localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
    },
    haptics:{pulse(ms){try{return env.navigator?.vibrate?.(ms)??false;}catch{return false;}}},
    lifecycle:{
      background(){return Boolean(env.document?.hidden);},
      subscribe(listener){const notify=()=>listener(Boolean(env.document?.hidden));env.document?.addEventListener('visibilitychange',notify);return ()=>env.document?.removeEventListener('visibilitychange',notify);}
    }
  };
}
export function createAndroidPlatform(env=globalThis){
  const adapter=createWebPlatform(env);
  const preferences=new URLSearchParams(env.location.search).get('lang');
  return {...adapter,languages:()=>preferences?preferences.split(','):adapter.languages()};
}
export const platform=globalThis.location?.hostname==='appassets.androidplatform.net'?createAndroidPlatform():createWebPlatform();
