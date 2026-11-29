import * as prior from './field-actor-r75.js';

export const FIELD_ACTORS=Object.freeze([...prior.FIELD_ACTORS,'noel']);
export function fieldActor(id){return id==='noel'?id:prior.fieldActor(id);}
export function nextFieldActor(id){return FIELD_ACTORS[(FIELD_ACTORS.indexOf(fieldActor(id))+1)%FIELD_ACTORS.length];}
export function motionClock(previous,state,id,running,dt){
  if(id!=='noel')return prior.motionClock(previous,state,id,running,dt);
  const phase=previous?{...previous,key:previous.key.replace(':noel:',':lloyd:')}:null;
  const clock=prior.motionClock(phase,state,'lloyd',running,dt);
  return {...clock,key:clock.key.replace(':lloyd:',':noel:')};
}
export function fieldFrame(state,elapsed=0,running=false,id='fia',idle=0){
  if(id!=='noel')return prior.fieldFrame(state,elapsed,running,id,idle);
  return {...prior.fieldFrame(state,elapsed,running,'lloyd',idle),asset:'noel'};
}
export function drawFieldActor(ctx,state,images,t,run,id,idle){
  if(id!=='noel')return prior.drawFieldActor(ctx,state,images,t,run,id,idle);
  const f=fieldFrame(state,t,run,id,idle);
  ctx.drawImage(images.noel,f.sx,f.sy,f.sw,f.sh,f.dx,f.dy,f.dw,f.dh);
  return f;
}
export function explorationFrame(id,mode,direction,t=0){
  return prior.explorationFrame(id==='noel'?'lloyd':id,mode,direction,t);
}
