import * as prior from './party-roster-r76.js';
export {healSkill,healName,bowShot,aimedShot,aimedName,combo,comboName,quickVial,trialVial,trialName,spellblade,spellbladeName,ward,wardName,spear,pierce,pierceName,anthem,anthemName} from './party-roster-r76.js';

export const rosterChoices=Object.freeze([...prior.rosterChoices,'weiss']);
export const rosterKey='fantasy-test-roster-r77';
export const dashCut='shadow_dash';
export const dashName='影走り';
export const skillMotions=Object.freeze({
  ...prior.skillMotions,
  [dashCut]:Object.freeze({duration:800,contact:300,pose:'dash'}),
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
  return choice==='weiss'?prior.frontParty('lucia').map(id=>id==='lucia'?'weiss':id):prior.frontParty(choice);
}

// Character-sheet innate values and neutral job coefficients for the playtest.
const innate=Object.freeze({STR:67,VIT:43,AGI:97,DEX:97,INT:49,MND:39,RES:48,LUK:76,WIL:72,SYN:62});
export function makeRosterConfig(core,reference,fixture,choice,options={}) {
  const base=prior.makeRosterConfig(core,reference,fixture,choice,options);
  if(choice!=='weiss')return base;
  const coefficientBp=Object.fromEntries(core.KEYS.map(key=>[key,10000]));
  const stats=core.derive({innate,coefficientBp,level:options.level??5});
  const weiss={id:'weiss',side:'party',stats,skills:[dashCut],rules:[]};
  return {
    ...base,
    actors:base.actors.map(actor=>actor.id==='lucia'?weiss:actor),
    front:frontParty(choice),
    skills:{...base.skills,[dashCut]:{kind:'attack',target:'enemy_single',reach:'melee',mp:11,speedBp:15000,
      components:[{kind:'physical',coefficientBp:13400}]}},
  };
}
