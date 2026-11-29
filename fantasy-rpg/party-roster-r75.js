import * as prior from './party-roster-r74.js';
export {healSkill,healName,bowShot,aimedShot,aimedName,combo,comboName,quickVial,trialVial,trialName,spellblade,spellbladeName,ward,wardName} from './party-roster-r74.js';

export const rosterChoices=Object.freeze([...prior.rosterChoices,'lloyd']);
export const rosterKey='fantasy-test-roster-r75';
export const spear='spear_thrust';
export const pierce='sand_pierce';
export const pierceName='砂穿ち';
export const skillMotions=Object.freeze({
  ...prior.skillMotions,
  [spear]:Object.freeze({duration:850,contact:360}),
  [pierce]:Object.freeze({duration:1010,contact:495,pose:'pierce'}),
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
  return choice==='lloyd'?prior.frontParty('lucia').map(id=>id==='lucia'?'lloyd':id):prior.frontParty(choice);
}

// Character-sheet innate values and neutral job coefficients for the playtest.
const innate=Object.freeze({STR:86,VIT:70,AGI:69,DEX:92,INT:35,MND:51,RES:49,LUK:59,WIL:75,SYN:64});
const thrust=(coefficientBp,mp=0)=>({
  kind:'attack',reach:'melee',target:'enemy_single',hits:1,mp,
  components:[{kind:'physical',coefficientBp}],
});
export function makeRosterConfig(core,reference,fixture,choice,options={}) {
  const base=prior.makeRosterConfig(core,reference,fixture,choice,options);
  if(choice!=='lloyd')return base;
  const coefficientBp=Object.fromEntries(core.KEYS.map(key=>[key,10000]));
  const stats=core.derive({innate,coefficientBp,level:options.level??5});
  const lloyd={id:'lloyd',side:'party',stats,skills:[spear,pierce],rules:[]};
  return {
    ...base,
    actors:base.actors.map(actor=>actor.id==='lucia'?lloyd:actor),
    front:frontParty(choice),
    skills:{...base.skills,[spear]:thrust(10000),[pierce]:thrust(15500,13)},
  };
}
