import * as prior from './battle-appearance-r70.js';
import {galdBattle,galdField,galdEquipment,configureGald} from './gald-motion-r71.js';
import {galdGear} from './gald-options-r71.js';
import {equipGald} from './gald-equipment-r71.js';

export {equipLeonField,equipFiaSource,fieldMotion,buildGlenField,buildLuciaField,buildCeciliaField,buildAltoField} from './battle-appearance-r70.js';
export const appearanceSources=Object.freeze([...prior.appearanceSources,galdBattle,galdEquipment]);

export function configureBattleMeta(meta){
  const base=prior.configureBattleMeta(meta);
  return {...base,actors:{...base.actors,gald:configureGald(base.actors.alto)}};
}
export function savedBattleAppearance(storage){
  return {...prior.savedBattleAppearance(storage),gald:galdGear.readAppearance(storage)};
}
export function buildBattleAppearance(id,assets,value){
  return id==='gald'?equipGald(assets[galdBattle],assets[galdEquipment],'battle',value):
    prior.buildBattleAppearance(id,assets,value);
}
export function buildGaldField(assets,value){
  return equipGald(assets[galdField],assets[galdEquipment],'field',value);
}
