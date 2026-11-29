import * as prior from './battle-appearance-r74.js';
import {lloydBattle,lloydField,lloydEquipment,configureLloyd} from './lloyd-motion-r75.js';
import {lloydGear} from './lloyd-options-r75.js';
import {equipLloyd} from './lloyd-equipment-r75.js';

export {equipLeonField,equipFiaSource,fieldMotion,buildGlenField,buildLuciaField,buildCeciliaField,buildAltoField,buildGaldField,buildMiraField,buildShionField,buildElnaField} from './battle-appearance-r74.js';
export const appearanceSources=Object.freeze([...prior.appearanceSources,lloydBattle,lloydEquipment]);

export function configureBattleMeta(meta){
  const base=prior.configureBattleMeta(meta);
  return {...base,actors:{...base.actors,lloyd:configureLloyd(base.actors.shion)}};
}
export function savedBattleAppearance(storage){
  return {...prior.savedBattleAppearance(storage),lloyd:lloydGear.readAppearance(storage)};
}
export function buildBattleAppearance(id,assets,value){
  return id==='lloyd'?equipLloyd(assets[lloydBattle],assets[lloydEquipment],'battle',value):
    prior.buildBattleAppearance(id,assets,value);
}
export function buildLloydField(assets,value){
  return equipLloyd(assets[lloydField],assets[lloydEquipment],'field',value);
}
