import {applyLayers,readGearTexture,rectanglePlan} from './gear-layer-r66.js';
import {shionGear} from './shion-options-r73.js';
import {battlePlacements,fieldPlacements} from './shion-anchors-r73.js';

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
const steel=(r,g,b)=>r>72&&Math.abs(r-g)<38&&b>=g-25;
const darkCloth=(r,g,b)=>r>=25&&r<150&&g<135&&b>=g-15;
const leather=(r,g,b)=>r<145&&g<123&&b<138;

function prepare(source,art,kind,w,h,placements) {
  const cached=bundles.get(source);
  if(cached?.art===art&&cached.kind===kind)return cached;
  const ink=readGearTexture(raster(art)),ctx=raster(source);
  const cells=placements.map((p,i)=>{
    const x=i%4*w,y=Math.floor(i/4)*h,raw=ctx.getImageData(x,y,w,h).data;
    const tile=(n,rect,view)=>rectanglePlan(raw,w,h,ink,n,rect,'ink',view);
    return {x,y,raw,slots:{
      main:[p.blade?.[3]>=22?mask(tile(0,p.blade),raw,steel):tile(0,p.blade)],
      offhand:[mask(tile(1,p.sheath),raw,darkCloth)],
      head:[tile(2,p.head)],
      body:[mask(tile(3,p.coat),raw,darkCloth)],
      feet:p.boots.map(point=>mask(tile(4,point),raw,leather)),
      accessory:[tile(5,p.badge)],
    }};
  });
  const bundle={art,kind,cells,ink};
  bundles.set(source,bundle);
  return bundle;
}

export function equipShion(source,art,kind,value={}) {
  const [w,h,placements]=dimensions[kind]??[];
  if(!source||!w||(source.naturalWidth??source.width)!==4*w||
    (source.naturalHeight??source.height)!==placements.length/4*h)throw Error('Invalid Shion sprite sheet');
  const gear=shionGear.appearance(value),active=order.filter(key=>gear[key]!==shionGear.defaults[key]);
  if(!active.length)return source;
  const {cells,ink}=prepare(source,art,kind,w,h,placements),ctx=raster(source);
  for(const {x,y,raw,slots} of cells){
    const frame=ctx.getImageData(x,y,w,h);
    frame.data.set(applyLayers(raw,frame.data,ink,active.flatMap(key=>slots[key])));
    ctx.putImageData(frame,x,y);
  }
  return ctx.canvas;
}
