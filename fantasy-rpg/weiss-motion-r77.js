import {heldResultPose} from './victory-loop-r58.js?v=58';
import {actorPosition} from './battle-visuals-r38.js?v=38';

export const weissBattle='r77/weiss-battle';
export const weissField='r77/weiss-field';
export const weissEquipment='r77/weiss-equipment';
export const weissPortrait='assets/r77/weiss-portrait.png';
export const weissPoses=Object.freeze({
  idle:0,windup:1,strike:2,retract:3,guard:4,hit:5,down:6,rise:7,
  victory:8,rest:9,dash:10,brake:11,
});
const p=weissPoses;
const clip=(...frames)=>frames.map(([i,ms])=>({x:i%4*240,y:Math.floor(i/4)*216,w:240,h:216,ms}));
export const weissClips=Object.freeze({
  idle:clip([p.idle,520]),
  windup:clip([p.idle,85],[p.windup,155]),
  attack:clip([p.idle,95],[p.windup,225],[p.strike,135],[p.retract,245]),
  cast:clip([p.idle,200],[p.guard,210],[p.idle,180]),
  dash:clip([p.idle,70],[p.windup,230],[p.dash,110],[p.brake,240],[p.retract,150]),
  guard:clip([p.idle,100],[p.guard,310],[p.idle,110]),
  hit:clip([p.hit,205],[p.retract,125]),
  knockout:clip([p.hit,115],[p.rise,160],[p.down,240]),
  down:clip([p.down,380]),
  revive:clip([p.down,120],[p.rise,230],[p.retract,180],[p.idle,120]),
  victory:clip([p.victory,730],[p.rest,730],[p.victory,220]),
});
export function configureWeiss(actor){
  return {...actor,file:'weiss-battle',clips:weissClips,resultFrame:weissClips.victory[0]};
}
export function weissPose(view,actor){
  const result=heldResultPose(view,'weiss',actor);
  if(result)return result;
  const motion=view.motion.weiss,t=motion?view.clock-motion.start:-1;
  const clip=motion?.pose??motion?.clip;
  if(!motion||t<0||t>=motion.duration||!actor.clips[clip]){
    const fallback=view.vitals.weiss.hp<=0?'down':'idle';
    return {clip:fallback,file:actor.file,frame:actor.clips[fallback][0]};
  }
  const frames=actor.clips[clip];
  let time=t/motion.duration*frames.reduce((sum,f)=>sum+f.ms,0);
  if(clip==='attack'||clip==='dash'){
    const contact=motion.contact??Math.floor(motion.duration*.54);
    const poseContact=frames[0].ms+frames[1].ms;
    time=t<contact?t/contact*poseContact:poseContact+(t-contact)/(motion.duration-contact)*(frames.slice(2).reduce((sum,f)=>sum+f.ms,0));
  }
  const frame=frames.find(f=>{if(time<f.ms)return true;time-=f.ms;return false;})??frames.at(-1);
  return {clip,file:actor.file,frame};
}

export function weissTrail(view,box,formation){
  const m=view.motion.weiss;
  const elapsed=m?view.clock-m.start:-1;
  if(m?.pose!=='dash'||elapsed<135||elapsed>m.contact+120)return [];
  const current=actorPosition(view,'weiss',box,formation),echoes=[];
  for(const [lag,alpha] of [[100,.16],[50,.30]]){
    const clock=view.clock-lag;
    if(clock<m.start)continue;
    const point=actorPosition({...view,clock},'weiss',box,formation);
    if(Math.hypot(point.x-current.x,point.y-current.y)>5)echoes.push({...point,clock,alpha});
  }
  return echoes;
}
