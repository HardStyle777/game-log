import {read,settle} from './adventure-r34.js';
import {NAMES as priorNames,PartySession} from './party-session-r57.js?v=74';
import {activeMotion,enemyOpacity,impactLabel,impactAnchor,plannedLabel,battleMessage,partyFormation,actorPosition,targetSpec,enemyLayout,targetBox,targetCursor,tapTarget,STAGE,visibleBounds} from './battle-visuals-r38.js?v=74';
import {leonPose,fiaPose,motionScale} from './party-motion-r58.js?v=58';
import {appearanceSources,configureBattleMeta,savedBattleAppearance,buildBattleAppearance} from './battle-appearance-r77.js';
import {currentTargetChoice,tapCurrentTarget,planningInputOpen} from './direct-target-r39.js?v=39';
import {glenPose,glenPortrait} from './glen-motion-r67.js';
import {luciaPose,luciaPortrait} from './lucia-motion-r68.js';
import {ceciliaPose,ceciliaPortrait} from './cecilia-motion-r69.js';
import {altoPose,altoPortrait} from './alto-motion-r70.js';
import {galdPose,galdPortrait} from './gald-motion-r71.js';
import {miraPose,miraPortrait} from './mira-motion-r72.js';
import {throwRelease} from './mira-anchors-r72.js';
import {shionPose,shionPortrait} from './shion-motion-r73.js';
import {weissPose,weissPortrait,weissTrail} from './weiss-motion-r77.js';
import {noelPose,noelPortrait} from './noel-motion-r76.js';
import {lloydPose,lloydPortrait} from './lloyd-motion-r75.js';
import {elnaPose,elnaPortrait} from './elna-motion-r74.js';
import {frontParty,readRoster,makeRosterConfig,rosterChoices,healName,healSkill,bowShot,aimedShot,aimedName,combo,comboName,quickVial,trialVial,trialName,spellblade,spellbladeName,ward,wardName,spear,pierce,pierceName,anthem,anthemName,dashCut,dashName,skillMotions} from './party-roster-r77.js';
import {arrowPosition} from './alto-projectile-r70.js';
import {bowRelease} from './alto-anchors-r70.js';
import {createPixelSurface} from './battle-surface.js?v=27';
const $=id=>document.getElementById(id), c=$('field'),ctx=c.getContext('2d'), W=STAGE.w,H=STAGE.h;
const surface=createPixelSurface(c,ctx,STAGE);
const portrait={fia:'assets/r37/fia-portrait.png',glen:glenPortrait,lucia:luciaPortrait,cecilia:ceciliaPortrait,alto:altoPortrait,gald:galdPortrait,mira:miraPortrait,shion:shionPortrait,elna:elnaPortrait,lloyd:lloydPortrait,noel:noelPortrait,weiss:weissPortrait};
const artIds={leon:'leon',fia:'fia',glen:'glen',lucia:'eris',cecilia:'cecilia',alto:'alto',gald:'gald',mira:'mira',shion:'shion',elna:'elna',lloyd:'lloyd',noel:'noel',weiss:'weiss'};
// Same world-space coordinates for both encounters; no shrinking allies for boss.
const NAMES={...priorNames,cecilia:'セシリア',alto:'アルト',gald:'ガルド',mira:'ミラ',shion:'シオン',elna:'エルナ',lloyd:'ロイド',noel:'ノエル',weiss:'ヴァイス'};
const params=new URLSearchParams(location.search);
const requestedMember=params.get('member');
const choice=rosterChoices.includes(requestedMember)?requestedMember:readRoster(sessionStorage);
const party=frontParty(choice);
export const formation=Object.fromEntries(party.map(id=>[id,partyFormation[id]??partyFormation.lucia]));
export const enemyBounds={wolf:{x:12,y:172,w:156,h:98},boss:{x:10,y:79,w:252,h:258}};
const loadImage=n=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error(n));i.src='assets/'+n+'.png'});
let activeCommand='basic', lastUi='', pendingChoice=null, speed=1, fieldChoice=null, targetLayoutKey='', editingActor=null;

const multiTest=params.get('test')==='multi',fromField=params.get('from')==='field',initialEnemy=params.get('encounter')==='boss'?'boss':'wolf';
let miraEquipped=false;
let assets={},partyMeta,session=null,live=false,encounter=initialEnemy,selected='leon',clock=0,previous=0,preview=null,hoverTarget=false,err=null,frames=0;
const imgNames=[...new Set(['meadow','wolf','boss',...appearanceSources,'r26/leon-battle'])];
const demoStats=[[482,96],[398,152],[540,84],[376,198]];
const sample=()=>({vitals:{...Object.fromEntries(party.map((id,i)=>[id,{hp:demoStats[i][0],hpMax:demoStats[i][0],mp:demoStats[i][1],mpMax:demoStats[i][1],spCenti:10000}])),wolf:{hp:700,hpMax:700},boss:{hp:3200,hpMax:3200}},round:1,clock,motion:preview?{[preview.id]:preview}: {},impacts:[],selected:{},active:[...party],busy:!!preview,enemy:encounter,complete:false,inventory:{potion:4},outcome:null});
const getView=()=>session?session.view():sample();
const commandFor=s=>({basic:'basic',[spear]:'basic',[pierce]:'tech',[bowShot]:'basic',[aimedShot]:'tech',[combo]:'tech',[quickVial]:'basic',[trialVial]:'tech',[spellblade]:'tech',[ward]:'skill',[anthem]:'skill',[dashCut]:'tech',guard:'guard',potion:'potion',spell:'skill',[healSkill]:'skill',blade:'tech',double:'tech',heavy:'tech'})[s];
for(const id of party){const b=document.createElement('button');b.className='gold member';b.id='member-'+id;b.setAttribute('aria-pressed','false');b.innerHTML='<img class="portrait" alt="" src="'+(portrait[id]??'assets/'+artIds[id]+'-portrait.png')+'"><span class="stat"><span class="name"><span>'+NAMES[id]+'</span><span class="lv">Lv.<span class="level">34</span></span></span>'+['hp','mp','sp'].map(k=>'<span class="rowstat"><strong>'+k.toUpperCase()+'</strong><span class="meter"><span class="val" data-val="'+k+'"></span><span class="bar '+k+'"><i data-bar="'+k+'"></i></span></span></span>').join('')+'</span>';b.onclick=()=>{if(fieldChoice&&fieldChoice.spec.ids.includes(id)){chooseFieldTarget(id);return}if(!getView().busy&&(!live||session.active.includes(id))){closeChoice();selected=id;editingActor=live&&session.complete?id:null;activeCommand=commandFor(session?.selected[id]?.skill)??'basic';update(getView(),true)}};$('party').append(b)}
function shadow(x,y,w,h=4){ctx.fillStyle='#1c351d88';ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,2*Math.PI);ctx.fill()}
const poses={leon:leonPose,fia:fiaPose,glen:glenPose,lucia:luciaPose,cecilia:ceciliaPose,alto:altoPose,gald:galdPose,mira:miraPose,shion:shionPose,elna:elnaPose,lloyd:lloydPose,noel:noelPose,weiss:weissPose};
function partyPose(v,id){
 return poses[id](v,partyMeta.actors[artIds[id]]);
}
function drawParty(v,id,x,y,scale){
 const pose=partyPose(v,id),f=pose.frame,im=assets['r26/'+pose.file],anchor=partyMeta.anchor;
 const left=Math.round((x-anchor[0]*motionScale)*scale)/scale;
 const top=Math.round((y-anchor[1]*motionScale)*scale)/scale;
 ctx.drawImage(im,f.x,f.y,f.w,f.h,left,top,f.w*motionScale,f.h*motionScale);
}
function roleEffect(v,id,p,m){
 if(!m||m.projectile||!['attack','cast'].includes(m.clip))return;
 const t=m.progress*m.duration,firstDelta=t-(m.contact??m.duration*.5);
 const gap=m.hitInterval??95;
 const second=m.strikeCount===2&&firstDelta>=gap;
 const delta=second?firstDelta-gap:firstDelta;
 if(id==='shion'&&m.magic&&m.clip==='attack'&&t>=m.contact*.57&&t<m.contact){
  const q=(t-m.contact*.57)/(m.contact*.43);
  ctx.save();ctx.globalAlpha=.4+q*.5;
  ctx.strokeStyle='#c6a1ff';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(p.x-11,p.y-42);ctx.lineTo(p.x-43,p.y-55);ctx.stroke();
  ctx.fillStyle='#e7d5ff';ctx.fillRect(p.x-44,p.y-57,3,3);ctx.restore();
 }
 if(delta< -35||delta>175)return;
 const alpha=Math.max(0,1-Math.max(0,delta)/175);ctx.save();ctx.globalAlpha=alpha;
 if(m.clip==='attack'&&id==='leon'){
  ctx.strokeStyle='#f0f7ed';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(p.x-29,p.y-57);
  ctx.quadraticCurveTo(p.x-61,p.y-43,p.x-49,p.y-25);ctx.stroke();
  ctx.strokeStyle='#81a9c3';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(p.x-33,p.y-59);
  ctx.quadraticCurveTo(p.x-62,p.y-44,p.x-53,p.y-25);ctx.stroke();
 }else if(m.clip==='attack'&&id==='fia'){
  const second=m.strikeCount===2&&firstDelta>=95;ctx.strokeStyle='#e5f6ed';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x-20,p.y-(second?26:63));ctx.quadraticCurveTo(p.x-64,p.y-45,p.x-42,p.y-(second?72:22));ctx.stroke();ctx.strokeStyle='#7dc6ad';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(p.x-23,p.y-(second?24:65));ctx.quadraticCurveTo(p.x-68,p.y-45,p.x-46,p.y-(second?74:20));ctx.stroke();
 }else if(m.clip==='attack'&&id==='shion'){
  ctx.lineWidth=m.magic?4:2;
  ctx.strokeStyle=m.magic?'#b486f0':'#e8e8ee';
  ctx.beginPath();ctx.moveTo(p.x+5,p.y-51);ctx.quadraticCurveTo(p.x-52,p.y-59,p.x-58,p.y-28);ctx.stroke();
  if(m.magic){
   ctx.lineWidth=1;ctx.strokeStyle='#f5deff';
   ctx.beginPath();ctx.moveTo(p.x+8,p.y-54);ctx.quadraticCurveTo(p.x-54,p.y-62,p.x-62,p.y-26);ctx.stroke();
  }
 }else if(m.clip==='attack'&&id==='gald'){
  const x=p.x-(second?36:32),y=p.y-(second?35:43),spread=6+Math.max(0,delta)/17;
  ctx.fillStyle=second?'#ffcd70':'#e7f0e6';
  ctx.fillRect(x-8,y-2,10,3);
  ctx.fillRect(x-spread,y-7,5,2);
  ctx.fillRect(x-spread,y+5,6,2);
 }else if(m.clip==='attack'&&id==='glen'){
  ctx.strokeStyle='#eff7ff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(p.x-48,p.y-17);ctx.quadraticCurveTo(p.x-65,p.y-37,p.x-33,p.y-49);ctx.stroke();
  ctx.strokeStyle='#81bde8';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(p.x-52,p.y-14);ctx.quadraticCurveTo(p.x-70,p.y-39,p.x-32,p.y-53);ctx.stroke();
 }else{
  const colors=id==='elna'?['#dcfff0','#6dd7bf']:id==='cecilia'?['#ecffe5','#a7e9dc']:id==='lucia'?['#e8d6ff','#a896ff']:['#fff3b2','#e5c66f'];const q=Math.max(0,Math.min(1,(delta+35)/210)),x=p.x-32,y=p.y-42;
  ctx.fillStyle=colors[0];for(let i=0;i<5;i++){const a=i*Math.PI*2/5+q*1.8,r=5+q*14,xx=Math.round(x+Math.cos(a)*r),yy=Math.round(y+Math.sin(a)*r);ctx.fillRect(xx-1,yy-3,2,6);ctx.fillRect(xx-3,yy-1,6,2)}
  ctx.fillStyle=colors[1];ctx.fillRect(x-2,y-2,4,4);
 }
 ctx.restore();
}

function shotAt(v,positions,boxes,id='alto'){
 const m=activeMotion(v,id),p=positions[id];
 if(!p||!m?.projectile)return null;
 const box=boxes[m.targets?.[0]];
 if(!box)return null;
 const [dx,dy]=id==='mira'?throwRelease:bowRelease;
 return arrowPosition(id==='mira'?{...m,arcHeight:m.projectile==='trial-vial'?46:34}:m,v.clock-m.start,{x:p.x+dx*motionScale,y:p.y+dy*motionScale},
   {x:box.x+box.w*.64,y:box.y+box.h*.47});
}
function drawVial(shot,enhanced,equipped){
 if(!shot)return;
 const {x,y,progress}=shot;
 ctx.save();
 ctx.translate(x,y);ctx.rotate(-progress*Math.PI*2.4);
 ctx.fillStyle='#182d37';ctx.fillRect(-4,-5,8,10);ctx.fillRect(-2,-8,4,3);
 ctx.fillStyle=equipped?'#e6ad67':'#e6d9ad';ctx.fillRect(-2,-8,4,2);
 ctx.fillStyle=enhanced?'#e38f67':'#81d2cf';ctx.fillRect(-3,-3,6,7);
 ctx.fillStyle='#fff4ce';ctx.fillRect(-2,-3,2,4);
 ctx.restore();
}

function drawVialImpact(v,hit,box) {
 if(hit.source!=='mira'||hit.type!=='hit'||!hit.landed||!box)return;
 const age=v.clock-hit.time;
 if(age>290)return;
 ctx.save();ctx.globalAlpha=1-age/290;
 const x=box.x+box.w*.64,y=box.y+box.h*.47;
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,r=5+age/11;
  ctx.fillStyle=i%2?'#a5ebe0':'#ffe7ac';
  ctx.fillRect(x+Math.cos(a)*r,y+Math.sin(a)*r,3,3);
 }
 ctx.restore();
}

function drawArrow(arrow,aimed){
 if(!arrow)return;
 const {x,y,angle}=arrow;
 ctx.save();
 ctx.translate(x,y);ctx.rotate(angle);
 if(aimed){
  ctx.strokeStyle='#b0e691b0';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(-23,0);ctx.lineTo(-4,0);ctx.stroke();
 }
 ctx.strokeStyle='#e6ce9a';ctx.lineWidth=1.5;
 ctx.beginPath();ctx.moveTo(-11,0);ctx.lineTo(-3,0);ctx.stroke();
 ctx.fillStyle=aimed?'#efffc9':'#edf1dc';
 ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-5,-2.4);ctx.lineTo(-4,0);ctx.lineTo(-5,2.4);ctx.closePath();ctx.fill();
 ctx.strokeStyle='#e4ead5';ctx.lineWidth=1;
 ctx.beginPath();ctx.moveTo(-9,0);ctx.lineTo(-12,-2);ctx.moveTo(-9,0);ctx.lineTo(-12,2);ctx.stroke();
 ctx.restore();
}

function drawWard(x,y,h,shield,hpMax){
 if(!shield)return;
 const integrity=Math.min(1,shield/(hpMax*.24));
 ctx.save();
 ctx.globalAlpha=.28+integrity*.55;
 ctx.strokeStyle='#b8ffdd';ctx.lineWidth=1.6;
 ctx.beginPath();ctx.ellipse(x,y-h*.40,24,h*.44,0,0,Math.PI*2);ctx.stroke();
 ctx.strokeStyle='#62cecc';ctx.lineWidth=1;
 ctx.beginPath();ctx.ellipse(x,y-h*.40,21,h*.41,0,0,Math.PI*2);ctx.stroke();
 ctx.fillStyle='#defee9';
 ctx.fillRect(x-25,y-h*.4-2,4,4);ctx.fillRect(x+22,y-h*.4-2,4,4);
 ctx.restore();
}

function drawPrayer(v,hit,positions) {
 const p=positions[hit.target],age=v.clock-hit.time;
 if(hit.type!=='heal'||hit.source!=='cecilia'||!p||age>460)return;
 const progress=age/460;
 ctx.save();
 ctx.globalAlpha=(1-progress)*.82;
 ctx.strokeStyle='#c1ffe7';ctx.lineWidth=2;
 ctx.beginPath();
 ctx.ellipse(p.x,p.y-1,12+progress*13,4+progress*3,0,0,Math.PI*2);
 ctx.stroke();
 ctx.fillStyle='#ebfff0';
 for(let i=0;i<5;i++){
  const x=p.x-16+i*8,y=p.y-8-(22+i%3*11)*progress;
  ctx.fillRect(x-1,y-4,2,8);ctx.fillRect(x-3,y-1,6,2);
 }
 ctx.restore();
}

function drawAnthem(v,hit,positions) {
 const p=positions[hit.target],age=v.clock-hit.time;
 if(hit.type!=='status_applied'||hit.status!=='might'||hit.source!=='noel'||!p||age>460)return;
 const progress=age/460;
 ctx.save();
 ctx.globalAlpha=1-progress;
 ctx.strokeStyle='#fff0bc';
 ctx.beginPath();
 ctx.ellipse(p.x,p.y-2,10+progress*13,3+progress*4,0,0,Math.PI*2);
 ctx.stroke();
 ctx.fillStyle='#ffcee5';
 for(const [index,offset] of [-15,12,4].entries()){
  const x=p.x+offset,y=p.y-10-progress*(21+index*11);
  ctx.fillRect(x,y,4,3);ctx.fillRect(x+3,y-7,1,8);ctx.fillRect(x+3,y-7,4,2);
 }
 ctx.restore();
}

function delta(v,id){const m=activeMotion(v,id);return m?.clip==='attack'?Math.sin(m.progress*Math.PI):0}
function draw(v){
 const scale=surface.fit();
 const bg=assets.meadow,cut=Math.round(bg.height*94/224),crop=Math.round(bg.height*13/224),top=STAGE.ground;ctx.drawImage(bg,0,crop,bg.width,cut-crop,0,0,W,top);ctx.drawImage(bg,0,cut,bg.width,bg.height-cut,0,top,W,H-top);
 const boxes=enemyLayout(v,enemyBounds);
 for(const [id,box] of Object.entries(boxes)){
  const enemyX=box.x+Math.round(delta(v,id)*(id==='boss'?12:20)),opacity=enemyOpacity(v,id),em=activeMotion(v,id),shake=em?.clip==='hit'?Math.round(Math.sin(em.progress*12)*4*(1-em.progress)):0;
  if(opacity>0){ctx.save();ctx.globalAlpha=opacity;shadow(enemyX+box.w*.5,box.y+box.h-3,box.w*.38,id==='boss'?9:5);ctx.drawImage(assets[id==='boss'?'boss':'wolf'],enemyX+shake,box.y,box.w,box.h);ctx.restore()}
 }
 const positions=Object.fromEntries(party.map(id=>[id,actorPosition(v,id,boxes[activeMotion(v,id)?.targets?.find(t=>boxes[t])]??boxes[v.enemy],formation)]));
 for(const id of [...party].sort((a,b)=>positions[a].y-positions[b].y)){
  const {x,y,h}=positions[id],m=activeMotion(v,id);
  if(id==='weiss'&&m?.pose==='dash'){
   const box=boxes[m.targets?.find(target=>boxes[target])]??boxes[v.enemy];
   for(const echo of weissTrail(v,box,formation)){
    ctx.save();ctx.globalAlpha=echo.alpha;drawParty({...v,clock:echo.clock},id,echo.x,echo.y,scale);ctx.restore();
   }
  }
  shadow(x,y,13);
  if(v.vitals[id].hp===0&&id!=='leon'&&!m)ctx.globalAlpha=.72;
  drawParty(v,id,x,y,scale);ctx.globalAlpha=1;drawWard(x,y,h,v.vitals[id].shield,v.vitals[id].hpMax);roleEffect(v,id,{x,y},m);
  if(m?.clip==='guard'){ctx.save();ctx.strokeStyle='#d1eaff';ctx.globalAlpha=Math.sin(m.progress*Math.PI)*.75;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y-h*.42,20,h*.45,0,0,2*Math.PI);ctx.stroke();ctx.restore()}
  if(id===selected&&!v.busy&&!fieldChoice&&(!live||planningInputOpen(session,selected,editingActor))){ctx.strokeStyle='#f8d787';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(x,y+1,18,4,0,0,2*Math.PI);ctx.stroke()}
 }
 drawArrow(shotAt(v,positions,boxes),v.motion.alto?.projectile==='aimed-arrow');
 drawVial(shotAt(v,positions,boxes,'mira'),v.motion.mira?.projectile==='trial-vial',miraEquipped);
 if(fieldChoice&&!v.busy){
  for(const id of fieldChoice.spec.ids){const b=targetBox(id,boxes,positions);if(!b)continue;const chosen=fieldChoice.spec.mode==='all'?!!fieldChoice.target:fieldChoice.target===id;
   const p=targetCursor(b),cy=p.y+Math.round(Math.sin(v.clock/150)*2);ctx.save();ctx.lineWidth=2;ctx.strokeStyle=chosen?'#fff3a0':'#e1c489';ctx.fillStyle=chosen?'#f7d26e':'#192b3a';
   ctx.beginPath();ctx.moveTo(p.x-9,cy-12);ctx.lineTo(p.x+9,cy-12);ctx.lineTo(p.x,cy);ctx.closePath();ctx.fill();ctx.stroke();
   if(chosen){ctx.strokeStyle='#fff0a0';ctx.beginPath();ctx.ellipse(b.x+b.w/2,b.y+b.h-2,Math.max(15,b.w*.35),5,0,0,Math.PI*2);ctx.stroke()}ctx.restore()
  }
 }
 for(const [i,hit] of v.impacts.entries()){drawPrayer(v,hit,positions);drawAnthem(v,hit,positions);drawVialImpact(v,hit,boxes[hit.target]);const p=impactAnchor(hit.target,positions,boxes[hit.target]??boxes[v.enemy]),age=v.clock-hit.time,label=impactLabel(hit),spread=hit.source==='gald'?21:9,x=Math.max(45,Math.min(W-45,p.x+(i%2?spread:-spread)+2)),y=Math.max(17,p.y-age/35+(hit.source==='gald'&&i%2?6:0));ctx.save();ctx.globalAlpha=Math.min(1,Math.max(0,(650-age)/180));ctx.font='bold '+label.size+'px sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#142234';ctx.strokeText(label.text,x,y);ctx.fillStyle=label.color;ctx.fillText(label.text,x,y);ctx.restore()}
}


function update(v,force=false){if(live&&!v.busy&&!v.outcome&&!v.active.includes(selected)){selected=v.active[0]??selected;editingActor=null;closeChoice()}if(live&&(v.busy||v.outcome||v.complete&&editingActor===null)&&fieldChoice)closeChoice();const inputOpen=!live||planningInputOpen(session,selected,editingActor);const signature=JSON.stringify([v.vitals,v.round,v.outcome,v.busy,v.selected,v.active,v.complete,v.inventory,v.enemy,selected,activeCommand,live,fieldChoice,editingActor,v.busy?v.events?.at(-1)?.seq:null]);if(!force&&signature===lastUi)return;lastUi=signature;$('turn').textContent='TURN '+v.round;c.closest('.field').dataset.encounter=v.enemy;const ids=v.enemies??[v.enemy],focus=fieldChoice?.target&&ids.includes(fieldChoice.target)?fieldChoice.target:null;const es=focus?[v.vitals[focus]]:ids.map(id=>v.vitals[id]);$('enemyName').textContent=focus?NAMES[focus]:ids.length>1?'蒼牙狼 × '+ids.length:NAMES[v.enemy];$('enemyBar').style.width=(es.reduce((s,e)=>s+e.hp,0)/es.reduce((s,e)=>s+e.hpMax,0)*100)+'%';for(const id of party){const b=$('member-'+id),s=v.vitals[id];b.setAttribute('aria-pressed',String(id===selected&&inputOpen));b.classList.toggle('planned',!!v.selected[id]);b.classList.toggle('downed',s.hp===0);b.disabled=v.busy||!!v.outcome||(live&&!v.active.includes(id));b.title=v.selected[id]?'行動選択済み':'';b.dataset.plan=plannedLabel(v.selected[id]);b.querySelector('.lv').textContent=v.selected[id]?plannedLabel(v.selected[id]):'Lv.'+(live?'5':'34');b.classList.toggle('lowhp',s.hp>0&&s.hp*100<=s.hpMax*30);for(const k of ['hp','mp','sp']){const x=k==='sp'?s.spCenti/100:s[k],max=k==='sp'?100:s[k+'Max'];b.querySelector('[data-val='+k+']').textContent=Math.floor(x)+' / '+max+(k==='hp'&&s.shield>0?'  盾 '+s.shield:'');b.querySelector('[data-bar='+k+']').style.width=(Math.max(0,Math.min(1,x/max))*100)+'%'}}for(const b of document.querySelectorAll('[data-action]')){const a=b.dataset.action;if(a==='skill')$('skillLabel').textContent=selected==='noel'?anthemName:selected==='elna'?wardName:selected==='cecilia'?healName:'スキル';if(a==='tech')$('techLabel').textContent=selected==='weiss'?dashName:selected==='lloyd'?pierceName:selected==='shion'?spellbladeName:selected==='mira'?trialName:selected==='gald'?comboName:selected==='alto'?aimedName:'特技';if(a==='basic')$('basicLabel').textContent=selected==='lloyd'?'槍突き':selected==='mira'?'小瓶投げ':selected==='alto'?'射撃':'戦う';b.setAttribute('aria-pressed',String(a===activeCommand&&inputOpen));b.disabled=v.busy||!!v.outcome||a==='escape'||!inputOpen;if(live&&!b.disabled){const skills=session.legal(selected).map(c=>c.skill),sk=mapAction(a);b.disabled=!skills.includes(sk)||(a==='potion'&&Object.entries(v.selected).filter(([id,c])=>id!==selected&&c.skill==='potion').length>=(v.inventory.potion??0))}}$('fieldReturn').hidden=!v.outcome;$('fieldReturn').disabled=v.busy;$('fieldReturn').textContent='マップへ戻る';$('submit').hidden=!live||v.busy||!!v.outcome;$('submit').disabled=!v.complete||!!fieldChoice;$('submit').textContent=v.complete?'行動開始':`行動開始 ${Object.keys(v.selected).length}/${v.active.length}`; $('skip').hidden=!live||!v.busy;renderFieldTargets(v);if(live)$('message').textContent=v.complete&&!inputOpen?'全員の行動決定済み・行動開始を押してください':fieldChoice?fieldChoice.target?(fieldChoice.spec.mode==='all'?'全体を選択中':NAMES[fieldChoice.target]+' を選択中')+'・ダブルタップで確定':'対象をタップ／ダブルタップで確定':(v.complete&&editingActor===selected?NAMES[selected]+'の行動を変更':battleMessage(v,NAMES,selected))+(currentTargetChoice(session,selected,mapAction(activeCommand),null,editingActor)?'・対象を2回タップで確定':'');else $('message').textContent=preview?'実素材のモーション確認中':'4人の配置・敵のサイズ確認';}
function mapAction(a){return a==='basic'?(selected==='lloyd'?spear:selected==='mira'?quickVial:selected==='alto'?bowShot:'basic'):a==='guard'?'guard':a==='potion'?'potion':a==='skill'?(({lucia:'spell',cecilia:healSkill,elna:ward,noel:anthem}[selected]??'unavailable')):a==='tech'?({leon:'blade',fia:'double',glen:'heavy',lucia:'unavailable',cecilia:'unavailable',alto:aimedShot,gald:combo,mira:trialVial,shion:spellblade,lloyd:pierce,weiss:dashCut})[selected]:'wait'}
const isRecovery=(id,action)=>action==='potion'||(['cecilia','elna'].includes(id)&&action==='skill');
function startPreview(actor,action){
 closeChoice();
 const clip=action==='guard'?'guard':action==='skill'||action==='potion'?'cast':'attack';
 const fs=actor==='leon'?partyMeta?.actors.leon.clips[clip]:null;
 const mark=fs?.findIndex(f=>f.contact);
 const duration=fs?.reduce((sum,f)=>sum+f.ms,0)??(clip==='guard'?590:1000);
 const contact=mark>=0?fs.slice(0,mark).reduce((sum,f)=>sum+f.ms,0):duration*.5;
 let shot=null;
 if(clip==='attack'&&actor==='alto')shot=skillMotions[action==='tech'?aimedShot:bowShot];
 if(clip==='attack'&&actor==='mira')shot=skillMotions[action==='tech'?trialVial:quickVial];
 preview={id:actor,clip,duration,contact,start:clock,strikeCount:actor==='fia'&&action==='tech'?2:1,
  ...(shot?{...shot,reach:'ranged',targets:[encounter]}:{}),
  ...(actor==='gald'&&action==='tech'?{...skillMotions[combo],strikeCount:2}:{}),
  ...(actor==='shion'&&action==='tech'?{...skillMotions[spellblade],magic:true}:{}),
  ...(actor==='lloyd'&&clip==='attack'?skillMotions[action==='tech'?pierce:spear]:{}),
  ...(actor==='weiss'&&action==='tech'?skillMotions[dashCut]:{}),
  ...(actor==='noel'&&action==='skill'?skillMotions[anthem]:{}),
  ...(actor==='elna'&&action==='skill'?{...skillMotions[ward],magic:true}:{})};update(getView(),true)
}
function closeChoice(){fieldChoice=null;pendingChoice=null;if($('choice').open)$('choice').close()}
$('choiceCancel').onclick=closeChoice;$('choice').addEventListener('close',()=>{if(!$('choice').open)pendingChoice=null});
function commitChoice(actor,skill,target){if(actor!==selected||!planningInputOpen(session,actor,editingActor))return;try{session.select(actor,skill,target);editingActor=null;closeChoice();selected=session.active.find(id=>!session.selected[id])??actor;activeCommand=commandFor(session.selected[selected]?.skill)??'basic';update(getView(),true)}catch(e){$('choiceInfo').textContent=e.message;$('message').textContent=e.message;$('notice').hidden=false;$('notice').textContent=e.message}}
function pickAction(action){
 const actor=selected;if(!planningInputOpen(session,actor,editingActor))return;const skill=mapAction(action),spec=targetSpec(session,actor,skill);if(!spec)return;
 closeChoice();$('notice').hidden=true;
 if(spec.mode==='none'){commitChoice(actor,skill,null);return}
 if(!spec.ids.length)return;
 fieldChoice={actor,skill,spec,target:null,lastTap:null};update(getView(),true);
}
function chooseFieldTarget(id,now=performance.now()){
 if(!live||getView().busy||getView().outcome)return;
 if(!planningInputOpen(session,selected,editingActor))return;
 const result=tapCurrentTarget(session,selected,mapAction(activeCommand),fieldChoice,id,now,editingActor);
 if(result.confirm){const p=result.choice;commitChoice(p.actor,p.skill,result.target);return}
 if(result.choice===fieldChoice)return;
 fieldChoice=result.choice;update(getView(),true);
}
function renderFieldTargets(v){
 const overlay=$('fieldTargets'),choice=live&&!v.outcome&&!v.busy?currentTargetChoice(session,selected,mapAction(activeCommand),fieldChoice,editingActor):null;
 overlay.hidden=!choice;
 if(overlay.hidden){if(targetLayoutKey){overlay.replaceChildren();targetLayoutKey=''}return}
 const boxes=enemyLayout(v,enemyBounds),key=JSON.stringify([v.enemy,choice.actor,choice.skill,choice.spec,boxes]);
 // Keep the hit elements stable across the first and second tap.
 if(key!==targetLayoutKey){
  targetLayoutKey=key;overlay.replaceChildren();
  for(const id of choice.spec.ids){
   const b=targetBox(id,boxes,formation);if(!b)continue;const el=document.createElement('button');
   el.type='button';el.className='field-target';el.dataset.target=id;el.setAttribute('aria-label',NAMES[id]+' を選択・ダブルタップで確定');
   el.style.left=(Math.max(0,b.x)/W*100)+'%';el.style.top=(Math.max(0,b.y)/H*100)+'%';el.style.width=(Math.min(W-Math.max(0,b.x),b.w+Math.min(0,b.x))/W*100)+'%';el.style.height=(Math.min(H-Math.max(0,b.y),b.h)/H*100)+'%';
   el.onclick=()=>{if(key===targetLayoutKey)chooseFieldTarget(id)};overlay.append(el);
  }
 }
 for(const el of overlay.querySelectorAll('[data-target]'))el.setAttribute('aria-pressed',String(choice.spec.mode==='all'?!!choice.target:choice.target===el.dataset.target));
}

for(const b of document.querySelectorAll('[data-action]'))b.onclick=()=>{const a=b.dataset.action;if(getView().busy||b.disabled)return;activeCommand=a;if(live){pickAction(a);update(getView(),true)}else{const actor=selected;if(a==='guard'||(a==='skill'&&actor==='noel')){startPreview(actor,a);return}pendingChoice={actor,skill:a};$('choiceTitle').textContent=NAMES[actor]+' — '+(actor==='elna'&&a==='skill'?'障壁の対象':isRecovery(actor,a)?'回復対象':'対象を選択');$('choiceInfo').textContent='演出確認のみ（HP・MP・SPは変化しません）';const list=$('choiceList');list.replaceChildren();for(const id of isRecovery(actor,a)?party:[encounter]){const b=document.createElement('button');b.dataset.target=id;b.textContent=NAMES[id];b.onclick=()=>{if(pendingChoice)startPreview(actor,a)};list.append(b)}$('choice').showModal();update(getView(),true)}};
$('submit').onclick=()=>{try{if(session?.complete&&!fieldChoice){editingActor=null;closeChoice();session.submit();update(getView(),true)}}catch(e){$('notice').hidden=false;$('notice').textContent=e.message}};$('fieldReturn').onclick=()=>{const v=getView();if(v.busy)return;if(fromField){try{settle(params.get('token'),v.outcome,v.inventory.potion??0,v.enemy);sessionStorage.setItem('fantasy-field-result',JSON.stringify({token:params.get('token'),outcome:v.outcome??'abort'}))}catch{}}location.href='./field-r77.html'};$('skip').onclick=()=>{if(session?.busy){session.advance(120000);update(getView(),true)}};
function startSession(runtime) {
 const {battle,core,reference,fixture}=runtime;
 const config=makeRosterConfig(core,reference,fixture,choice,{
  multi:multiTest,boss:encounter==='boss',potionCount:fromField?read().potion:4
 });
 const clips=Object.fromEntries(['glen',choice].map(id=>[id,partyMeta.actors[id].clips]));
 return new PartySession(battle,config,partyMeta.actors.leon.clips,clips,skillMotions);
}
function tick(t){try{const dt=previous?Math.min(100,t-previous):0;previous=t;clock+=dt;if(preview&&clock-preview.start>=preview.duration)preview=null;const v=session?session.advance(dt*speed):sample();draw(v);update(v);frames++;requestAnimationFrame(tick)}catch(e){err=e.message;$('message').textContent='描画エラー：'+err;console.error(e)}}
try{[partyMeta,assets]=await Promise.all([fetch('assets/r26/motion.json').then(r=>{if(!r.ok)throw Error('R26 party motion');return r.json()}),Promise.all(imgNames.map(async n=>[n,await loadImage(n)])).then(Object.fromEntries)]);partyMeta=configureBattleMeta(partyMeta);const battleGear=savedBattleAppearance(sessionStorage);miraEquipped=battleGear.mira.main==='copper';for(const id of party)assets['r26/'+artIds[id]+'-battle']=buildBattleAppearance(id,assets,battleGear[id]);const requested=new URLSearchParams(location.search).get('live');const availability=await fetch('./runtime-status.json',{cache:'no-store'}).then(r=>r.ok?r.json():{live:false}).catch(()=>({live:false}));if(requested==='1'&&!availability.live)throw Error('戦闘エンジンを読み込めませんでした。ページを再読み込みしてください。');if(requested!=='0'&&availability.live){const runtime=await import('./runtime.js?v=22').then(x=>x.loadRuntime());session=startSession(runtime);live=true;$('mode').textContent='R77'}else $('mode').textContent='演出確認モード（戦闘計算なし）';window.__r12={get frames(){return frames},get err(){return err},get view(){return getView()},get formation(){return formation},get poses(){const v=getView();return Object.fromEntries(party.map(id=>[id,partyPose(v,id)]))},get visibleBounds(){return Object.fromEntries(party.map(id=>[id,visibleBounds(id,formation[id],true)]))},get projectile(){const v=getView();return shotAt(v,formation,enemyLayout(v,enemyBounds),choice==='mira'?'mira':'alto')},get fieldChoice(){return fieldChoice},get activeCommand(){return activeCommand},get editingActor(){return editingActor},get planningInputOpen(){return planningInputOpen(session,selected,editingActor)},get encounter(){return encounter},get live(){return live},get state(){return session?.state??null},get sequence(){return session?.seq??null}};requestAnimationFrame(tick)}catch(e){err=e.message;$('message').textContent='読み込みエラー：'+err;console.error(e)}
