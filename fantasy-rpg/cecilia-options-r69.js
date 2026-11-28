export const ceciliaOptions = Object.freeze({
  main: [['wood','木の祈祷杖'], ['aquamarine','海晶の祈祷杖']],
  offhand: [['none','なし'], ['seal','水紋の祈印']],
  head: [['none','なし'], ['braidband','藍紐の額飾り']],
  body: [['ivory','生成りの修道衣'], ['teal','青緑縁の修道衣']],
  feet: [['leather','巡礼の革靴'], ['indigo','藍革の巡礼靴']],
  accessory: [['none','なし'], ['teardrop','雫晶の首飾り']],
});
const slots = Object.freeze(Object.fromEntries(Object.entries(ceciliaOptions).map(([slot, choices]) => [slot, choices.map(([id]) => id)])));
const defaults = Object.freeze(Object.fromEntries(Object.entries(slots).map(([slot, values]) => [slot, values[0]])));
const key = 'fantasy-cecilia-appearance-r69';
function appearance(value = {}) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid Cecilia appearance');
  for (const [slot, choice] of Object.entries(value)) {
    if (!Object.hasOwn(slots, slot) || !slots[slot].includes(choice)) throw new Error(`Invalid Cecilia appearance ${slot}`);
  }
  return {...defaults, ...value};
}
function readAppearance(storage) {
  try {return appearance(JSON.parse(storage.getItem(key) ?? '{}'));} catch {return appearance();}
}
function saveAppearance(storage, value) {
  const gear = appearance(value);
  try {storage.setItem(key, JSON.stringify(gear));} catch { /* The current rendered selection still applies. */ }
  return gear;
}
export const ceciliaGear = Object.freeze({key, slots, defaults, appearance, readAppearance, saveAppearance});
