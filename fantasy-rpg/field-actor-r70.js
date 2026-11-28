import * as prior from './field-actor-r69.js';

export const FIELD_ACTORS=Object.freeze([...prior.FIELD_ACTORS,'alto']);
export function fieldActor(id){return id==='alto'?id:prior.fieldActor(id);}
export function nextFieldActor(id){return FIELD_ACTORS[(FIELD_ACTORS.indexOf(fieldActor(id))+1)%FIELD_ACTORS.length];}
export function motionClock(previous,state,id,running,dt){
  if(id!=='alto')return prior.motionClock(previous,state,id,running,dt);
  const phase=previous?{...previous,key:previous.key.replace(':alto:',':cecilia:')}:null;
  const clock=prior.motionClock(phase,state,'cecilia',running,dt);
  return {...clock,key:clock.key.replace(':cecilia:',':alto:')};
}
export function fieldFrame(state,elapsed=0,running=false,id='fia',idle=0){
  if(id!=='alto')return prior.fieldFrame(state,elapsed,running,id,idle);
  return {...prior.fieldFrame(state,elapsed,running,'cecilia',idle),asset:'alto'};
}
export function drawFieldActor(ctx,state,images,t,run,id,idle){
  if(id!=='alto')return prior.drawFieldActor(ctx,state,images,t,run,id,idle);
  const f=fieldFrame(state,t,run,id,idle);
  ctx.drawImage(images.alto,f.sx,f.sy,f.sw,f.sh,f.dx,f.dy,f.dw,f.dh);
  return f;
}
export function explorationFrame(id,mode,direction,t=0){
  return prior.explorationFrame(id==='alto'?'cecilia':id,mode,direction,t);
}
