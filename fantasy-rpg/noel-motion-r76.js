import {heldResultPose} from './victory-loop-r58.js?v=58';

export const noelBattle='r76/noel-battle';
export const noelField='r76/noel-field';
export const noelEquipment='r76/noel-equipment';
export const noelPortrait='assets/r76/noel-portrait.png';
export const noelPoses=Object.freeze({
  idle:0,windup:1,strike:2,retract:3,guard:4,hit:5,down:6,rise:7,
  victory:8,bow:9,pluckDown:10,pluckUp:11,
});
const p=noelPoses;
const clip=(...frames)=>frames.map(([i,ms])=>({x:i%4*240,y:Math.floor(i/4)*216,w:240,h:216,ms}));
export const noelClips=Object.freeze({
  idle:clip([p.idle,520]),
  windup:clip([p.idle,84],[p.windup,160]),
  attack:clip([p.idle,100],[p.windup,250],[p.strike,145],[p.retract,210]),
  cast:clip([p.idle,200],[p.guard,210],[p.idle,180]),
  song:clip([p.idle,240],[p.pluckDown,220],[p.pluckUp,180],[p.pluckDown,180],[p.pluckUp,180],[p.retract,120]),
  guard:clip([p.idle,100],[p.guard,310],[p.idle,110]),
  hit:clip([p.hit,205],[p.retract,125]),
  knockout:clip([p.hit,115],[p.rise,160],[p.down,240]),
  down:clip([p.down,380]),
  revive:clip([p.down,120],[p.rise,230],[p.retract,180],[p.idle,120]),
  victory:clip([p.victory,730],[p.bow,730],[p.victory,220]),
});
export function configureNoel(actor){
  return {...actor,file:'noel-battle',clips:noelClips,resultFrame:noelClips.victory[0]};
}
export function noelPose(view,actor){
  const result=heldResultPose(view,'noel',actor);
  if(result)return result;
  const motion=view.motion.noel,t=motion?view.clock-motion.start:-1;
  const clip=motion?.pose??motion?.clip;
  if(!motion||t<0||t>=motion.duration||!actor.clips[clip]){
    const fallback=view.vitals.noel.hp<=0?'down':'idle';
    return {clip:fallback,file:actor.file,frame:actor.clips[fallback][0]};
  }
  const frames=actor.clips[clip];
  if(clip==='attack'){
    const contact=motion.contact??Math.floor(motion.duration*.54);
    const index=t<contact*.26?0:t<contact?1:t<contact+frames[2].ms?2:3;
    return {clip,file:actor.file,frame:frames[index]};
  }
  let time=t/motion.duration*frames.reduce((sum,f)=>sum+f.ms,0);
  const frame=frames.find(f=>{if(time<f.ms)return true;time-=f.ms;return false;})??frames.at(-1);
  return {clip,file:actor.file,frame};
}
