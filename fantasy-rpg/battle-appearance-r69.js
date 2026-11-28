import * as prior from './battle-appearance-r68.js?v=68';
import {ceciliaBattle,ceciliaField,ceciliaEquipment,configureCecilia} from './cecilia-motion-r69.js';
import {ceciliaGear} from './cecilia-options-r69.js';
import {equipCecilia} from './cecilia-equipment-r69.js';

export {equipLeonField,equipFiaSource,fieldMotion,buildGlenField,buildLuciaField} from './battle-appearance-r68.js?v=68';
export const appearanceSources=Object.freeze([...prior.appearanceSources,ceciliaBattle,ceciliaEquipment]);

export function configureBattleMeta(meta){
  const base=prior.configureBattleMeta(meta);
  return {...base,actors:{...base.actors,cecilia:configureCecilia(base.actors.lucia)}};
}
export function savedBattleAppearance(storage){
  return {...prior.savedBattleAppearance(storage),cecilia:ceciliaGear.readAppearance(storage)};
}
export function buildBattleAppearance(id,assets,value){
  return id==='cecilia'?equipCecilia(assets[ceciliaBattle],assets[ceciliaEquipment],'battle',value):
    prior.buildBattleAppearance(id,assets,value);
}
export function buildCeciliaField(assets,value){
  return equipCecilia(assets[ceciliaField],assets[ceciliaEquipment],'field',value);
}
