import * as prior from './battle-appearance-r73.js';
import {elnaBattle,elnaField,elnaEquipment,configureElna} from './elna-motion-r74.js';
import {elnaGear} from './elna-options-r74.js';
import {equipElna} from './elna-equipment-r74.js';

export {equipLeonField,equipFiaSource,fieldMotion,buildGlenField,buildLuciaField,buildCeciliaField,buildAltoField,buildGaldField,buildMiraField,buildShionField} from './battle-appearance-r73.js';
export const appearanceSources=Object.freeze([...prior.appearanceSources,elnaBattle,elnaEquipment]);

export function configureBattleMeta(meta){
  const base=prior.configureBattleMeta(meta);
  return {...base,actors:{...base.actors,elna:configureElna(base.actors.shion)}};
}
export function savedBattleAppearance(storage){
  return {...prior.savedBattleAppearance(storage),elna:elnaGear.readAppearance(storage)};
}
export function buildBattleAppearance(id,assets,value){
  return id==='elna'?equipElna(assets[elnaBattle],assets[elnaEquipment],'battle',value):
    prior.buildBattleAppearance(id,assets,value);
}
export function buildElnaField(assets,value){
  return equipElna(assets[elnaField],assets[elnaEquipment],'field',value);
}
