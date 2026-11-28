import * as prior from './battle-appearance-r69.js';
import {altoBattle,altoField,altoEquipment,configureAlto} from './alto-motion-r70.js';
import {altoGear} from './alto-options-r70.js';
import {equipAlto} from './alto-equipment-r70.js';

export {equipLeonField,equipFiaSource,fieldMotion,buildGlenField,buildLuciaField,buildCeciliaField} from './battle-appearance-r69.js';
export const appearanceSources=Object.freeze([...prior.appearanceSources,altoBattle,altoEquipment]);

export function configureBattleMeta(meta){
  const base=prior.configureBattleMeta(meta);
  return {...base,actors:{...base.actors,alto:configureAlto(base.actors.cecilia)}};
}
export function savedBattleAppearance(storage){
  return {...prior.savedBattleAppearance(storage),alto:altoGear.readAppearance(storage)};
}
export function buildBattleAppearance(id,assets,value){
  return id==='alto'?equipAlto(assets[altoBattle],assets[altoEquipment],'battle',value):
    prior.buildBattleAppearance(id,assets,value);
}
export function buildAltoField(assets,value){
  return equipAlto(assets[altoField],assets[altoEquipment],'field',value);
}
