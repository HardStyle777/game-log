import {heldResultPose} from './victory-loop-r58.js?v=58';

export const lloydBattle='r75/lloyd-battle';
export const lloydField='r75/lloyd-field';
export const lloydEquipment='r75/lloyd-equipment';
export const lloydPortrait='assets/r75/lloyd-portrait.png';
export const lloydPoses=Object.freeze({
  idle:0,windup:1,thrust:2,retract:3,guard:4,hit:5,down:6,rise:7,
  victory:8,salute:9,pierce:10,recover:11,
});
const p=lloydPoses;
const clip=(...frames)=>frames.map(([i,ms])=>({x:i%4*240,y:Math.floor(i/4)*216,w:240,h:216,ms}));
export const lloydClips=Object.freeze({
  idle:clip([p.idle,520]),
  windup:clip([p.idle,84],[p.windup,160]),
  attack:clip([p.idle,90],[p.windup,230],[p.thrust,145],[p.retract,220]),
  pierce:clip([p.idle,105],[p.windup,350],[p.pierce,165],[p.recover,200]),
  cast:clip([p.idle,235],[p.guard,185],[p.idle,230]),
  guard:clip([p.idle,100],[p.guard,310],[p.idle,110]),
  hit:clip([p.hit,205],[p.retract,125]),
  knockout:clip([p.hit,115],[p.rise,160],[p.down,240]),
  down:clip([p.down,380]),
  revive:clip([p.down,120],[p.rise,230],[p.retract,180],[p.idle,120]),
  victory:clip([p.victory,730],[p.salute,730],[p.victory,220]),
});
export function configureLloyd(actor){
  return {...actor,file:'lloyd-battle',clips:lloydClips,resultFrame:lloydClips.victory[0]};
}
export function lloydPose(view,actor){
  const result=heldResultPose(view,'lloyd',actor);
  if(result)return result;
  const motion=view.motion.lloyd,t=motion?view.clock-motion.start:-1;
  if(!motion||t<0||t>=motion.duration||!actor.clips[motion.clip]){
    const clip=view.vitals.lloyd.hp<=0?'down':'idle';
    return {clip,file:actor.file,frame:actor.clips[clip][0]};
  }
  const clip=motion.pose??motion.clip,frames=actor.clips[clip];
  if(clip==='attack'||clip==='pierce'){
    const contact=motion.contact??Math.floor(motion.duration*.54);
    const hitEnd=contact+frames[2].ms;
    const index=t<contact*.26?0:t<contact?1:t<hitEnd?2:3;
    return {clip,file:actor.file,frame:frames[index]};
  }
  let time=t/motion.duration*frames.reduce((sum,f)=>sum+f.ms,0);
  const frame=frames.find(f=>{if(time<f.ms)return true;time-=f.ms;return false;})??frames.at(-1);
  return {clip,file:actor.file,frame};
}
