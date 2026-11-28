export const miraOptions=Object.freeze({
  main:[['glass','青硝子の薬瓶'],['copper','真鍮栓の薬瓶']],
  offhand:[['blue','青い腰ポーチ'],['oxblood','赤革の道具ポーチ']],
  head:[['brass','工房のゴーグル'],['violet','紫硝子のゴーグル']],
  body:[['ochre','黄土の作業上着'],['teal','青緑の作業上着']],
  feet:[['leather','工房の革靴'],['workboot','真鍮留めの作業靴']],
  accessory:[['none','なし'],['cog','銀歯車の留め具']],
});
const slots=Object.freeze(Object.fromEntries(Object.entries(miraOptions).map(([slot,choices])=>[slot,choices.map(([id])=>id)])));
const defaults=Object.freeze(Object.fromEntries(Object.entries(slots).map(([slot,values])=>[slot,values[0]])));
const key='fantasy-mira-appearance-r72';
function appearance(value={}) {
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid Mira appearance');
  for(const [slot,choice] of Object.entries(value)){
    if(!Object.hasOwn(slots,slot)||!slots[slot].includes(choice))throw Error(`Invalid Mira appearance ${slot}`);
  }
  return {...defaults,...value};
}
function readAppearance(storage) {
  try{return appearance(JSON.parse(storage.getItem(key)??'{}'));}catch{return appearance();}
}
function saveAppearance(storage,value) {
  const gear=appearance(value);
  try{storage.setItem(key,JSON.stringify(gear));}catch{ /* The current rendered choice still applies. */ }
  return gear;
}
export const miraGear=Object.freeze({key,slots,defaults,appearance,readAppearance,saveAppearance});
