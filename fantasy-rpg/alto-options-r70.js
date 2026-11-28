export const altoOptions=Object.freeze({
  main:[['wood','狩人の弓'],['ash','風樫の弓']],
  offhand:[['leather','革の矢筒'],['pine','青羽の矢筒']],
  head:[['none','なし'],['olive','若葉の鉢巻']],
  body:[['moss','苔色のマント'],['oak','樫紋のマント']],
  feet:[['brown','狩人の革靴'],['pineboots','森渡りの長靴']],
  accessory:[['none','なし'],['leaf','青銅の葉飾り']],
});
const slots=Object.freeze(Object.fromEntries(Object.entries(altoOptions).map(([slot,choices])=>[slot,choices.map(([id])=>id)])));
const defaults=Object.freeze(Object.fromEntries(Object.entries(slots).map(([slot,values])=>[slot,values[0]])));
const key='fantasy-alto-appearance-r70';
function appearance(value={}) {
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid Alto appearance');
  for(const [slot,choice] of Object.entries(value)){
    if(!Object.hasOwn(slots,slot)||!slots[slot].includes(choice))throw Error(`Invalid Alto appearance ${slot}`);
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
export const altoGear=Object.freeze({key,slots,defaults,appearance,readAppearance,saveAppearance});
