import * as prior from './field-actor-r73.js';

export const FIELD_ACTORS=Object.freeze([...prior.FIELD_ACTORS,'elna']);
export function fieldActor(id){return id==='elna'?id:prior.fieldActor(id);}
export function nextFieldActor(id){return FIELD_ACTORS[(FIELD_ACTORS.indexOf(fieldActor(id))+1)%FIELD_ACTORS.length];}
export function motionClock(previous,state,id,running,dt){
  if(id!=='elna')return prior.motionClock(previous,state,id,running,dt);
  const phase=previous?{...previous,key:previous.key.replace(':elna:',':shion:')}:null;
  const clock=prior.motionClock(phase,state,'shion',running,dt);
  return {...clock,key:clock.key.replace(':shion:',':elna:')};
}
export function fieldFrame(state,elapsed=0,running=false,id='fia',idle=0){
  if(id!=='elna')return prior.fieldFrame(state,elapsed,running,id,idle);
  return {...prior.fieldFrame(state,elapsed,running,'shion',idle),asset:'elna'};
}
export function drawFieldActor(ctx,state,images,t,run,id,idle){
  if(id!=='elna')return prior.drawFieldActor(ctx,state,images,t,run,id,idle);
  const f=fieldFrame(state,t,run,id,idle);
  ctx.drawImage(images.elna,f.sx,f.sy,f.sw,f.sh,f.dx,f.dy,f.dw,f.dh);
  return f;
}
export function explorationFrame(id,mode,direction,t=0){
  return prior.explorationFrame(id==='elna'?'shion':id,mode,direction,t);
}
