import * as prior from './party-roster-r75.js';
export {healSkill,healName,bowShot,aimedShot,aimedName,combo,comboName,quickVial,trialVial,trialName,spellblade,spellbladeName,ward,wardName,spear,pierce,pierceName} from './party-roster-r75.js';

export const rosterChoices=Object.freeze([...prior.rosterChoices,'noel']);
export const rosterKey='fantasy-test-roster-r76';
export const anthem='march_anthem';
export const anthemName='勇気の調べ';
export const skillMotions=Object.freeze({
  ...prior.skillMotions,
  [anthem]:Object.freeze({duration:1120,contact:460,pose:'song',statusCue:true}),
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
  return choice==='noel'?prior.frontParty('lucia').map(id=>id==='lucia'?'noel':id):prior.frontParty(choice);
}

// Character-sheet innate values and neutral job coefficients for the playtest.
const innate=Object.freeze({STR:35,VIT:48,AGI:76,DEX:67,INT:65,MND:75,RES:65,LUK:86,WIL:42,SYN:91});
export function makeRosterConfig(core,reference,fixture,choice,options={}) {
  const base=prior.makeRosterConfig(core,reference,fixture,choice,options);
  if(choice!=='noel')return base;
  const coefficientBp=Object.fromEntries(core.KEYS.map(key=>[key,10000]));
  const stats=core.derive({innate,coefficientBp,level:options.level??5});
  const noel={id:'noel',side:'party',stats,skills:[anthem],rules:[]};
  return {
    ...base,
    actors:base.actors.map(actor=>actor.id==='lucia'?noel:actor),
    front:frontParty(choice),
    skills:{...base.skills,[anthem]:{kind:'empower',target:'ally_all',mp:16,speedBp:13500,
      status:{id:'might',powerBp:2200,duration:2,chanceBp:10000}}},
  };
}
