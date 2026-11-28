import * as prior from './party-roster-r72.js';
export {healSkill,healName,bowShot,aimedShot,aimedName,combo,comboName,quickVial,trialVial,trialName} from './party-roster-r72.js';

export const rosterChoices=Object.freeze([...prior.rosterChoices,'shion']);
export const rosterKey='fantasy-test-roster-r73';
export const spellblade='seal_slash';
export const spellbladeName='封紋一閃';
export const skillMotions=Object.freeze({
  ...prior.skillMotions,
  [spellblade]:Object.freeze({duration:1040,contact:560}),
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
  return choice==='shion'?prior.frontParty('lucia').map(id=>id==='lucia'?'shion':id):prior.frontParty(choice);
}

// Character-sheet innate values and neutral job coefficients for the playtest.
const innate=Object.freeze({STR:81,VIT:62,AGI:62,DEX:71,INT:84,MND:48,RES:79,LUK:44,WIL:79,SYN:40});
export function makeRosterConfig(core,reference,fixture,choice,options={}) {
  const base=prior.makeRosterConfig(core,reference,fixture,choice,options);
  if(choice!=='shion')return base;
  const coefficientBp=Object.fromEntries(core.KEYS.map(key=>[key,10000]));
  const stats=core.derive({innate,coefficientBp,level:options.level??5});
  const shion={id:'shion',side:'party',stats,skills:[spellblade],rules:[]};
  return {
    ...base,
    actors:base.actors.map(actor=>actor.id==='lucia'?shion:actor),
    front:frontParty(choice),
    skills:{...base.skills,[spellblade]:{
      kind:'attack',target:'enemy_single',reach:'melee',hits:1,mp:16,magical:true,
      components:[{kind:'physical',coefficientBp:9000},{kind:'magic',coefficientBp:6500}],
    }},
  };
}
