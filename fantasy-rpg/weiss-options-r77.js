export const weissOptions=Object.freeze({
  main:[['plain','腰差しの短剣'],['nightsteel','夜鋼の短剣']],
  offhand:[['none','なし'],['bracer','銀留めの腕当て']],
  head:[['none','なし'],['band','灰絹の額帯']],
  body:[['charcoal','灰黒の短外套'],['ash','青灰の短外套']],
  feet:[['leather','旅の革靴'],['slate','青鋼の旅靴']],
  accessory:[['none','なし'],['moonclasp','月白の留め具']],
});
const slots=Object.freeze(Object.fromEntries(Object.entries(weissOptions).map(([slot,choices])=>[slot,choices.map(([id])=>id)])));
const defaults=Object.freeze(Object.fromEntries(Object.entries(slots).map(([slot,values])=>[slot,values[0]])));
const key='fantasy-weiss-appearance-r77';
function appearance(value={}) {
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid Weiss appearance');
  for(const [slot,choice] of Object.entries(value)){
    if(!Object.hasOwn(slots,slot)||!slots[slot].includes(choice))throw Error(`Invalid Weiss appearance ${slot}`);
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
export const weissGear=Object.freeze({key,slots,defaults,appearance,readAppearance,saveAppearance});
