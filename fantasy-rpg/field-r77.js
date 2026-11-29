import {read,claim,trade} from './adventure-r34.js';
import {MAPS,W,H,newState,restore,move,transition,interact,encounter,returnBattle,camera} from './field-model-r34.js?v=34';
import {render} from './field-art-r52.js?v=52';
import {fieldActor,nextFieldActor,fieldFrame,motionClock,drawFieldActor,explorationFrame} from './field-actor-r77.js';
import {character as previousCharacter,drawPreview,slotIds} from './character-visual-r52.js?v=52';
import {leonGear as leonGearApi,fiaGear,leonOptions,fiaOptions} from './gear-options-r66.js?v=66';
import {appearanceSources,configureBattleMeta,buildBattleAppearance,equipLeonField,equipFiaSource,fieldMotion,buildGlenField,buildLuciaField,buildCeciliaField,buildAltoField,buildGaldField,buildMiraField,buildShionField,buildElnaField,buildLloydField,buildNoelField,buildWeissField} from './battle-appearance-r77.js';
import {availableModes,poseSelection,labels as poseLabels} from './pose-preview-r55.js?v=55';
import {loopFrame} from './victory-loop-r58.js?v=58';
import {createPreviewCache,timedClipFrame} from './appearance-preview-r61.js?v=61';
import {createPixelSurface} from './battle-surface.js?v=27';
import {glenField,glenPortrait} from './glen-motion-r67.js';
import {glenGear,glenOptions} from './glen-options-r67.js';
import {luciaField,luciaPortrait} from './lucia-motion-r68.js';
import {luciaGear,luciaOptions} from './lucia-options-r68.js';
import {ceciliaField,ceciliaPortrait} from './cecilia-motion-r69.js';
import {ceciliaGear,ceciliaOptions} from './cecilia-options-r69.js';
import {readRoster,saveRoster} from './party-roster-r77.js';
import {altoField,altoPortrait} from './alto-motion-r70.js';
import {altoGear,altoOptions} from './alto-options-r70.js';
import {galdField,galdPortrait} from './gald-motion-r71.js';
import {galdGear,galdOptions} from './gald-options-r71.js';
import {miraField,miraPortrait} from './mira-motion-r72.js';
import {miraGear,miraOptions} from './mira-options-r72.js';
import {shionField,shionPortrait} from './shion-motion-r73.js';
import {shionGear,shionOptions} from './shion-options-r73.js';
import {elnaField,elnaPortrait} from './elna-motion-r74.js';
import {elnaGear,elnaOptions} from './elna-options-r74.js';
import {lloydField,lloydPortrait} from './lloyd-motion-r75.js';
import {lloydGear,lloydOptions} from './lloyd-options-r75.js';
import {noelField,noelPortrait} from './noel-motion-r76.js';
import {noelGear,noelOptions} from './noel-options-r76.js';
import {weissField,weissPortrait} from './weiss-motion-r77.js';
import {weissGear,weissOptions} from './weiss-options-r77.js';
const character=id=>id==='weiss'?{name:'ヴァイス',portrait:weissPortrait}:id==='noel'?{name:'ノエル',portrait:noelPortrait}:id==='lloyd'?{name:'ロイド',portrait:lloydPortrait}:id==='elna'?{name:'エルナ',portrait:elnaPortrait}:id==='shion'?{name:'シオン',portrait:shionPortrait}:id==='mira'?{name:'ミラ',portrait:miraPortrait}:id==='gald'?{name:'ガルド',portrait:galdPortrait}:id==='alto'?{name:'アルト',portrait:altoPortrait}:id==='cecilia'?{name:'セシリア',portrait:ceciliaPortrait}:id==='lucia'?{name:'ルシア',portrait:luciaPortrait}:id==='glen'?{name:'グレン',portrait:glenPortrait}:previousCharacter(id);
const $=id=>document.getElementById(id),cv=$('map'),ctx=cv.getContext('2d'),mini=$('mini').getContext('2d');
const surface=createPixelSurface(cv,ctx,{w:W,h:H}),artRoot='assets/r27/',townArt='assets/r30/';
const KEY='fantasy-field-r19',RESULT='fantasy-field-result',PENDING='fantasy-field-pending';
function get(k){try{return JSON.parse(sessionStorage.getItem(k)||'null')}catch{return null}}
function put(k,v){try{sessionStorage.setItem(k,JSON.stringify(v))}catch{}}
function del(k){try{sessionStorage.removeItem(k)}catch{}}
let state=restore(get(KEY)),pending=get(PENDING),result=get(RESULT),note='スティックを倒して移動。近くで「調べる」。';
if(pending&&result&&pending.token===result.token&&pending.map===state.map){state=returnBattle(state,result.outcome,pending.id);note=result.outcome==='win'?'勝利。探索を続けられます。':result.outcome==='loss'?'探索試験に復帰しました。':'戦闘試験を終了しました。';}
del(PENDING);del(RESULT);put(KEY,state);
const ACTOR_KEY='fantasy-field-preview-actor-r42';let actor=fieldActor(get(ACTOR_KEY));
function updateActor(){ $('fieldActor').textContent='操作表示：'+character(actor).name; $('gearOpen').textContent=character(actor).name+'外観'; }
$('fieldActor').onclick=()=>{if(!ready||leaving)return;stop();actor=nextFieldActor(actor);put(ACTOR_KEY,actor);updateActor()};
let weissLook=weissGear.readAppearance(sessionStorage),noelLook=noelGear.readAppearance(sessionStorage),lloydLook=lloydGear.readAppearance(sessionStorage),elnaLook=elnaGear.readAppearance(sessionStorage),shionLook=shionGear.readAppearance(sessionStorage),miraLook=miraGear.readAppearance(sessionStorage),galdLook=galdGear.readAppearance(sessionStorage),altoLook=altoGear.readAppearance(sessionStorage),ceciliaLook=ceciliaGear.readAppearance(sessionStorage),luciaLook=luciaGear.readAppearance(sessionStorage),glenLook=glenGear.readAppearance(sessionStorage),gear=fiaGear.readAppearance(sessionStorage),leonGear=leonGearApi.readAppearance(sessionStorage),gearActor='fia',previewMode='normal',previewIndex=null,previewCache=createPreviewCache(),originalFia=null,originalLeon=null,images={},ready=false,run=false,pointer=null,dx=0,dy=0,prev=0,anim=0,idleAnim=0,motionState=null,frames=0,leaving=false,keys=new Set(),lastMap='',lastSaved=0,err=null;
const keyDir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],a:[-1,0],d:[1,0],w:[0,-1],s:[0,1]};
function stop(){pointer=null;dx=dy=0;keys.clear();$('knob').style.transform='translate(0,0)';state={...state,moving:false};motionState=null;anim=idleAnim=0}
function stick(e){const b=$('stick').getBoundingClientRect(),x=(e.clientX-b.left-b.width/2)/(b.width*.37),y=(e.clientY-b.top-b.height/2)/(b.height*.37),m=Math.max(1,Math.hypot(x,y));dx=x/m;dy=y/m;$('knob').style.transform='translate('+Math.round(dx*b.width*.27)+'px,'+Math.round(dy*b.height*.27)+'px)'}
$('stick').onpointerdown=e=>{if(!ready||leaving||pointer!==null||$('gear').open||$('bag').open||$('roster').open)return;e.preventDefault();pointer=e.pointerId;$('stick').setPointerCapture(e.pointerId);stick(e)};
$('stick').onpointermove=e=>{if(e.pointerId===pointer)stick(e)};
for(const k of ['pointerup','pointercancel','lostpointercapture'])$('stick').addEventListener(k,e=>{if(e.pointerId===pointer)stop()});
window.addEventListener('keydown',e=>{if($('gear').open||$('bag').open||$('roster').open)return;if(keyDir[e.key]){e.preventDefault();keys.add(e.key)}else if(e.key==='Enter'&&!e.repeat)inspect()});
window.addEventListener('keyup',e=>keys.delete(e.key));window.addEventListener('blur',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();put(KEY,state)}prev=0});
$('run').onclick=()=>{run=!run;$('run').textContent='走る：'+(run?'ON':'OFF');$('run').setAttribute('aria-pressed',String(run))};
$('talk').onclick=inspect;
function updateRoster(){
 const id=readRoster(sessionStorage);
 $('rosterOpen').textContent='編成 '+character(id).name;
}
$('rosterOpen').onclick=()=>{
 if(!ready||leaving)return;
 stop();
 $('rosterChoice').value=readRoster(sessionStorage);
 $('rosterError').textContent='';
 $('roster').showModal();
};
$('rosterForm').onsubmit=event=>{
 event.preventDefault();
 try{
  const id=$('rosterChoice').value;
  saveRoster(sessionStorage,id);
  actor=id;put(ACTOR_KEY,actor);updateActor();updateRoster();
  $('roster').close();
 }catch(error){$('rosterError').textContent=error.message;}
};
$('rosterCancel').onclick=()=>$('roster').close();
function inspect(){if(!ready||leaving||$('bag').open||$('gear').open||$('roster').open)return;stop();const r=interact(state);state=r.state;note=r.text;if(state.map==='town'&&r.object?.id==='chest')note=claim('town-chest',50,2)?'宝箱：50Gと回復薬2個を入手。':'宝箱は空です。';if(state.map==='room_shop'&&r.object?.kind==='npc')openBag(true);put(KEY,state);updateMap()}
$('reset').onclick=()=>{if(leaving)return;stop();state=newState();del(PENDING);del(RESULT);note='初期位置に戻りました。';put(KEY,state);updateMap()};
function updateMap(){$('money').textContent=read().gold+' G';if(lastMap!==state.map){lastMap=state.map;$('mapName').textContent=MAPS[state.map].name;$('quest').textContent=state.map==='town'?'南の門から草原へ':state.map==='meadow'?'敵シンボルに接触すると戦闘へ':'南の扉から村へ戻る'}$('fieldMessage').textContent=note}
function minimap(){
 const m=MAPS[state.map],w=84,h=72,k=Math.min(w/m.w,h/m.h),ox=(w-m.w*k)/2,oy=(h-m.h*k)/2;
 mini.fillStyle='#1b2b27';mini.fillRect(0,0,w,h);
 mini.imageSmoothingEnabled=true;mini.drawImage(images[state.map],ox,oy,m.w*k,m.h*k);
 for(const b of m.buildings){
  mini.fillStyle=b.id==='hall'?'#4c9ba7':b.roof==='blue'?'#376aac':'#bd6a82';
  mini.fillRect(ox+b.x*k,oy+b.y*k,b.w*k,b.h*k)
 }
 for(const exit of m.exits){
  mini.fillStyle='#e0c389';mini.fillRect(ox+(exit.x+exit.w/2)*k-2,oy+(exit.y+exit.h/2)*k-1,4,2)
 }
 for(const o of m.objects)if(o.kind==='enemy'&&!state.cleared.includes(o.id)){
  mini.fillStyle='#ec9b7c';mini.fillRect(ox+o.x*k-1,oy+o.y*k-1,3,3)
 }
 const x=ox+state.x*k,y=oy+state.y*k;
 mini.fillStyle='#303331';mini.fillRect(x-2,y-2,5,5);
 mini.fillStyle='#fff2ac';mini.fillRect(x-1,y-1,3,3)
}
function battle(enemy){if(leaving)return;leaving=true;stop();const token=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);put(KEY,state);put(PENDING,{token,map:state.map,id:enemy.id});del(RESULT);location.href='./battle-r77.html?live=1&from=field&encounter='+encodeURIComponent(enemy.encounter)+'&token='+encodeURIComponent(token)}
let victoryPreviewStart=null,previewMotion=null,explorePreviewStart=0,lastBattlePreview='',lastFieldPreview='';
function tick(t){if(leaving)return;try{if($('bag').open||$('gear').open||$('roster').open){if($('gear').open){try{tickPreview(t)}catch(e){stopVictoryPreview();$('gearError').textContent=String(e);previewCache.clear()}}prev=t;requestAnimationFrame(tick);return}const dt=prev?Math.min(.1,(t-prev)/1000):0;prev=t;let x=dx,y=dy;if(pointer===null){x=0;y=0;for(const k of keys){x+=keyDir[k][0];y+=keyDir[k][1]}}
 state=move(state,x,y,dt,run);
 const next=transition(state);if(next!==state){state=next;note=MAPS[state.map].name+' に移動しました。';put(KEY,state);updateMap()}
 const e=encounter(state);state=e.state;if(e.enemy){battle(e.enemy);return}
 motionState=motionClock(motionState,state,actor,run,dt*1000);anim=state.moving?motionState.elapsed:0;idleAnim=state.moving?0:motionState.elapsed;
 surface.fit();render(ctx,state,camera(state),t,images,anim,run,actor,idleAnim,drawFieldActor);minimap();if(t-lastSaved>700){put(KEY,state);lastSaved=t}frames++;requestAnimationFrame(tick)
 }catch(e){err=String(e);$('fieldMessage').textContent='描画エラー：'+err;stop()}}
const load=(name,path)=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve([name,i]);i.onerror=()=>reject(Error(path));i.src=path});
try{images=Object.fromEntries(await Promise.all([load('leon','assets/field-atlas.png'),load('leonRunSource','assets/r52/leon-run.png'),
 load('fia','assets/r42/fia-field.png'),
 load('fiaMotion','assets/r43/fia-motion.png'),
 load(glenField,'assets/'+glenField+'.png'),
 load(luciaField,'assets/'+luciaField+'.png'),
 load(ceciliaField,'assets/'+ceciliaField+'.png'),
 load(altoField,'assets/'+altoField+'.png'),
 load(galdField,'assets/'+galdField+'.png'),
 load(miraField,'assets/'+miraField+'.png'),
 load(shionField,'assets/'+shionField+'.png'),
 load(elnaField,'assets/'+elnaField+'.png'),
 load(lloydField,'assets/'+lloydField+'.png'),
 load(noelField,'assets/'+noelField+'.png'),
 load(weissField,'assets/'+weissField+'.png'),
 ...appearanceSources.map(n=>load(n,'assets/'+n+'.png')),
 fetch('assets/r26/motion.json').then(r=>{if(!r.ok)throw Error('戦闘素材設定');return r.json()}).then(m=>['battleMeta',m]),
 load('props',artRoot+'field-props.png'),
 load('townProps',townArt+'town-props.png'),
 ...Object.keys(MAPS).map(name=>load(name,(name==='town'?townArt:artRoot)+(name.startsWith('room_')?'room':name)+'-ground.png')),
 fetch(artRoot+'field-art.json').then(r=>{if(!r.ok)throw Error('地形素材の設定');return r.json()}).then(art=>['art',art])
 ]));if([images.fia,images.fiaMotion].some(i=>i.naturalWidth!==384||i.naturalHeight!==384))throw Error('フィアの素材寸法');originalFia={field:images.fia,motion:images.fiaMotion};images.battleMeta=configureBattleMeta(images.battleMeta);originalLeon={field:images.leon,battle:images['r26/leon-battle'],run:images.leonRunSource};if(originalLeon.run.naturalWidth!==384||originalLeon.run.naturalHeight!==384)throw Error('レオン走行素材寸法');applyAppearance(gear);applyLeonAppearance(leonGear);images.glen=buildGlenField(images,glenLook);images.lucia=buildLuciaField(images,luciaLook);images.cecilia=buildCeciliaField(images,ceciliaLook);images.alto=buildAltoField(images,altoLook);images.gald=buildGaldField(images,galdLook);images.mira=buildMiraField(images,miraLook);images.shion=buildShionField(images,shionLook);images.elna=buildElnaField(images,elnaLook);images.lloyd=buildLloydField(images,lloydLook);images.noel=buildNoelField(images,noelLook);images.weiss=buildWeissField(images,weissLook);ready=true;$('gearOpen').disabled=false;$('talk').disabled=false;$('fieldActor').disabled=false;$('rosterOpen').disabled=false;updateRoster();updateActor();updateMap();window.__field={get state(){return {...state}},get ready(){return ready},get frames(){return frames},get err(){return err},get camera(){return camera(state)},get actor(){return actor},get appearance(){return {...gear}},get leonAppearance(){return {...leonGear}},get glenAppearance(){return {...glenLook}},get luciaAppearance(){return {...luciaLook}},get ceciliaAppearance(){return {...ceciliaLook}},get altoAppearance(){return {...altoLook}},get galdAppearance(){return {...galdLook}},get miraAppearance(){return {...miraLook}},get shionAppearance(){return {...shionLook}},get elnaAppearance(){return {...elnaLook}},get lloydAppearance(){return {...lloydLook}},get noelAppearance(){return {...noelLook}},get weissAppearance(){return {...weissLook}},get frame(){return fieldFrame(state,anim,run,actor,idleAnim)}};requestAnimationFrame(tick)}catch(e){err=String(e);$('fieldMessage').textContent='読み込みエラー：'+err}

function openBag(shop=false){stop();$('bagTitle').textContent=shop?'道具屋':'所持品';$('buy').hidden=$('sell').hidden=!shop;refreshBag();$('bag').showModal()}
function refreshBag(){const s=read();$('bagGold').textContent=s.gold+' G';$('bagItems').textContent='回復薬 × '+s.potion;$('buy').disabled=s.gold<20;$('sell').disabled=s.potion<1;$('money').textContent=s.gold+' G'}
$('bagOpen').onclick=()=>openBag();$('bagClose').onclick=()=>$('bag').close();$('buy').onclick=()=>{trade(1);refreshBag()};$('sell').onclick=()=>{trade(-1);refreshBag()};$('bag').addEventListener('close',stop);

function applyAppearance(next){
 const g=fiaGear.appearance(next);
 const field=equipFiaSource(originalFia.field,'field',g,images),motion=equipFiaSource(originalFia.motion,'motion',g,images);
 images.fia=field;images.fiaMotion=motion;gear=g;
}
function applyLeonAppearance(value){
 const g=leonGearApi.appearance(value),field=equipLeonField(originalLeon.field,'field',g,images);
 const runImage=equipLeonField(originalLeon.run,'run',g,images),idleImage=fieldMotion(field,'idle');
 images.leon=field;images.leonRun=runImage;images.leonIdle=idleImage;leonGear=g;
}
const leonControls={main:'leonMain',offhand:'leonOffhand',head:'leonHead',body:'leonBody',feet:'leonFeet',accessory:'leonAccessory'};
function draftLeon(){return leonGearApi.appearance(Object.fromEntries(slotIds.map(k=>[k,$(leonControls[k]).value])))}
const gearControls={main:'gearMain',offhand:'gearOffhand',head:'gearHead',body:'gearBody',feet:'gearFeet',accessory:'gearAccessory'};
for(const [controls,options] of [[leonControls,leonOptions],[gearControls,fiaOptions]]){
 for(const [slot,{id,label}] of Object.entries(options))$(controls[slot]).add(new Option(label,id));
}
const slotLabels={main:'主装備',offhand:'副装備',head:'頭',body:'胴',feet:'足',accessory:'装飾品'};
function makeGearControls(actor,group,options){
 const controls={};
 for(const [slot,choices] of Object.entries(options)){
  const label=document.createElement('label'),select=document.createElement('select');
  select.id=controls[slot]=actor+'-'+slot;label.htmlFor=select.id;label.textContent=slotLabels[slot];
  for(const [id,name] of choices)select.add(new Option(name,id));
  $(group).append(label,select);
 }
 return controls;
}
const glenControls=makeGearControls('glen','gearGlenSlots',glenOptions);
const weissControls=makeGearControls('weiss','gearWeissSlots',weissOptions);
const noelControls=makeGearControls('noel','gearNoelSlots',noelOptions);
const lloydControls=makeGearControls('lloyd','gearLloydSlots',lloydOptions);
const elnaControls=makeGearControls('elna','gearElnaSlots',elnaOptions);
const shionControls=makeGearControls('shion','gearShionSlots',shionOptions);
const miraControls=makeGearControls('mira','gearMiraSlots',miraOptions);
const galdControls=makeGearControls('gald','gearGaldSlots',galdOptions);
const altoControls=makeGearControls('alto','gearAltoSlots',altoOptions);
const ceciliaControls=makeGearControls('cecilia','gearCeciliaSlots',ceciliaOptions);
const luciaControls=makeGearControls('lucia','gearLuciaSlots',luciaOptions);
function draftLook(api,controls){
 return api.appearance(Object.fromEntries(slotIds.map(slot=>[slot,$(controls[slot]).value])));
}
function draftGlen(){return draftLook(glenGear,glenControls);}
function draftWeiss(){return draftLook(weissGear,weissControls);}
function draftNoel(){return draftLook(noelGear,noelControls);}
function draftLloyd(){return draftLook(lloydGear,lloydControls);}
function draftElna(){return draftLook(elnaGear,elnaControls);}
function draftShion(){return draftLook(shionGear,shionControls);}
function draftMira(){return draftLook(miraGear,miraControls);}
function draftGald(){return draftLook(galdGear,galdControls);}
function draftAlto(){return draftLook(altoGear,altoControls);}
function draftCecilia(){return draftLook(ceciliaGear,ceciliaControls);}
function draftLucia(){return draftLook(luciaGear,luciaControls);}
function draftAppearance(){return fiaGear.appearance({...gear,...Object.fromEntries(slotIds.map(k=>[k,$(gearControls[k]).value]))})}
function stopVictoryPreview(){
 victoryPreviewStart=null;previewMotion=null;
 $('gearPlay').textContent='勝利再生';$('gearPlay').setAttribute('aria-pressed','false');
 $('gearMotionPlay').textContent='姿勢再生';$('gearMotionPlay').setAttribute('aria-pressed','false');
}
function previewBundle(){
 const id=gearActor,g=id==='weiss'?draftWeiss():id==='noel'?draftNoel():id==='lloyd'?draftLloyd():id==='elna'?draftElna():id==='shion'?draftShion():id==='mira'?draftMira():id==='gald'?draftGald():id==='alto'?draftAlto():id==='cecilia'?draftCecilia():id==='lucia'?draftLucia():id==='glen'?draftGlen():id==='fia'?draftAppearance():draftLeon(),key=id+':'+JSON.stringify(g);
 return previewCache.get(key,()=>{
  const battle=buildBattleAppearance(id,images,g);
  if(id==='glen')return {battle,walk:buildGlenField(images,g)};
  if(id==='weiss')return {battle,walk:buildWeissField(images,g)};
  if(id==='noel')return {battle,walk:buildNoelField(images,g)};
  if(id==='lloyd')return {battle,walk:buildLloydField(images,g)};
  if(id==='elna')return {battle,walk:buildElnaField(images,g)};
  if(id==='shion')return {battle,walk:buildShionField(images,g)};
  if(id==='mira')return {battle,walk:buildMiraField(images,g)};
  if(id==='gald')return {battle,walk:buildGaldField(images,g)};
  if(id==='alto')return {battle,walk:buildAltoField(images,g)};
  if(id==='cecilia')return {battle,walk:buildCeciliaField(images,g)};
  if(id==='lucia')return {battle,walk:buildLuciaField(images,g)};
  if(id==='fia')return {battle,walk:equipFiaSource(originalFia.field,'field',g,images),motion:equipFiaSource(originalFia.motion,'motion',g,images)};
  const walk=equipLeonField(originalLeon.field,'field',g,images);
  return {battle,walk,run:equipLeonField(originalLeon.run,'run',g,images),idle:fieldMotion(walk,'idle')};
 });
}
function paintBattlePreview(bundle,p){
 const c=$('gearBattle'),key=p.frame.x+':'+p.frame.y;
 if(lastBattlePreview!==key){drawPreview(c.getContext('2d'),bundle.battle,p.frame,c.width,c.height);lastBattlePreview=key}
 const label=(p.index+1)+' / '+p.count;if($('gearPoseCount').textContent!==label)$('gearPoseCount').textContent=label;
}
function tickPreview(t){
 const bundle=previewCache.current();if(!bundle)return;
 const mode=$('gearExploreMode').value,dir=Number($('gearExploreDir').value),f=explorationFrame(gearActor,mode,dir,t-explorePreviewStart),key=f.asset+':'+f.x+':'+f.y;
 if(lastFieldPreview!==key){const c=$('gearPreview');drawPreview(c.getContext('2d'),bundle[f.asset],f,c.width,c.height);lastFieldPreview=key}
 if(victoryPreviewStart!==null){
  const actor=images.battleMeta.actors[gearActor],elapsed=t-victoryPreviewStart;
  const p=previewMotion==='victory'?loopFrame(actor,elapsed):timedClipFrame(actor.clips[previewMotion==='normal'?'idle':previewMotion],elapsed);
  previewIndex=p.index;paintBattlePreview(bundle,p);
 }
}
function previewAppearance(){
 stopVictoryPreview();
 const bundle=previewBundle(),actor=images.battleMeta.actors[gearActor],p=poseSelection(actor,previewMode,previewIndex);previewMode=p.mode;previewIndex=p.index;
 lastBattlePreview=lastFieldPreview='';explorePreviewStart=performance.now();paintBattlePreview(bundle,p);tickPreview(explorePreviewStart);
 $('gearPose').value=p.mode;$('gearPrev').disabled=$('gearNext').disabled=p.count<=1;
 $('gearBattleMode').textContent=p.mode==='victory'?'勝利時':p.mode==='normal'?'戦闘通常時':'通常時へ戻る';$('gearBattleMode').setAttribute('aria-pressed',String(p.mode==='victory'));
}
function startPreview(mode,button){
 if(victoryPreviewStart!==null&&previewMotion===mode){previewAppearance();return}
 previewMode=mode;previewIndex=null;previewAppearance();previewMotion=mode;victoryPreviewStart=performance.now();$(button).textContent='停止';$(button).setAttribute('aria-pressed','true');
}
$('gearPlay').onclick=()=>startPreview('victory','gearPlay');
$('gearMotionPlay').onclick=()=>startPreview(previewMode,'gearMotionPlay');
$('gearBattleMode').onclick=()=>{previewMode=previewMode==='normal'?'victory':'normal';previewIndex=null;previewAppearance()};
$('gearPose').onchange=()=>{previewMode=$('gearPose').value;previewIndex=null;previewAppearance()};
$('gearPrev').onclick=()=>{previewIndex=(previewIndex??0)-1;previewAppearance()};$('gearNext').onclick=()=>{previewIndex=(previewIndex??0)+1;previewAppearance()};
for(const id of ['gearExploreDir','gearExploreMode'])$(id).onchange=()=>{lastFieldPreview='';explorePreviewStart=performance.now();tickPreview(explorePreviewStart)};
function showGearActor(id){
 const c=character(id);gearActor=id;$('gearCharacter').value=id;$('gearTitle').textContent=c.name+'・装備外観';$('gearPortrait').src=c.portrait;
 $('gearFiaSlots').hidden=id!=='fia';$('gearLeonSlots').hidden=id!=='leon';$('gearGlenSlots').hidden=id!=='glen';$('gearLuciaSlots').hidden=id!=='lucia';$('gearCeciliaSlots').hidden=id!=='cecilia';$('gearAltoSlots').hidden=id!=='alto';$('gearGaldSlots').hidden=id!=='gald';$('gearMiraSlots').hidden=id!=='mira';$('gearShionSlots').hidden=id!=='shion';$('gearElnaSlots').hidden=id!=='elna';$('gearLloydSlots').hidden=id!=='lloyd';$('gearNoelSlots').hidden=id!=='noel';$('gearWeissSlots').hidden=id!=='weiss';
 const select=$('gearPose');select.replaceChildren();for(const mode of availableModes(images.battleMeta.actors[id])){const o=document.createElement('option');o.value=mode;o.textContent=poseLabels[mode];select.append(o)}previewIndex=null;
 $('gearNote').textContent=id==='weiss'?'短剣、腕当て、額帯、短外套、旅靴、留め具の外観を選べます。':id==='noel'?'リュート、楽譜帳、飾り紐、短外套、旅靴、留め具の外観を選べます。':id==='lloyd'?'槍、小盾、頭巾、陣装、脚絆、契約章の外観を選べます。':id==='elna'?'杖、精霊飾り、髪留め、重ね衣、靴、葉飾りの外観を選べます。':id==='shion'?'直剣、鞘、額環、旅装、靴、留め具の外観を選べます。':id==='mira'?'薬瓶、腰ポーチ、ゴーグル、作業上着、靴、留め具の外観を選べます。':id==='gald'?'拳当て、腕当て、鉢巻、作業着、脚絆、徽章の外観を選べます。':id==='alto'?'弓、矢筒、鉢巻、マント、長靴、葉飾りの外観を選べます。':id==='cecilia'?'祈祷杖の先端、祈印、額飾り、修道衣の縁、巡礼靴、首飾りを変更できます。':id==='lucia'?'外観確認用。戦闘時は閉じた魔導書を開いて詠唱します。':id==='glen'?'外観確認用。探索では長剣を納め、盾を背負います。':id==='fia'?'外観確認専用。能力・所持品は変化しません。月牙短剣は左右別に選択できます。露出刃を交換し、交差・倒れ姿勢は材質を変更します。探索は納刀表示。肩・脛装甲に加え、レンジャーコート・ロングブーツと、独立背面レイヤーの翠王の外套を選択できます。':'外観確認専用。6部位を選択できます。蒼玉の刃に加え、蒼王剣は刀身と露出した鍔を交換します（探索では納刀扱い）。王騎士の重装鎧と鋼のサバトンは通常・勝利・探索に反映。サークレットと胸飾りは正面・側面に表示。';
 previewAppearance();
}
$('gearOpen').onclick=()=>{if(!ready||leaving||$('bag').open)return;stop();previewMode='normal';previewIndex=null;previewCache.clear();$('gearExploreMode').value='idle';$('gearExploreDir').value='0';for(const k of slotIds)$(gearControls[k]).value=gear[k];for(const k of slotIds)$(leonControls[k]).value=leonGear[k];for(const k of slotIds)$(glenControls[k]).value=glenLook[k];for(const k of slotIds)$(luciaControls[k]).value=luciaLook[k];for(const k of slotIds)$(ceciliaControls[k]).value=ceciliaLook[k];for(const k of slotIds)$(altoControls[k]).value=altoLook[k];for(const k of slotIds)$(galdControls[k]).value=galdLook[k];for(const k of slotIds)$(miraControls[k]).value=miraLook[k];for(const k of slotIds)$(shionControls[k]).value=shionLook[k];for(const k of slotIds)$(elnaControls[k]).value=elnaLook[k];for(const k of slotIds)$(lloydControls[k]).value=lloydLook[k];for(const k of slotIds)$(noelControls[k]).value=noelLook[k];for(const k of slotIds)$(weissControls[k]).value=weissLook[k];showGearActor(actor);$('gear').showModal()};
$('gearCharacter').onchange=()=>showGearActor($('gearCharacter').value);
for(const id of [...Object.values(gearControls),...Object.values(leonControls),...Object.values(glenControls),...Object.values(luciaControls),...Object.values(ceciliaControls),...Object.values(altoControls),...Object.values(galdControls),...Object.values(miraControls),...Object.values(shionControls),...Object.values(elnaControls),...Object.values(lloydControls),...Object.values(noelControls),...Object.values(weissControls)])$(id).onchange=()=>{try{previewAppearance();$('gearError').textContent=''}catch(e){stopVictoryPreview();previewCache.clear();$('gearError').textContent=String(e)}};
$('gearApply').onclick=()=>{try{
 const bundle=previewBundle();
 if(gearActor==='fia'){const next=draftAppearance();fiaGear.saveAppearance(sessionStorage,next);images.fia=bundle.walk;images.fiaMotion=bundle.motion;gear=next}
 else if(gearActor==='weiss'){const next=draftWeiss();weissGear.saveAppearance(sessionStorage,next);images.weiss=bundle.walk;weissLook=next}
 else if(gearActor==='noel'){const next=draftNoel();noelGear.saveAppearance(sessionStorage,next);images.noel=bundle.walk;noelLook=next}
 else if(gearActor==='lloyd'){const next=draftLloyd();lloydGear.saveAppearance(sessionStorage,next);images.lloyd=bundle.walk;lloydLook=next}
 else if(gearActor==='elna'){const next=draftElna();elnaGear.saveAppearance(sessionStorage,next);images.elna=bundle.walk;elnaLook=next}
 else if(gearActor==='shion'){const next=draftShion();shionGear.saveAppearance(sessionStorage,next);images.shion=bundle.walk;shionLook=next}
 else if(gearActor==='mira'){const next=draftMira();miraGear.saveAppearance(sessionStorage,next);images.mira=bundle.walk;miraLook=next}
 else if(gearActor==='gald'){const next=draftGald();galdGear.saveAppearance(sessionStorage,next);images.gald=bundle.walk;galdLook=next}
 else if(gearActor==='alto'){const next=draftAlto();altoGear.saveAppearance(sessionStorage,next);images.alto=bundle.walk;altoLook=next}
 else if(gearActor==='cecilia'){const next=draftCecilia();ceciliaGear.saveAppearance(sessionStorage,next);images.cecilia=bundle.walk;ceciliaLook=next}
 else if(gearActor==='lucia'){const next=draftLucia();luciaGear.saveAppearance(sessionStorage,next);images.lucia=bundle.walk;luciaLook=next}
 else if(gearActor==='glen'){const next=draftGlen();glenGear.saveAppearance(sessionStorage,next);images.glen=bundle.walk;glenLook=next}
 else{const next=draftLeon();leonGearApi.saveAppearance(sessionStorage,next);images.leon=bundle.walk;images.leonRun=bundle.run;images.leonIdle=bundle.idle;leonGear=next}
 $('gear').close();updateMap()
}catch(e){$('gearError').textContent=String(e)}};
$('gearCancel').onclick=()=>$('gear').close();
$('gear').addEventListener('close',()=>{stop();$('gearError').textContent='';stopVictoryPreview();previewCache.clear();lastFieldPreview=lastBattlePreview='';prev=0});
