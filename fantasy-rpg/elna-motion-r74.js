import {heldResultPose} from './victory-loop-r58.js?v=58';

export const elnaBattle='r74/elna-battle';
export const elnaField='r74/elna-field';
export const elnaEquipment='r74/elna-equipment';
export const elnaPortrait='assets/r74/elna-portrait.png';
export const elnaPoses=Object.freeze({
  idle:0,invite:1,focus:2,ward:3,strike:4,guard:5,
  hit:6,down:7,kneel:8,rise:9,victory:10,raise:11,
});
const p=elnaPoses;
const clip=(...frames)=>frames.map(([i,ms])=>({x:i%4*240,y:Math.floor(i/4)*216,w:240,h:216,ms}));
export const elnaClips=Object.freeze({
  idle:clip([p.idle,520]),
  windup:clip([p.idle,84],[p.invite,160]),
  attack:clip([p.idle,220],[p.strike,130],[p.idle,240]),
  cast:clip([p.invite,180],[p.focus,250],[p.ward,210],[p.invite,190]),
  guard:clip([p.idle,100],[p.guard,310],[p.idle,110]),
  hit:clip([p.hit,205],[p.guard,125]),
  knockout:clip([p.hit,115],[p.kneel,160],[p.down,240]),
  down:clip([p.down,380]),
  revive:clip([p.down,120],[p.kneel,170],[p.rise,190],[p.idle,120]),
  victory:clip([p.victory,730],[p.raise,730],[p.victory,220]),
});
export function configureElna(actor) {
  return {...actor,file:'elna-battle',clips:elnaClips,resultFrame:elnaClips.victory[0]};
}
export function elnaPose(view,actor) {
  const result=heldResultPose(view,'elna',actor);
  if(result)return result;
  const m=view.motion.elna,t=m?view.clock-m.start:-1;
  if(!m||t<0||t>=m.duration||!actor.clips[m.clip]){
    const clip=view.vitals.elna.hp<=0?'down':'idle';
    return {clip,file:actor.file,frame:actor.clips[clip][0]};
  }
  const clip=m.clip,frames=actor.clips[clip];
  if(clip==='attack'){
    const contact=m.contact??Math.floor(m.duration*.54);
    const i=t<contact?0:t<contact+140?1:2;
    return {clip,file:actor.file,frame:frames[i]};
  }
  if(clip==='cast'){
    const contact=m.contact??m.duration*.55;
    const i=t<contact*.42?0:t<contact?1:t<contact+215?2:3;
    return {clip,file:actor.file,frame:frames[i]};
  }
  let time=t/m.duration*frames.reduce((sum,f)=>sum+f.ms,0);
  const frame=frames.find(f=>{if(time<f.ms)return true;time-=f.ms;return false;})??frames.at(-1);
  return {clip,file:actor.file,frame};
}
