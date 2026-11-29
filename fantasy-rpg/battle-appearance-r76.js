import * as prior from './battle-appearance-r75.js';
import {noelBattle,noelField,noelEquipment,configureNoel} from './noel-motion-r76.js';
import {noelGear} from './noel-options-r76.js';
import {equipNoel} from './noel-equipment-r76.js';

export {equipLeonField,equipFiaSource,fieldMotion,buildGlenField,buildLuciaField,buildCeciliaField,buildAltoField,buildGaldField,buildMiraField,buildShionField,buildElnaField,buildLloydField} from './battle-appearance-r75.js';
export const appearanceSources=Object.freeze([...prior.appearanceSources,noelBattle,noelEquipment]);

export function configureBattleMeta(meta){
  const base=prior.configureBattleMeta(meta);
  return {...base,actors:{...base.actors,noel:configureNoel(base.actors.elna)}};
}
export function savedBattleAppearance(storage){
  return {...prior.savedBattleAppearance(storage),noel:noelGear.readAppearance(storage)};
}
export function buildBattleAppearance(id,assets,value){
  return id==='noel'?equipNoel(assets[noelBattle],assets[noelEquipment],'battle',value):
    prior.buildBattleAppearance(id,assets,value);
}
export function buildNoelField(assets,value){
  return equipNoel(assets[noelField],assets[noelEquipment],'field',value);
}
