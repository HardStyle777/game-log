export const lloydOptions=Object.freeze({
  main:[['linen','砂道の槍'],['sun','陽鋼の槍']],
  offhand:[['none','なし'],['buckler','砂月の小盾']],
  head:[['sand','砂色の頭巾'],['striped','朱縁の頭巾']],
  body:[['travel','砂地の革衣'],['scarlet','紅砂の陣装']],
  feet:[['leather','砂旅の革靴'],['gaiters','銅鋲の脚絆']],
  accessory:[['none','なし'],['clasp','砂青石の契約章']],
});
const slots=Object.freeze(Object.fromEntries(Object.entries(lloydOptions).map(([slot,choices])=>[slot,choices.map(([id])=>id)])));
const defaults=Object.freeze(Object.fromEntries(Object.entries(slots).map(([slot,values])=>[slot,values[0]])));
const key='fantasy-lloyd-appearance-r75';
function appearance(value={}) {
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid Lloyd appearance');
  for(const [slot,choice] of Object.entries(value)){
    if(!Object.hasOwn(slots,slot)||!slots[slot].includes(choice))throw Error(`Invalid Lloyd appearance ${slot}`);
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
export const lloydGear=Object.freeze({key,slots,defaults,appearance,readAppearance,saveAppearance});
