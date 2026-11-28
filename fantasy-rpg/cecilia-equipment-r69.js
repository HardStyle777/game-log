import {applyLayers,readGearTexture,rectanglePlan} from './gear-layer-r66.js';
import {ceciliaGear} from './cecilia-options-r69.js';
import {battlePlacements,fieldPlacements} from './cecilia-anchors-r69.js';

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

function prep(source, art, kind, w, h, placements) {
  const cached=bundles.get(source);
  if(cached?.art===art&&cached.kind===kind)return cached;
  const ink=readGearTexture(raster(art)),ctx=raster(source);
  const cells=placements.map((p,i)=>{
    const x=i%4*w,y=Math.floor(i/4)*h,raw=ctx.getImageData(x,y,w,h).data;
    const tile=(n,rect,mode='ink',view)=>rectanglePlan(raw,w,h,ink,n,rect,mode,view);
    // Keep the robe folds, belt, blonde braid, and hands in the source sprite.
    const trim=mask(tile(3,p.body),raw,(r,g,b)=>b>=g-10&&b>=r-8&&g>56&&g<183);
    const slots={
      main:[tile(0,p.staff,'over')],
      offhand:[tile(1,p.seal)],
      head:[tile(2,p.head)],
      feet:p.boots.map((point,j)=>mask(tile(4,point,'ink',j%2?[1,0]:[0,1]),raw,
        (r,g,b)=>r>=g&&g>=b-7&&r<132)),
      accessory:[tile(5,p.charm)],
    };
    return {x,y,raw,slots,trim:trim?.paint??[]};
  });
  const bundle={art,kind,cells,ink};
  bundles.set(source,bundle);
  return bundle;
}

export function equipCecilia(source,art,kind,value={}) {
  const [w,h,placements]=dimensions[kind]??[];
  if(!source||!w||(source.naturalWidth??source.width)!==4*w||
    (source.naturalHeight??source.height)!==placements.length/4*h)throw Error('Invalid Cecilia sprite sheet');
  const gear=ceciliaGear.appearance(value),active=order.filter(key=>gear[key]!==ceciliaGear.defaults[key]);
  if(!active.length)return source;
  const {cells,ink}=prep(source,art,kind,w,h,placements),ctx=raster(source);
  for(const {x,y,raw,slots,trim} of cells){
    const frame=ctx.getImageData(x,y,w,h);
    if(active.includes('body')){
      for(let j=0;j<trim.length;j+=2){
        const i=trim[j];
        frame.data[i]=Math.round(raw[i]*.68);
        frame.data[i+1]=Math.round(raw[i+1]*1.08);
        frame.data[i+2]=Math.round(raw[i+2]*1.02);
      }
    }
    frame.data.set(applyLayers(raw,frame.data,ink,active.flatMap(key=>slots[key]??[])));
    ctx.putImageData(frame,x,y);
  }
  return ctx.canvas;
}
