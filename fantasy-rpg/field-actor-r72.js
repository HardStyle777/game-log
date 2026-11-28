import * as prior from './field-actor-r71.js';

export const FIELD_ACTORS=Object.freeze([...prior.FIELD_ACTORS,'mira']);
export function fieldActor(id){return id==='mira'?id:prior.fieldActor(id);}
export function nextFieldActor(id){return FIELD_ACTORS[(FIELD_ACTORS.indexOf(fieldActor(id))+1)%FIELD_ACTORS.length];}
export function motionClock(previous,state,id,running,dt){
  if(id!=='mira')return prior.motionClock(previous,state,id,running,dt);
  const phase=previous?{...previous,key:previous.key.replace(':mira:',':gald:')}:null;
  const clock=prior.motionClock(phase,state,'gald',running,dt);
  return {...clock,key:clock.key.replace(':gald:',':mira:')};
}
export function fieldFrame(state,elapsed=0,running=false,id='fia',idle=0){
  if(id!=='mira')return prior.fieldFrame(state,elapsed,running,id,idle);
  return {...prior.fieldFrame(state,elapsed,running,'gald',idle),asset:'mira'};
}
export function drawFieldActor(ctx,state,images,t,run,id,idle){
  if(id!=='mira')return prior.drawFieldActor(ctx,state,images,t,run,id,idle);
  const f=fieldFrame(state,t,run,id,idle);
  ctx.drawImage(images.mira,f.sx,f.sy,f.sw,f.sh,f.dx,f.dy,f.dw,f.dh);
  return f;
}
export function explorationFrame(id,mode,direction,t=0){
  return prior.explorationFrame(id==='mira'?'gald':id,mode,direction,t);
}
