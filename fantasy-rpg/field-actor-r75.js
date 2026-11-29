import * as prior from './field-actor-r74.js';

export const FIELD_ACTORS=Object.freeze([...prior.FIELD_ACTORS,'lloyd']);
export function fieldActor(id){return id==='lloyd'?id:prior.fieldActor(id);}
export function nextFieldActor(id){return FIELD_ACTORS[(FIELD_ACTORS.indexOf(fieldActor(id))+1)%FIELD_ACTORS.length];}
export function motionClock(previous,state,id,running,dt){
  if(id!=='lloyd')return prior.motionClock(previous,state,id,running,dt);
  const phase=previous?{...previous,key:previous.key.replace(':lloyd:',':elna:')}:null;
  const clock=prior.motionClock(phase,state,'elna',running,dt);
  return {...clock,key:clock.key.replace(':elna:',':lloyd:')};
}
export function fieldFrame(state,elapsed=0,running=false,id='fia',idle=0){
  if(id!=='lloyd')return prior.fieldFrame(state,elapsed,running,id,idle);
  return {...prior.fieldFrame(state,elapsed,running,'elna',idle),asset:'lloyd'};
}
export function drawFieldActor(ctx,state,images,t,run,id,idle){
  if(id!=='lloyd')return prior.drawFieldActor(ctx,state,images,t,run,id,idle);
  const f=fieldFrame(state,t,run,id,idle);
  ctx.drawImage(images.lloyd,f.sx,f.sy,f.sw,f.sh,f.dx,f.dy,f.dw,f.dh);
  return f;
}
export function explorationFrame(id,mode,direction,t=0){
  return prior.explorationFrame(id==='lloyd'?'elna':id,mode,direction,t);
}
