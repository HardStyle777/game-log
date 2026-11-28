import {applyLayers,readGearTexture,rectanglePlan} from './gear-layer-r66.js';
import {miraGear} from './mira-options-r72.js';
import {battlePlacements,fieldPlacements} from './mira-anchors-r72.js';

const dimensions={battle:[240,216,battlePlacements],field:[96,96,fieldPlacements]};
const order=['body','feet','head','accessory','offhand','main'];
const bundles=new WeakMap();

function raster(image) {
  const canvas=document.createElement('canvas');
  canvas.width=image.naturalWidth??image.width;
  canvas.height=image.naturalHeight??image.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(image,0,0);
  return ctx;
}

function mask(plan,raw,keep) {
  if(!plan)return null;
  const paint=[];
  for(let j=0;j<plan.paint.length;j+=2){
    const i=plan.paint[j];
    if(keep(raw[i],raw[i+1],raw[i+2]))paint.push(i,plan.paint[j+1]);
  }
  return {...plan,paint:Uint32Array.from(paint)};
}
const pouch=(r,g,b)=>b>r*.90&&g>=r&&b>35;
const jacket=(r,g,b)=>r>g*1.08&&g>b*1.25&&r>90&&r<210;
const leather=(r,g,b)=>r>g+8&&g>b-4&&r<158;

function prepare(source,art,kind,w,h,placements) {
  const cached=bundles.get(source);
  if(cached?.art===art&&cached.kind===kind)return cached;
  const ink=readGearTexture(raster(art)),ctx=raster(source);
  const cells=placements.map((p,i)=>{
    const x=i%4*w,y=Math.floor(i/4)*h,raw=ctx.getImageData(x,y,w,h).data;
    const tile=(n,rect,view)=>rectanglePlan(raw,w,h,ink,n,rect,'ink',view);
    return {x,y,raw,slots:{
      main:[tile(0,p.vial)],
      offhand:[mask(tile(1,p.pouch),raw,pouch)],
      head:[tile(2,p.head)],
      body:[mask(tile(3,p.coat),raw,jacket)],
      feet:p.boots.map(point=>mask(tile(4,point),raw,leather)),
      accessory:[tile(5,p.badge)],
    }};
  });
  const bundle={art,kind,cells,ink};
  bundles.set(source,bundle);
  return bundle;
}

export function equipMira(source,art,kind,value={}) {
  const [w,h,placements]=dimensions[kind]??[];
  if(!source||!w||(source.naturalWidth??source.width)!==4*w||
    (source.naturalHeight??source.height)!==placements.length/4*h)throw Error('Invalid Mira sprite sheet');
  const gear=miraGear.appearance(value),active=order.filter(key=>gear[key]!==miraGear.defaults[key]);
  if(!active.length)return source;
  const {cells,ink}=prepare(source,art,kind,w,h,placements),ctx=raster(source);
  for(const {x,y,raw,slots} of cells){
    const frame=ctx.getImageData(x,y,w,h);
    if(active.includes('body')){
      // Preserve the original folds while blending the blue-green cloth into the jacket.
      const paint=slots.body[0]?.paint??[];
      for(let j=0;j<paint.length;j+=2){
        const i=paint[j],q=paint[j+1];
        frame.data[i]=raw[i]*.35+ink[q]*.45;
        frame.data[i+1]=raw[i+1]*.52+ink[q+1]*.48;
        frame.data[i+2]=(raw[i+2]+raw[i+1])*.32+ink[q+2]*.48;
      }
    }
    frame.data.set(applyLayers(raw,frame.data,ink,active.flatMap(key=>key==='body'?[]:slots[key])));
    ctx.putImageData(frame,x,y);
  }
  return ctx.canvas;
}
