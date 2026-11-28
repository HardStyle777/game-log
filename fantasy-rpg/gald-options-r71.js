export const galdOptions=Object.freeze({
  main:[['cloth','白の拳帯'],['forge','鋳鉄の拳当て']],
  offhand:[['none','なし'],['brace','黄銅の腕当て']],
  head:[['none','なし'],['band','鉱夫の鉢巻']],
  body:[['work','赤褐色の作業着'],['yoke','肩革の作業着']],
  feet:[['leather','革の脚絆'],['ore','鉄板入りの脚絆']],
  accessory:[['none','なし'],['crew','坑班の徽章']],
});
const slots=Object.freeze(Object.fromEntries(Object.entries(galdOptions).map(([slot,choices])=>[slot,choices.map(([id])=>id)])));
const defaults=Object.freeze(Object.fromEntries(Object.entries(slots).map(([slot,values])=>[slot,values[0]])));
const key='fantasy-gald-appearance-r71';
function appearance(value={}) {
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid Gald appearance');
  for(const [slot,choice] of Object.entries(value)){
    if(!Object.hasOwn(slots,slot)||!slots[slot].includes(choice))throw Error(`Invalid Gald appearance ${slot}`);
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
export const galdGear=Object.freeze({key,slots,defaults,appearance,readAppearance,saveAppearance});
