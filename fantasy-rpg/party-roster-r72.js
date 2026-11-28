import * as prior from './party-roster-r71.js';
export {healSkill,healName,bowShot,aimedShot,aimedName,combo,comboName} from './party-roster-r71.js';

export const rosterChoices=Object.freeze([...prior.rosterChoices,'mira']);
export const rosterKey='fantasy-test-roster-r72';
export const quickVial='quick_vial';
export const trialVial='trial_vial';
export const trialName='調合フラスコ';
export const skillMotions=Object.freeze({
  ...prior.skillMotions,
  [quickVial]:Object.freeze({duration:850,launch:288,contact:548,projectile:'vial'}),
  [trialVial]:Object.freeze({duration:1110,launch:437,contact:767,projectile:'trial-vial'}),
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
  return choice==='mira'?prior.frontParty('lucia').map(id=>id==='lucia'?'mira':id):prior.frontParty(choice);
}

// Character-sheet innate values and neutral job coefficients for the playtest.
const innate=Object.freeze({STR:40,VIT:51,AGI:65,DEX:87,INT:89,MND:54,RES:69,LUK:90,WIL:40,SYN:65});
const vial=(coefficientBp,mp)=>({
  kind:'attack',reach:'ranged',target:'enemy_single',hits:1,mp,
  components:[{kind:'magic',coefficientBp}],
});
export function makeRosterConfig(core,reference,fixture,choice,options={}) {
  const base=prior.makeRosterConfig(core,reference,fixture,choice,options);
  if(choice!=='mira')return base;
  const coefficientBp=Object.fromEntries(core.KEYS.map(key=>[key,10000]));
  const stats=core.derive({innate,coefficientBp,level:options.level??5});
  const mira={id:'mira',side:'party',stats,skills:[quickVial,trialVial],rules:[]};
  return {
    ...base,
    actors:base.actors.map(actor=>actor.id==='lucia'?mira:actor),
    front:frontParty(choice),
    skills:{...base.skills,[quickVial]:vial(8700,0),[trialVial]:vial(14600,14)},
  };
}
