import * as prior from './party-roster-r69.js';
export {healSkill, healName} from './party-roster-r69.js';

export const rosterChoices=Object.freeze(['lucia','cecilia','alto']);
export const rosterKey='fantasy-test-roster-r70';
export const bowShot='bow_shot';
export const aimedShot='aimed_shot';
export const aimedName='狙い撃ち';
export const shotMotions=Object.freeze({
  [bowShot]:Object.freeze({duration:780,contact:390,launch:207,projectile:'arrow'}),
  [aimedShot]:Object.freeze({duration:1050,contact:605,launch:419,projectile:'aimed-arrow'}),
});

export function readRoster(storage) {
  try{
    const choice=storage.getItem(rosterKey);
    if(rosterChoices.includes(choice))return choice;
  }catch{ /* Use the previous version's choice. */ }
  return prior.readRoster(storage);
}
export function saveRoster(storage, choice) {
  if(!rosterChoices.includes(choice))throw Error('編成を選択してください');
  storage.setItem(rosterKey,choice);
}
export function frontParty(choice) {
  return choice==='alto'?prior.frontParty('lucia').map(id=>id==='lucia'?'alto':id):prior.frontParty(choice);
}

// Spec innate values with neutral job coefficients for this public playtest.
const altoInnate=Object.freeze({STR:59,VIT:53,AGI:83,DEX:95,INT:45,MND:48,RES:81,LUK:75,WIL:48,SYN:63});
const arrow=(coefficientBp,mp=0,rest={})=>({
  kind:'attack',reach:'ranged',target:'enemy_single',
  components:[{kind:'physical',coefficientBp}],mp,...rest,
});
export function makeRosterConfig(core,reference,fixture,choice,options={}) {
  const base=prior.makeRosterConfig(core,reference,fixture,choice,options);
  if(choice!=='alto')return base;
  const coefficientBp=Object.fromEntries(core.KEYS.map(key=>[key,10000]));
  const stats=core.derive({innate:altoInnate,coefficientBp,level:options.level??5});
  const alto={id:'alto',side:'party',stats,skills:[bowShot,aimedShot],rules:[]};
  return {
    ...base,
    actors:base.actors.map(actor=>actor.id==='lucia'?alto:actor),
    front:frontParty(choice),
    skills:{...base.skills,[bowShot]:arrow(10000),[aimedShot]:arrow(14800,12,{baseHitBp:9300,speedBp:9000})}
  };
}
