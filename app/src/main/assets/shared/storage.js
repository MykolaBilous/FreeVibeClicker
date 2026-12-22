// All records stay on the device. Never overwrite a new record from legacy data.
export const legacyKey='free-vibe-clickers-v1';
export const settingsKey='free-vibe-clickers:settings:v1';
export const gameKey=id=>'free-vibe-clickers:game:'+id+':v1';
export function migrate(storage){
 const legacy=storage.read(legacyKey)||{};
 if(storage.read(settingsKey)==null)storage.write(settingsKey,{sound:legacy.settings?.sound??true,vibration:legacy.settings?.vibration??true});
 if(storage.read(gameKey('arrow-cube'))==null && (legacy.campaign||legacy.free||legacy.level!=null||legacy.preferredMode)){
 const {generator,campaign,free,preferredMode,level}=legacy;
 storage.write(gameKey('arrow-cube'),{generator,campaign,free,preferredMode,level});
 }
}
export function scopedStorage(storage,id){
  const key=gameKey(id);
  let failed=false;
  return {
    read:()=>storage.read(key),
    write(value){
      const result=storage.write(key,value);
      failed=result===false;
      return result;
    },
    get failed(){return failed;}
  };
}
