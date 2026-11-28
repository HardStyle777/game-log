import {heldResultPose} from './victory-loop-r58.js?v=58';

export const miraBattle='r72/mira-battle';
export const miraField='r72/mira-field';
export const miraEquipment='r72/mira-equipment';
export const miraPortrait='assets/r72/mira-portrait.png';
export const miraPoses=Object.freeze({
  idle:0,retrieve:1,windup:2,release:3,recover:4,guard:5,
  hit:6,down:7,kneel:8,rise:9,victory:10,raise:11,
});
const p=miraPoses;
const clip=(...frames)=>frames.map(([i,ms])=>({x:i%4*240,y:Math.floor(i/4)*216,w:240,h:216,ms}));
export const miraClips=Object.freeze({
  idle:clip([p.idle,520]),
  windup:clip([p.idle,84],[p.retrieve,125],[p.windup,190]),
  attack:clip([p.idle,75],[p.retrieve,110],[p.windup,150],[p.release,160],[p.recover,175],[p.idle,60]),
  cast:clip([p.idle,120],[p.retrieve,220],[p.raise,180],[p.idle,120]),
  guard:clip([p.idle,100],[p.guard,310],[p.idle,110]),
  hit:clip([p.hit,205],[p.guard,125]),
  knockout:clip([p.hit,115],[p.kneel,160],[p.down,240]),
  down:clip([p.down,380]),
  revive:clip([p.down,120],[p.kneel,170],[p.rise,190],[p.idle,120]),
  victory:clip([p.victory,730],[p.raise,730],[p.victory,220]),
});
export function configureMira(actor) {
  return {...actor,file:'mira-battle',clips:miraClips,resultFrame:miraClips.victory[0]};
}
export function miraPose(view,actor) {
  const result=heldResultPose(view,'mira',actor);
  if(result)return result;
  const m=view.motion.mira,t=m?view.clock-m.start:-1;
  if(!m||t<0||t>=m.duration||!actor.clips[m.clip]){
    const clip=view.vitals.mira.hp<=0?'down':'idle';
    return {clip,file:actor.file,frame:actor.clips[clip][0]};
  }
  const clip=m.clip,frames=actor.clips[clip];
  if(clip==='attack'){
    const launch=m.launch??Math.floor(m.duration*.42);
    const contact=m.contact??Math.floor(m.duration*.64);
    const i=t<60?0:t<launch*.50?1:t<launch?2:t<launch+105?3:t<contact+125?4:5;
    return {clip,file:actor.file,frame:frames[i]};
  }
  let time=t/m.duration*frames.reduce((sum,f)=>sum+f.ms,0);
  const frame=frames.find(f=>{if(time<f.ms)return true;time-=f.ms;return false;})??frames.at(-1);
  return {clip,file:actor.file,frame};
}
