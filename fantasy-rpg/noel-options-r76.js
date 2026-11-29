export const noelOptions=Object.freeze({
  main:[['lute','丸胴のリュート'],['maple','銀花のリュート']],
  offhand:[['none','なし'],['folio','蒼糸の楽譜帳']],
  head:[['none','なし'],['cord','金の飾り紐']],
  body:[['rose','紫紅の短外套'],['velvet','銀縁の短外套']],
  feet:[['leather','旅の革靴'],['indigo','藍革の旅靴']],
  accessory:[['none','なし'],['amethyst','紫晶の留め具']],
});
const slots=Object.freeze(Object.fromEntries(Object.entries(noelOptions).map(([slot,choices])=>[slot,choices.map(([id])=>id)])));
const defaults=Object.freeze(Object.fromEntries(Object.entries(slots).map(([slot,values])=>[slot,values[0]])));
const key='fantasy-noel-appearance-r76';
function appearance(value={}) {
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid Noel appearance');
  for(const [slot,choice] of Object.entries(value)){
    if(!Object.hasOwn(slots,slot)||!slots[slot].includes(choice))throw Error(`Invalid Noel appearance ${slot}`);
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
export const noelGear=Object.freeze({key,slots,defaults,appearance,readAppearance,saveAppearance});
