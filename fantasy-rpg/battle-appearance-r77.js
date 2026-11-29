import * as prior from './battle-appearance-r76.js';
import {weissBattle,weissField,weissEquipment,configureWeiss} from './weiss-motion-r77.js';
import {weissGear} from './weiss-options-r77.js';
import {equipWeiss} from './weiss-equipment-r77.js';

export {equipLeonField,equipFiaSource,fieldMotion,buildGlenField,buildLuciaField,buildCeciliaField,buildAltoField,buildGaldField,buildMiraField,buildShionField,buildElnaField,buildLloydField,buildNoelField} from './battle-appearance-r76.js';
export const appearanceSources=Object.freeze([...prior.appearanceSources,weissBattle,weissEquipment]);

export function configureBattleMeta(meta){
  const base=prior.configureBattleMeta(meta);
  return {...base,actors:{...base.actors,weiss:configureWeiss(base.actors.noel)}};
}
export function savedBattleAppearance(storage){
  return {...prior.savedBattleAppearance(storage),weiss:weissGear.readAppearance(storage)};
}
export function buildBattleAppearance(id,assets,value){
  return id==='weiss'?equipWeiss(assets[weissBattle],assets[weissEquipment],'battle',value):
    prior.buildBattleAppearance(id,assets,value);
}
export function buildWeissField(assets,value){
  return equipWeiss(assets[weissField],assets[weissEquipment],'field',value);
}
