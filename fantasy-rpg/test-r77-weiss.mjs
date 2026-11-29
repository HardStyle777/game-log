import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {core} from './engine/src/core/combat-math.js';
import {battle} from './engine/src/core/battle-engine.js';
import {PartySession} from './party-session-r57.js';
import {configureBattleMeta} from './battle-appearance-r77.js';
import {actorPosition,partyFormation} from './battle-visuals-r38.js';
import {makeRosterConfig,rosterKey,readRoster,saveRoster,frontParty,dashCut,skillMotions} from './party-roster-r77.js';
import * as prior from './party-roster-r76.js';
import {weissPose,weissClips,weissTrail,weissPoses as p} from './weiss-motion-r77.js';
import {weissGear} from './weiss-options-r77.js';
import {FIELD_ACTORS,fieldFrame,explorationFrame,motionClock,nextFieldActor} from './field-actor-r77.js';
import {fieldFrame as oldField} from './field-actor-r76.js';

const load=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const meta=configureBattleMeta(load('./assets/r26/motion.json'));
const reference=load('./engine/data/core/reference-input-v0.4.json');
const fixture=load('./engine/tests/fixtures/personal-contracts-v0.5.json');
const index=f=>f.x/240+f.y/216*4;
let checks=0;
function ok(a,b,message){checks++;assert.deepEqual(a,b,message);}

const data=new Map(),storage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
ok(readRoster(storage),'lucia');
prior.saveRoster(storage,'noel');ok(readRoster(storage),'noel');
saveRoster(storage,'weiss');ok(readRoster(storage),'weiss');
ok(prior.readRoster(storage),'noel');
data.set(rosterKey,'bad');ok(readRoster(storage),'noel');
assert.throws(()=>saveRoster(storage,'wolf'),/編成/);checks++;
ok(frontParty('weiss'),['leon','fia','glen','weiss']);
for(const choice of ['lucia','cecilia','alto','gald','mira','shion','elna','lloyd','noel']){
 ok(makeRosterConfig(core,reference,fixture,choice),prior.makeRosterConfig(core,reference,fixture,choice));
}
const gears=Object.entries(weissGear.slots).reduce((rows,[slot,values])=>
  rows.flatMap(row=>values.map(value=>({...row,[slot]:value}))),[{}]);
ok(gears.length,64);
for(const gear of gears){weissGear.saveAppearance(storage,gear);ok(weissGear.readAppearance(storage),gear);}
data.set(weissGear.key,'{');ok(weissGear.readAppearance(storage),weissGear.defaults);

ok(new Set(Object.values(weissClips).flat().map(index)).size,12,'all independent poses are used');
ok(nextFieldActor('noel'),'weiss');ok(nextFieldActor('weiss'),'fia');
for(const [row,spriteFacing] of ['south','east','north','west'].entries()){
 const moving={map:'town',x:152,y:208,spriteFacing,moving:true};
 for(let time=0;time<620;time+=25){
  for(const id of FIELD_ACTORS){
   if(id!=='weiss')ok(fieldFrame(moving,time,true,id),oldField(moving,time,true,id));
  }
  const f=fieldFrame(moving,time,true,'weiss');
  ok(f.row,row);ok(f.asset,'weiss');ok(explorationFrame('weiss','run',row,time),{asset:'walk',x:f.sx,y:f.sy,w:96,h:96});
 }
 const first=motionClock(null,moving,'weiss',false,20);
 ok(motionClock(first,moving,'weiss',false,20).elapsed,20);
 ok(motionClock(first,moving,'weiss',true,20).elapsed,0);
}

const sessionFor=config=>new PartySession(battle,config,meta.actors.leon.clips,{weiss:weissClips},skillMotions);
const formation={...partyFormation,weiss:partyFormation.lucia};
const box={x:101,y:205,w:128,h:80};
// The selected enemy takes one hit at contact. Every echo is a past presentation position.
for(const [skill,spent,expectedPose] of [['basic',0,p.strike],[dashCut,11,p.dash]]){
 const config=makeRosterConfig(core,reference,fixture,'weiss',{seed:17,multi:true});
 const [target,other]=config.enemies;
 for(const id of config.enemies){
  const enemy=config.actors.find(a=>a.id===id);
  enemy.ai=[{skill:'wait'}];
  enemy.stats={...enemy.stats,eva:0};
 }
 const s=sessionFor(config),initialMP=s.shown.weiss.mp;
 const targetHp=s.shown[target].hp,otherHp=s.shown[other].hp;
 for(const id of s.active)s.select(id,id==='weiss'?skill:'guard',id==='weiss'?target:null);
 s.submit();
 let contact,echoes=0,steps=0;
 const seen=new Set(),positions=new Map();
 while(s.busy){
  assert.ok(++steps<3000);
  const v=s.advance(5),m=v.motion.weiss,pose=weissPose(v,meta.actors.weiss);
  const t=m?v.clock-m.start:-1;
  if(t>=0&&t<m.duration&&m.clip==='attack'){
   seen.add(index(pose.frame));
   const point=actorPosition(v,'weiss',box,formation);
   positions.set(v.clock,point);
   if(t<m.contact)ok(v.vitals[target].hp,targetHp);
  }
  for(const echo of weissTrail(v,box,formation)){
   echoes++;
   assert(echo.clock<v.clock&&echo.alpha>0&&echo.alpha<1);
   if(positions.has(echo.clock))ok([echo.x,echo.y],[positions.get(echo.clock).x,positions.get(echo.clock).y]);
  }
  const event=v.impacts.find(e=>e.type==='hit'&&e.source==='weiss');
  if(event&&!contact){
   contact=event;
   ok(event.time,m.start+m.contact);
   ok(event.target,target);ok(event.landed,true);
   ok(index(pose.frame),expectedPose);
   ok(v.vitals[target].hp,targetHp-event.hpDamage);
  }
  ok(v.vitals[other].hp,otherHp);
 }
 ok(Boolean(contact),true);
 ok(seen.has(p.retract),true);
 ok(echoes>0,skill===dashCut);
 if(skill===dashCut)ok(seen.has(p.brake),true);
 ok(s.shown.weiss.mp,initialMP-spent);
 ok(s.events.filter(e=>e.type==='hit'&&e.source==='weiss').length,1);
 ok(s.seq,s.state.eventSeq);
}

const config=makeRosterConfig(core,reference,fixture,'weiss',{seed:1});
const weiss=config.actors.find(a=>a.id==='weiss'),wolf=config.actors.find(a=>a.id==='wolf');
weiss.hp=1;weiss.stats={...weiss.stats,eva:0};wolf.stats={...wolf.stats,patk:250,acc:1000};
config.skills.claw.reach='ranged';
config.skills.raise={kind:'revive',ratioBp:5000,target:'ally_dead',mp:0};config.actors[0].skills.push('raise');
const rescue=sessionFor(config),revived=new Set();
for(let round=0;round<12&&!rescue.outcome&&!revived.size;round++){
 for(const id of rescue.active){
  const legal=rescue.legal(id);
  const command=(id==='leon'&&legal.find(c=>c.skill==='raise'&&c.target?.id==='weiss'))||legal.find(c=>c.skill==='guard');
  rescue.select(id,command.skill,command.target?.id??null);
 }
 rescue.submit();
 let ticks=0;
 while(rescue.busy){
  assert.ok(++ticks<3000,'revive timeline settles');
  const v=rescue.advance(20),pose=weissPose(v,meta.actors.weiss);
  if(pose.clip==='revive')revived.add(index(pose.frame));
 }
}
ok([...revived],[p.down,p.rise,p.retract,p.idle]);
ok(rescue.events.some(e=>e.type==='knockout'&&e.target==='weiss'),true);
ok(rescue.events.some(e=>e.type==='revive'&&e.target==='weiss'),true);
console.log(JSON.stringify({checks,configurations:gears.length,revived:[...revived],failures:0}));
