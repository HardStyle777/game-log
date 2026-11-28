export const elnaOptions=Object.freeze({
  main:[['twig','枝の杖'],['amber','琥珀枝の杖']],
  offhand:[['none','なし'],['charm','翡翠の精霊飾り']],
  head:[['leaf','若葉の髪留め'],['gold','金葉の髪留め']],
  body:[['seafoam','青緑の重ね衣'],['fern','羊歯刺繍の重ね衣']],
  feet:[['leather','里の革靴'],['moss','苔緑の旅靴']],
  accessory:[['none','なし'],['brooch','銅の葉飾り']],
});
const slots=Object.freeze(Object.fromEntries(Object.entries(elnaOptions).map(([slot,choices])=>[slot,choices.map(([id])=>id)])));
const defaults=Object.freeze(Object.fromEntries(Object.entries(slots).map(([slot,values])=>[slot,values[0]])));
const key='fantasy-elna-appearance-r74';
function appearance(value={}) {
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid Elna appearance');
  for(const [slot,choice] of Object.entries(value)){
    if(!Object.hasOwn(slots,slot)||!slots[slot].includes(choice))throw Error(`Invalid Elna appearance ${slot}`);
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
export const elnaGear=Object.freeze({key,slots,defaults,appearance,readAppearance,saveAppearance});
