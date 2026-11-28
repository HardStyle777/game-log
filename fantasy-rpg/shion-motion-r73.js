import {heldResultPose} from './victory-loop-r58.js?v=58';

export const shionBattle='r73/shion-battle';
export const shionField='r73/shion-field';
export const shionEquipment='r73/shion-equipment';
export const shionPortrait='assets/r73/shion-portrait.png';
export const shionPoses=Object.freeze({
  idle:0,draw:1,charge:2,slash:3,recover:4,guard:5,
  hit:6,down:7,kneel:8,rise:9,victory:10,raise:11,
});
const p=shionPoses;
const clip=(...frames)=>frames.map(([i,ms])=>({x:i%4*240,y:Math.floor(i/4)*216,w:240,h:216,ms}));
export const shionClips=Object.freeze({
  idle:clip([p.idle,520]),
  windup:clip([p.idle,84],[p.draw,125],[p.charge,190]),
  attack:clip([p.idle,75],[p.draw,110],[p.charge,150],[p.slash,160],[p.recover,175],[p.idle,60]),
  cast:clip([p.idle,120],[p.kneel,220],[p.rise,180],[p.idle,120]),
  guard:clip([p.idle,100],[p.guard,310],[p.idle,110]),
  hit:clip([p.hit,205],[p.guard,125]),
  knockout:clip([p.hit,115],[p.kneel,160],[p.down,240]),
  down:clip([p.down,380]),
  revive:clip([p.down,120],[p.kneel,170],[p.rise,190],[p.idle,120]),
  victory:clip([p.victory,730],[p.raise,730],[p.victory,220]),
});
export function configureShion(actor) {
  return {...actor,file:'shion-battle',clips:shionClips,resultFrame:shionClips.victory[0]};
}
export function shionPose(view,actor) {
  const result=heldResultPose(view,'shion',actor);
  if(result)return result;
  const m=view.motion.shion,t=m?view.clock-m.start:-1;
  if(!m||t<0||t>=m.duration||!actor.clips[m.clip]){
    const clip=view.vitals.shion.hp<=0?'down':'idle';
    return {clip,file:actor.file,frame:actor.clips[clip][0]};
  }
  const clip=m.clip,frames=actor.clips[clip];
  if(clip==='attack'){
    const contact=m.contact??Math.floor(m.duration*.54);
    const i=t<75?0:t<contact*(m.magic ? .57 : 1)?1:t<contact?2:t<contact+126?3:t<m.duration-95?4:5;
    return {clip,file:actor.file,frame:frames[i]};
  }
  let time=t/m.duration*frames.reduce((sum,f)=>sum+f.ms,0);
  const frame=frames.find(f=>{if(time<f.ms)return true;time-=f.ms;return false;})??frames.at(-1);
  return {clip,file:actor.file,frame};
}
