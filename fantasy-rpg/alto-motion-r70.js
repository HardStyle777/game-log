import {heldResultPose} from './victory-loop-r58.js?v=58';

export const altoBattle='r70/alto-battle';
export const altoField='r70/alto-field';
export const altoEquipment='r70/alto-equipment';
export const altoPortrait='assets/r70/alto-portrait.png';
export const altoPoses=Object.freeze({
  idle:0,raise:1,draw:2,release:3,recover:4,guard:5,
  hit:6,down:7,kneel:8,rise:9,victory:10,salute:11,
});
const p=altoPoses;
function clip(...frames) {
  return frames.map(([i,ms])=>({x:i%4*240,y:Math.floor(i/4)*216,w:240,h:216,ms}));
}
export const altoClips=Object.freeze({
  idle:clip([p.idle,530]),
  windup:clip([p.idle,80],[p.raise,135],[p.draw,240]),
  attack:clip([p.raise,92],[p.draw,174],[p.release,230],[p.recover,160],[p.idle,70]),
  cast:clip([p.idle,120],[p.kneel,360],[p.idle,120]),
  guard:clip([p.idle,100],[p.guard,325],[p.idle,95]),
  hit:clip([p.hit,220],[p.guard,90]),
  knockout:clip([p.hit,120],[p.kneel,150],[p.down,240]),
  down:clip([p.down,390]),
  revive:clip([p.down,120],[p.kneel,180],[p.rise,210],[p.idle,120]),
  victory:clip([p.victory,720],[p.salute,680],[p.victory,190]),
});
export function configureAlto(actor) {
  return {...actor,file:'alto-battle',clips:altoClips,resultFrame:altoClips.victory[0]};
}
export function altoPose(view,actor) {
  const result=heldResultPose(view,'alto',actor);
  if(result)return result;
  const m=view.motion.alto,t=m?view.clock-m.start:-1;
  if(!m||t<0||t>=m.duration||!actor.clips[m.clip]){
    const clip=view.vitals.alto.hp<=0?'down':'idle';
    return {clip,file:actor.file,frame:actor.clips[clip][0]};
  }
  const clip=m.clip,frames=actor.clips[clip];
  if(clip==='attack'){
    const launch=m.launch??(m.contact??m.duration/2)*.53;
    const contact=m.contact??m.duration/2;
    const j=t<launch*.43?0:t<launch?1:t<contact+86?2:t<m.duration-80?3:4;
    return {clip,file:actor.file,frame:frames[j]};
  }
  let time=t/m.duration*frames.reduce((sum,f)=>sum+f.ms,0);
  const frame=frames.find(f=>{if(time<f.ms)return true;time-=f.ms;return false;})??frames.at(-1);
  return {clip,file:actor.file,frame};
}
