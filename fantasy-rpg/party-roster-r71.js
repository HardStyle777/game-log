import * as prior from './party-roster-r70.js';
export {healSkill,healName,bowShot,aimedShot,aimedName} from './party-roster-r70.js';

export const rosterChoices=Object.freeze([...prior.rosterChoices,'gald']);
export const rosterKey='fantasy-test-roster-r71';
export const combo='one_two';
export const comboName='双拳連打';
export const skillMotions=Object.freeze({
  ...prior.shotMotions,
  [combo]:Object.freeze({duration:980,contact:350,hitInterval:235}),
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
  return choice==='gald'?prior.frontParty('lucia').map(id=>id==='lucia'?'gald':id):prior.frontParty(choice);
}

// Character-sheet innate values and neutral job coefficients for the playtest.
const innate=Object.freeze({STR:96,VIT:89,AGI:68,DEX:65,INT:30,MND:45,RES:34,LUK:54,WIL:97,SYN:72});
export function makeRosterConfig(core,reference,fixture,choice,options={}) {
  const base=prior.makeRosterConfig(core,reference,fixture,choice,options);
  if(choice!=='gald')return base;
  const coefficientBp=Object.fromEntries(core.KEYS.map(key=>[key,10000]));
  const stats=core.derive({innate,coefficientBp,level:options.level??5});
  const gald={id:'gald',side:'party',stats,skills:[combo],rules:[]};
  return {
    ...base,
    actors:base.actors.map(actor=>actor.id==='lucia'?gald:actor),
    front:frontParty(choice),
    skills:{...base.skills,[combo]:{
      kind:'attack',reach:'melee',target:'enemy_single',mp:12,hits:2,
      components:[{kind:'physical',coefficientBp:7500}],
    }},
  };
}
