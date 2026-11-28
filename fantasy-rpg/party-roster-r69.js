import {PARTY,makePartyConfig} from './party-session-r57.js?v=57';

export const rosterKey='fantasy-test-roster-r69';
export const healSkill='prayer_heal';
export const healName='癒しの祈り';

export function readRoster(storage) {
  try {return storage.getItem(rosterKey)==='cecilia'?'cecilia':'lucia';}
  catch {return 'lucia';}
}
export function saveRoster(storage, choice) {
  if(!['cecilia','lucia'].includes(choice))throw Error('編成を選択してください');
  storage.setItem(rosterKey,choice);
}
export function frontParty(choice) {
  return PARTY.map(id=>id==='lucia'&&choice==='cecilia'?'cecilia':id);
}

// Cecilia's innate values follow the character spec. The demo applies neutral job
// coefficients and one test skill until the priest's full skill set is integrated.
const ceciliaInnate=Object.freeze({STR:35,VIT:65,AGI:49,DEX:57,INT:72,MND:96,RES:70,LUK:55,WIL:63,SYN:88});
export function makeRosterConfig(core,reference,fixture,choice,options={}) {
  const base=makePartyConfig(core,reference,fixture,options);
  if(choice!=='cecilia')return base;
  const coefficientBp=Object.fromEntries(core.KEYS.map(key=>[key,10000]));
  const stats=core.derive({innate:ceciliaInnate,coefficientBp,level:options.level??5});
  const cecilia={id:'cecilia',side:'party',stats,skills:[healSkill],rules:[]};
  return {
    ...base,
    actors:base.actors.map(actor=>actor.id==='lucia'?cecilia:actor),
    front:frontParty(choice),
    skills:{...base.skills,[healSkill]:{kind:'heal',target:'ally_single',magical:true,mp:10,coefficientBp:14000,fixed:0}}
  };
}
