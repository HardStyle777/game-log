import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {core} from './engine/src/core/combat-math.js';
import {battle} from './engine/src/core/battle-engine.js';
import {PartySession} from './party-session-r57.js';
import {configureBattleMeta} from './battle-appearance-r71.js';
import {actorPosition,partyFormation} from './battle-visuals-r38.js';
import {makeRosterConfig,rosterKey,readRoster,saveRoster,frontParty,combo,skillMotions} from './party-roster-r71.js';
import * as prior from './party-roster-r70.js';
import {galdPose,galdClips,galdPoses as p} from './gald-motion-r71.js';
import {galdGear} from './gald-options-r71.js';
import {FIELD_ACTORS,fieldFrame,explorationFrame,motionClock,nextFieldActor} from './field-actor-r71.js';
import {fieldFrame as oldField} from './field-actor-r70.js';

const load=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const meta=configureBattleMeta(load('./assets/r26/motion.json'));
const reference=load('./engine/data/core/reference-input-v0.4.json');
const fixture=load('./engine/tests/fixtures/personal-contracts-v0.5.json');
const index=f=>f.x/240+f.y/216*4;
let checks=0;
function ok(a,b,message){checks++;assert.deepEqual(a,b,message);}

const data=new Map(),storage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
ok(readRoster(storage),'lucia');
prior.saveRoster(storage,'alto');ok(readRoster(storage),'alto');
saveRoster(storage,'gald');ok(readRoster(storage),'gald');
ok(prior.readRoster(storage),'alto');
data.set(rosterKey,'bad');ok(readRoster(storage),'alto');
assert.throws(()=>saveRoster(storage,'wolf'),/編成/);checks++;
ok(frontParty('gald'),['leon','fia','glen','gald']);
for(const choice of ['lucia','cecilia','alto']){
 ok(makeRosterConfig(core,reference,fixture,choice),prior.makeRosterConfig(core,reference,fixture,choice));
}
const gears=Object.entries(galdGear.slots).reduce((rows,[slot,values])=>
  rows.flatMap(row=>values.map(value=>({...row,[slot]:value}))),[{}]);
ok(gears.length,64);
for(const gear of gears){galdGear.saveAppearance(storage,gear);ok(galdGear.readAppearance(storage),gear);}
data.set(galdGear.key,'{');ok(galdGear.readAppearance(storage),galdGear.defaults);

ok(new Set(Object.values(galdClips).flat().map(index)).size,12,'all independent poses are used');
ok(nextFieldActor('alto'),'gald');ok(nextFieldActor('gald'),'fia');
for(const [row,spriteFacing] of ['south','east','north','west'].entries()){
 const moving={map:'town',x:152,y:208,spriteFacing,moving:true};
 for(let time=0;time<620;time+=25){
  for(const id of FIELD_ACTORS){
   if(id!=='gald')ok(fieldFrame(moving,time,true,id),oldField(moving,time,true,id));
  }
  const f=fieldFrame(moving,time,true,'gald');
  ok(f.row,row);ok(f.asset,'gald');ok(explorationFrame('gald','run',row,time),{asset:'walk',x:f.sx,y:f.sy,w:96,h:96});
 }
 const first=motionClock(null,moving,'gald',false,20);
 ok(motionClock(first,moving,'gald',false,20).elapsed,20);
 ok(motionClock(first,moving,'gald',true,20).elapsed,0);
}

const sessionFor=config=>new PartySession(battle,config,meta.actors.leon.clips,{gald:galdClips},skillMotions);
const formation={...partyFormation,gald:partyFormation.lucia};
const box={x:101,y:205,w:128,h:80};
for(const [skill,expected,cost] of [['basic',1,0],[combo,2,12]]){
 const config=makeRosterConfig(core,reference,fixture,'gald',{seed:17,multi:true});
 const gald=config.actors.find(a=>a.id==='gald');gald.stats={...gald.stats,acc:1000};
 for(const a of config.actors.filter(a=>a.side==='enemy')){a.ai=[{skill:'wait'}];a.stats={...a.stats,eva:0};}
 const s=sessionFor(config),mp=s.shown.gald.mp,other=s.shown.wolf2.hp;
 let remaining=s.shown.wolf.hp;
 ok(s.legal('gald').some(c=>c.skill===skill&&c.target?.id==='wolf2'),false,'back-row enemy cannot be reached by melee');
 for(const id of s.active)s.select(id,id==='gald'?skill:'guard',id==='gald'?'wolf':null);
 s.submit();
 const observed=new Set(),times=[];
 let steps=0;
 while(s.busy){
  assert.ok(++steps<3000,'combo timeline settles');
  const v=s.advance(5),m=v.motion.gald;
  if(m?.clip!=='attack'||v.clock<m.start||v.clock>=m.start+m.duration)continue;
  const next=m.start+m.contact+times.length*(m.hitInterval??95);
  if(v.clock<next)ok(v.vitals.wolf.hp,remaining,'HP waits for the next punch');
  for(const impact of v.impacts.filter(e=>e.type==='hit'&&e.source==='gald'&&!times.includes(e.time))){
   ok(impact.target,'wolf');ok(impact.time,next);
   ok(impact.landed,true);
   ok(index(galdPose(v,meta.actors.gald).frame),times.length===0?p.jab:p.cross);
   ok(actorPosition(v,'gald',box,formation),{x:254,y:290,h:69},'within striking distance at both contacts');
   remaining-=impact.hpDamage;
   ok(v.vitals.wolf.hp,remaining);
   ok(v.vitals.wolf2.hp,other,'unchosen enemy is untouched');
   times.push(impact.time);
  }
  observed.add(index(galdPose(v,meta.actors.gald).frame));
 }
 ok(times.length,expected);
 if(expected===2)ok(times[1]-times[0],skillMotions[combo].hitInterval);
 ok([...observed],expected===2?[p.idle,p.windup,p.jab,p.recover,p.cross]:[p.idle,p.windup,p.jab,p.recover]);
 ok(s.shown.gald.mp,mp-cost);
 ok(s.seq,s.state.eventSeq);
}

const config=makeRosterConfig(core,reference,fixture,'gald',{seed:1});
const gald=config.actors.find(a=>a.id==='gald'),wolf=config.actors.find(a=>a.id==='wolf');
gald.hp=1;gald.stats={...gald.stats,eva:0};wolf.stats={...wolf.stats,patk:250,acc:1000};
config.skills.claw.reach='ranged';
config.skills.raise={kind:'revive',ratioBp:5000,target:'ally_dead',mp:0};config.actors[0].skills.push('raise');
const rescue=sessionFor(config),revived=new Set();
for(let round=0;round<12&&!rescue.outcome&&!revived.size;round++){
 for(const id of rescue.active){
  const legal=rescue.legal(id);
  const command=(id==='leon'&&legal.find(c=>c.skill==='raise'&&c.target?.id==='gald'))||legal.find(c=>c.skill==='guard');
  rescue.select(id,command.skill,command.target?.id??null);
 }
 rescue.submit();
 let ticks=0;
 while(rescue.busy){
  assert.ok(++ticks<3000,'revive timeline settles');
  const v=rescue.advance(20),pose=galdPose(v,meta.actors.gald);
  if(pose.clip==='revive')revived.add(index(pose.frame));
 }
}
ok([...revived],[p.down,p.kneel,p.rise,p.idle]);
ok(rescue.events.some(e=>e.type==='knockout'&&e.target==='gald'),true);
ok(rescue.events.some(e=>e.type==='revive'&&e.target==='gald'),true);
console.log(JSON.stringify({checks,configurations:gears.length,revived:[...revived],failures:0}));
