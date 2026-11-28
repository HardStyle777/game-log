export const shionOptions=Object.freeze({
  main:[['steel','旅の直剣'],['amethyst','紫鋼の封剣']],
  offhand:[['sealed','封印紋の鞘'],['engraved','銀刻の鞘']],
  head:[['none','なし'],['silver','銀の額環']],
  body:[['indigo','黒藍の旅装'],['royal','金縁の旅装']],
  feet:[['leather','旅の革靴'],['steeltoe','鋼先の旅靴']],
  accessory:[['none','なし'],['moon','月紋の留め具']],
});
const slots=Object.freeze(Object.fromEntries(Object.entries(shionOptions).map(([slot,choices])=>[slot,choices.map(([id])=>id)])));
const defaults=Object.freeze(Object.fromEntries(Object.entries(slots).map(([slot,values])=>[slot,values[0]])));
const key='fantasy-shion-appearance-r73';
function appearance(value={}) {
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid Shion appearance');
  for(const [slot,choice] of Object.entries(value)){
    if(!Object.hasOwn(slots,slot)||!slots[slot].includes(choice))throw Error(`Invalid Shion appearance ${slot}`);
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
export const shionGear=Object.freeze({key,slots,defaults,appearance,readAppearance,saveAppearance});
