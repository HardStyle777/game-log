import * as prior from './battle-appearance-r72.js';
import {shionBattle,shionField,shionEquipment,configureShion} from './shion-motion-r73.js';
import {shionGear} from './shion-options-r73.js';
import {equipShion} from './shion-equipment-r73.js';

export {equipLeonField,equipFiaSource,fieldMotion,buildGlenField,buildLuciaField,buildCeciliaField,buildAltoField,buildGaldField,buildMiraField} from './battle-appearance-r72.js';
export const appearanceSources=Object.freeze([...prior.appearanceSources,shionBattle,shionEquipment]);

export function configureBattleMeta(meta){
  const base=prior.configureBattleMeta(meta);
  return {...base,actors:{...base.actors,shion:configureShion(base.actors.mira)}};
}
export function savedBattleAppearance(storage){
  return {...prior.savedBattleAppearance(storage),shion:shionGear.readAppearance(storage)};
}
export function buildBattleAppearance(id,assets,value){
  return id==='shion'?equipShion(assets[shionBattle],assets[shionEquipment],'battle',value):
    prior.buildBattleAppearance(id,assets,value);
}
export function buildShionField(assets,value){
  return equipShion(assets[shionField],assets[shionEquipment],'field',value);
}
