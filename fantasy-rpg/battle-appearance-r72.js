import * as prior from './battle-appearance-r71.js';
import {miraBattle,miraField,miraEquipment,configureMira} from './mira-motion-r72.js';
import {miraGear} from './mira-options-r72.js';
import {equipMira} from './mira-equipment-r72.js';

export {equipLeonField,equipFiaSource,fieldMotion,buildGlenField,buildLuciaField,buildCeciliaField,buildAltoField,buildGaldField} from './battle-appearance-r71.js';
export const appearanceSources=Object.freeze([...prior.appearanceSources,miraBattle,miraEquipment]);

export function configureBattleMeta(meta){
  const base=prior.configureBattleMeta(meta);
  return {...base,actors:{...base.actors,mira:configureMira(base.actors.gald)}};
}
export function savedBattleAppearance(storage){
  return {...prior.savedBattleAppearance(storage),mira:miraGear.readAppearance(storage)};
}
export function buildBattleAppearance(id,assets,value){
  return id==='mira'?equipMira(assets[miraBattle],assets[miraEquipment],'battle',value):
    prior.buildBattleAppearance(id,assets,value);
}
export function buildMiraField(assets,value){
  return equipMira(assets[miraField],assets[miraEquipment],'field',value);
}
