import * as prior from './field-actor-r72.js';

export const FIELD_ACTORS=Object.freeze([...prior.FIELD_ACTORS,'shion']);
export function fieldActor(id){return id==='shion'?id:prior.fieldActor(id);}
export function nextFieldActor(id){return FIELD_ACTORS[(FIELD_ACTORS.indexOf(fieldActor(id))+1)%FIELD_ACTORS.length];}
export function motionClock(previous,state,id,running,dt){
  if(id!=='shion')return prior.motionClock(previous,state,id,running,dt);
  const phase=previous?{...previous,key:previous.key.replace(':shion:',':mira:')}:null;
  const clock=prior.motionClock(phase,state,'mira',running,dt);
  return {...clock,key:clock.key.replace(':mira:',':shion:')};
}
export function fieldFrame(state,elapsed=0,running=false,id='fia',idle=0){
  if(id!=='shion')return prior.fieldFrame(state,elapsed,running,id,idle);
  return {...prior.fieldFrame(state,elapsed,running,'mira',idle),asset:'shion'};
}
export function drawFieldActor(ctx,state,images,t,run,id,idle){
  if(id!=='shion')return prior.drawFieldActor(ctx,state,images,t,run,id,idle);
  const f=fieldFrame(state,t,run,id,idle);
  ctx.drawImage(images.shion,f.sx,f.sy,f.sw,f.sh,f.dx,f.dy,f.dw,f.dh);
  return f;
}
export function explorationFrame(id,mode,direction,t=0){
  return prior.explorationFrame(id==='shion'?'mira':id,mode,direction,t);
}
