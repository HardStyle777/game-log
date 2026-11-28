import * as prior from './party-roster-r73.js';
export {healSkill,healName,bowShot,aimedShot,aimedName,combo,comboName,quickVial,trialVial,trialName,spellblade,spellbladeName} from './party-roster-r73.js';

export const rosterChoices=Object.freeze([...prior.rosterChoices,'elna']);
export const rosterKey='fantasy-test-roster-r74';
export const ward='spirit_ward';
export const wardName='精霊の障壁';
export const skillMotions=Object.freeze({
  ...prior.skillMotions,
  [ward]:Object.freeze({duration:1020,contact:505}),
});

export function readRoster(storage) {
  try {
    const value=storage.getItem(rosterKey);
    if(rosterChoices.includes(value))return value;
  } catch { /* Older selection remains available. */ }
  return prior.readRoster(storage);
}
export function saveRoster(storage,choice) {
  if(!rosterChoices.includes(choice))throw Error('編成を選択してください');
  storage.setItem(rosterKey,choice);
}
export function frontParty(choice) {
  return choice==='elna'?prior.frontParty('lucia').map(id=>id==='lucia'?'elna':id):prior.frontParty(choice);
}

// Character-sheet innate values and neutral job coefficients for the playtest.
const innate=Object.freeze({STR:32,VIT:47,AGI:61,DEX:50,INT:80,MND:83,RES:99,LUK:63,WIL:48,SYN:87});
export function makeRosterConfig(core,reference,fixture,choice,options={}) {
  const base=prior.makeRosterConfig(core,reference,fixture,choice,options);
  if(choice!=='elna')return base;
  const coefficientBp=Object.fromEntries(core.KEYS.map(key=>[key,10000]));
  const stats=core.derive({innate,coefficientBp,level:options.level??5});
  const elna={id:'elna',side:'party',stats,skills:[ward],rules:[]};
  return {
    ...base,
    actors:base.actors.map(actor=>actor.id==='lucia'?elna:actor),
    front:frontParty(choice),
    skills:{...base.skills,[ward]:{
      kind:'barrier',target:'ally_single',coefficientBp:14500,fixed:0,mp:15,magical:true,speedBp:16000,
    }},
  };
}
