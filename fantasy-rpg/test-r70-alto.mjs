import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {core} from './engine/src/core/combat-math.js';
import {battle} from './engine/src/core/battle-engine.js';
import {PartySession} from './party-session-r57.js';
import {configureBattleMeta} from './battle-appearance-r70.js';
import {actorPosition,partyFormation} from './battle-visuals-r38.js';
import {makeRosterConfig,rosterKey,readRoster,saveRoster,frontParty,bowShot,aimedShot,shotMotions} from './party-roster-r70.js';
import * as prior from './party-roster-r69.js';
import {altoPose,altoClips,altoPoses as p} from './alto-motion-r70.js';
import {arrowPosition} from './alto-projectile-r70.js';
import {altoGear} from './alto-options-r70.js';
import {FIELD_ACTORS,fieldFrame,explorationFrame,motionClock,nextFieldActor} from './field-actor-r70.js';
import {fieldFrame as oldField} from './field-actor-r69.js';

const load=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const meta=configureBattleMeta(load('./assets/r26/motion.json'));
const reference=load('./engine/data/core/reference-input-v0.4.json');
const fixture=load('./engine/tests/fixtures/personal-contracts-v0.5.json');
const index=f=>f.x/240+f.y/216*4;
let checks=0;
function ok(a,b,message){checks++;assert.deepEqual(a,b,message);}

const data=new Map(),storage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
ok(readRoster(storage),'lucia');
prior.saveRoster(storage,'cecilia');ok(readRoster(storage),'cecilia');
saveRoster(storage,'alto');ok(readRoster(storage),'alto');
ok(prior.readRoster(storage),'cecilia');
data.set(rosterKey,'bad');ok(readRoster(storage),'cecilia');
assert.throws(()=>saveRoster(storage,'wolf'),/編成/);checks++;
ok(frontParty('alto'),['leon','fia','glen','alto']);
for(const choice of ['lucia','cecilia']){
 ok(makeRosterConfig(core,reference,fixture,choice),prior.makeRosterConfig(core,reference,fixture,choice));
}
const gears=Object.entries(altoGear.slots).reduce((rows,[slot,values])=>
  rows.flatMap(row=>values.map(value=>({...row,[slot]:value}))),[{}]);
ok(gears.length,64);
for(const gear of gears){altoGear.saveAppearance(storage,gear);ok(altoGear.readAppearance(storage),gear);}
data.set(altoGear.key,'{');ok(altoGear.readAppearance(storage),altoGear.defaults);

ok(new Set(Object.values(altoClips).flat().map(index)).size,12,'all independent poses are used');
ok(nextFieldActor('cecilia'),'alto');ok(nextFieldActor('alto'),'fia');
for(const [row,spriteFacing] of ['south','east','north','west'].entries()){
 const moving={map:'town',x:152,y:208,spriteFacing,moving:true};
 for(let time=0;time<620;time+=25){
  for(const id of FIELD_ACTORS){
   if(id!=='alto')ok(fieldFrame(moving,time,true,id),oldField(moving,time,true,id));
  }
  const f=fieldFrame(moving,time,true,'alto');
  ok(f.row,row);ok(f.asset,'alto');ok(explorationFrame('alto','run',row,time),{asset:'walk',x:f.sx,y:f.sy,w:96,h:96});
 }
 const first=motionClock(null,moving,'alto',false,20);
 ok(motionClock(first,moving,'alto',false,20).elapsed,20);
 ok(motionClock(first,moving,'alto',true,20).elapsed,0);
}

const sessionFor=config=>new PartySession(battle,config,meta.actors.leon.clips,{alto:altoClips},shotMotions);
const formation={...partyFormation,alto:partyFormation.lucia};
const targetBox={x:101,y:205,w:128,h:80},origin={x:400,y:310},target={x:170,y:245};
for(const [skill,cost] of [[bowShot,0],[aimedShot,12]]){
 const spec=shotMotions[skill];
 ok(arrowPosition(spec,spec.launch-1,origin,target),null);
 ok(arrowPosition(spec,spec.contact+1,origin,target),null);
 const first=arrowPosition(spec,spec.launch,origin,target),last=arrowPosition(spec,spec.contact,origin,target);
 ok([first.x,first.y,first.progress],[origin.x,origin.y,0]);
 ok([last.x,last.y,last.progress],[target.x,target.y,1]);

 const config=makeRosterConfig(core,reference,fixture,'alto',{seed:17,multi:true});
 const alto=config.actors.find(a=>a.id==='alto');alto.stats={...alto.stats,acc:1000};
 const enemy=config.actors.filter(a=>a.side==='enemy');
 for(const a of enemy){a.ai=[{skill:'wait'}];a.stats={...a.stats,eva:0};}
 const s=sessionFor(config);
 const mp=s.shown.alto.mp,wolf=s.shown.wolf.hp,wolf2=s.shown.wolf2.hp;
 ok(s.state.catalog[skill].reach,'ranged');
 for(const id of s.active)s.select(id,id==='alto'?skill:'guard',id==='alto'?'wolf2':null);
 s.submit();
 let observed=new Set(),contact=false,steps=0;
 while(s.busy){
  assert.ok(++steps<3000,'arrow timeline settles');
  const v=s.advance(5),m=v.motion.alto;
  if(!m?.projectile)continue;
  const elapsed=v.clock-m.start;
  if(elapsed>=m.duration)continue;
  observed.add(index(altoPose(v,meta.actors.alto).frame));
  ok(actorPosition(v,'alto',targetBox,formation),formation.alto,'archer remains in formation');
  if(elapsed<m.contact)ok(v.vitals.wolf2.hp,wolf2,'HP is unchanged while aiming and during flight');
  if(elapsed>=m.contact&&elapsed<m.contact+5){
   const impact=v.impacts.find(e=>e.type==='hit'&&e.source==='alto');
   ok([impact?.target,impact?.time],['wolf2',m.start+m.contact]);
   ok(index(altoPose(v,meta.actors.alto).frame),p.release);
   ok(impact.landed,true,'fixed seed landed the arrow');
   ok(v.vitals.wolf2.hp,wolf2-impact.hpDamage);
   ok(v.vitals.wolf.hp,wolf,'other enemy is untouched');
   ok(v.vitals.alto.mp,mp-cost);
   contact=true;
  }
 }
 ok(contact,true);
 ok([...observed],[p.raise,p.draw,p.release,p.recover,p.idle]);
 ok(s.seq,s.state.eventSeq);
}

const config=makeRosterConfig(core,reference,fixture,'alto',{seed:1});
const alto=config.actors.find(a=>a.id==='alto'),wolf=config.actors.find(a=>a.id==='wolf');
alto.hp=1;alto.stats={...alto.stats,eva:0};wolf.stats={...wolf.stats,patk:250,acc:1000};
config.skills.claw.reach='ranged';
config.skills.raise={kind:'revive',ratioBp:5000,target:'ally_dead',mp:0};config.actors[0].skills.push('raise');
const rescue=sessionFor(config),revived=new Set();
for(let round=0;round<12&&!rescue.outcome&&!revived.size;round++){
 for(const id of rescue.active){
  const legal=rescue.legal(id);
  const command=(id==='leon'&&legal.find(c=>c.skill==='raise'&&c.target?.id==='alto'))||legal.find(c=>c.skill==='guard');
  rescue.select(id,command.skill,command.target?.id??null);
 }
 rescue.submit();
 let ticks=0;
 while(rescue.busy){
  assert.ok(++ticks<3000,'revive timeline settles');
  const v=rescue.advance(20),pose=altoPose(v,meta.actors.alto);
  if(pose.clip==='revive')revived.add(index(pose.frame));
 }
}
ok([...revived],[p.down,p.kneel,p.rise,p.idle]);
ok(rescue.events.some(e=>e.type==='knockout'&&e.target==='alto'),true);
ok(rescue.events.some(e=>e.type==='revive'&&e.target==='alto'),true);
console.log(JSON.stringify({checks,configurations:gears.length,revived:[...revived],failures:0}));
