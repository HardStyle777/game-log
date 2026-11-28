import {heldResultPose} from './victory-loop-r58.js?v=58';

export const galdBattle='r71/gald-battle';
export const galdField='r71/gald-field';
export const galdEquipment='r71/gald-equipment';
export const galdPortrait='assets/r71/gald-portrait.png';
export const galdPoses=Object.freeze({
  idle:0,windup:1,jab:2,cross:3,recover:4,guard:5,
  hit:6,down:7,kneel:8,rise:9,victory:10,raise:11,
});
const p=galdPoses;
const clip=(...frames)=>frames.map(([i,ms])=>({x:i%4*240,y:Math.floor(i/4)*216,w:240,h:216,ms}));
export const galdClips=Object.freeze({
  idle:clip([p.idle,520]),
  windup:clip([p.idle,95],[p.windup,180]),
  attack:clip([p.idle,90],[p.windup,170],[p.jab,115],[p.recover,90],[p.cross,125],[p.recover,140]),
  cast:clip([p.idle,120],[p.kneel,360],[p.idle,120]),
  guard:clip([p.idle,100],[p.guard,310],[p.idle,110]),
  hit:clip([p.hit,205],[p.guard,125]),
  knockout:clip([p.hit,115],[p.kneel,160],[p.down,240]),
  down:clip([p.down,380]),
  revive:clip([p.down,120],[p.kneel,170],[p.rise,190],[p.idle,120]),
  victory:clip([p.victory,730],[p.raise,730],[p.victory,220]),
});
export function configureGald(actor) {
  return {...actor,file:'gald-battle',clips:galdClips,resultFrame:galdClips.victory[0]};
}
export function galdPose(view,actor) {
  const result=heldResultPose(view,'gald',actor);
  if(result)return result;
  const m=view.motion.gald,t=m?view.clock-m.start:-1;
  if(!m||t<0||t>=m.duration||!actor.clips[m.clip]){
    const clip=view.vitals.gald.hp<=0?'down':'idle';
    return {clip,file:actor.file,frame:actor.clips[clip][0]};
  }
  const clip=m.clip,frames=actor.clips[clip];
  if(clip==='attack'){
    const first=m.contact??m.duration/2,second=m.strikeCount===2?first+(m.hitInterval??95):Infinity;
    let i=5;
    if(t<90)i=0;
    else if(t<first)i=1;
    else if(t<first+106)i=2;
    else if(t<second&&m.strikeCount===2)i=3;
    else if(t<second+120&&m.strikeCount===2)i=4;
    return {clip,file:actor.file,frame:frames[i]};
  }
  let time=t/m.duration*frames.reduce((sum,f)=>sum+f.ms,0);
  const frame=frames.find(f=>{if(time<f.ms)return true;time-=f.ms;return false;})??frames.at(-1);
  return {clip,file:actor.file,frame};
}
