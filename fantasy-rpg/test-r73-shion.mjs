import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {core} from './engine/src/core/combat-math.js';
import {battle} from './engine/src/core/battle-engine.js';
import {PartySession} from './party-session-r57.js';
import {configureBattleMeta} from './battle-appearance-r73.js';
import {actorPosition,partyFormation} from './battle-visuals-r38.js';
import {makeRosterConfig,rosterKey,readRoster,saveRoster,frontParty,spellblade,skillMotions} from './party-roster-r73.js';
import * as prior from './party-roster-r72.js';
import {shionPose,shionClips,shionPoses as p} from './shion-motion-r73.js';
import {shionGear} from './shion-options-r73.js';
import {FIELD_ACTORS,fieldFrame,explorationFrame,motionClock,nextFieldActor} from './field-actor-r73.js';
import {fieldFrame as oldField} from './field-actor-r72.js';

const load=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const meta=configureBattleMeta(load('./assets/r26/motion.json'));
const reference=load('./engine/data/core/reference-input-v0.4.json');
const fixture=load('./engine/tests/fixtures/personal-contracts-v0.5.json');
const index=f=>f.x/240+f.y/216*4;
let checks=0;
function ok(a,b,message){checks++;assert.deepEqual(a,b,message);}

const data=new Map(),storage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
ok(readRoster(storage),'lucia');
prior.saveRoster(storage,'mira');ok(readRoster(storage),'mira');
saveRoster(storage,'shion');ok(readRoster(storage),'shion');
ok(prior.readRoster(storage),'mira');
data.set(rosterKey,'bad');ok(readRoster(storage),'mira');
assert.throws(()=>saveRoster(storage,'wolf'),/編成/);checks++;
ok(frontParty('shion'),['leon','fia','glen','shion']);
for(const choice of ['lucia','cecilia','alto','gald','mira']){
 ok(makeRosterConfig(core,reference,fixture,choice),prior.makeRosterConfig(core,reference,fixture,choice));
}
const gears=Object.entries(shionGear.slots).reduce((rows,[slot,values])=>
  rows.flatMap(row=>values.map(value=>({...row,[slot]:value}))),[{}]);
ok(gears.length,64);
for(const gear of gears){shionGear.saveAppearance(storage,gear);ok(shionGear.readAppearance(storage),gear);}
data.set(shionGear.key,'{');ok(shionGear.readAppearance(storage),shionGear.defaults);

ok(new Set(Object.values(shionClips).flat().map(index)).size,12,'all independent poses are used');
ok(nextFieldActor('mira'),'shion');ok(nextFieldActor('shion'),'fia');
for(const [row,spriteFacing] of ['south','east','north','west'].entries()){
 const moving={map:'town',x:152,y:208,spriteFacing,moving:true};
 for(let time=0;time<620;time+=25){
  for(const id of FIELD_ACTORS){
   if(id!=='shion')ok(fieldFrame(moving,time,true,id),oldField(moving,time,true,id));
  }
  const f=fieldFrame(moving,time,true,'shion');
  ok(f.row,row);ok(f.asset,'shion');ok(explorationFrame('shion','run',row,time),{asset:'walk',x:f.sx,y:f.sy,w:96,h:96});
 }
 const first=motionClock(null,moving,'shion',false,20);
 ok(motionClock(first,moving,'shion',false,20).elapsed,20);
 ok(motionClock(first,moving,'shion',true,20).elapsed,0);
}

const sessionFor=config=>new PartySession(battle,config,meta.actors.leon.clips,{shion:shionClips},skillMotions);
const formation={...partyFormation,shion:partyFormation.lucia};
const box={x:101,y:205,w:128,h:80};
for(const [skill,expected,cost] of [['basic',false,0],[spellblade,true,16]]){
 const config=makeRosterConfig(core,reference,fixture,'shion',{seed:17,multi:true});
 const shion=config.actors.find(a=>a.id==='shion');shion.stats={...shion.stats,acc:1000};
 for(const a of config.actors.filter(a=>a.side==='enemy')){a.ai=[{skill:'wait'}];a.stats={...a.stats,eva:0};}
 const s=sessionFor(config),mp=s.shown.shion.mp,other=s.shown.wolf2.hp,initial=s.shown.wolf.hp;
 for(const id of s.active)s.select(id,id==='shion'?skill:'guard',id==='shion'?'wolf':null);
 s.submit();
 const observed=new Set();
 let hit,steps=0;
 while(s.busy){
  assert.ok(++steps<3000,'spellblade timeline settles');
  const v=s.advance(5),m=v.motion.shion;
  if(m?.clip!=='attack'||v.clock<m.start||v.clock>=m.start+m.duration)continue;
  const at=m.start+m.contact;
  if(v.clock<at)ok(v.vitals.wolf.hp,initial,'damage starts on sword contact');
  if(!hit){
   hit=v.impacts.find(e=>e.type==='hit'&&e.source==='shion');
   if(hit){
    ok(hit.target,'wolf');ok(hit.time,at);ok(hit.landed,true);
    ok(Boolean(m.magic),expected);ok(Boolean(hit.mixed),expected);
    ok(hit.components.length,expected?2:1);
    ok(hit.components.every(c=>c.hpDamage>0),true);
    ok(hit.components.reduce((sum,c)=>sum+c.hpDamage,0),hit.hpDamage);
    ok(index(shionPose(v,meta.actors.shion).frame),p.slash);
    ok(actorPosition(v,'shion',box,formation),{x:254,y:290,h:69});
    ok(v.vitals.wolf.hp,initial-hit.hpDamage);ok(v.vitals.wolf2.hp,other);
   }
  }
  observed.add(index(shionPose(v,meta.actors.shion).frame));
 }
 ok(Boolean(hit),true);
 ok([...observed],expected?[p.idle,p.draw,p.charge,p.slash,p.recover]:[p.idle,p.draw,p.slash,p.recover]);
 ok(s.events.filter(e=>e.type==='hit'&&e.source==='shion').length,1);
 ok(s.shown.shion.mp,mp-cost);ok(s.seq,s.state.eventSeq);
}

const config=makeRosterConfig(core,reference,fixture,'shion',{seed:1});
const shion=config.actors.find(a=>a.id==='shion'),wolf=config.actors.find(a=>a.id==='wolf');
shion.hp=1;shion.stats={...shion.stats,eva:0};wolf.stats={...wolf.stats,patk:250,acc:1000};
config.skills.claw.reach='ranged';
config.skills.raise={kind:'revive',ratioBp:5000,target:'ally_dead',mp:0};config.actors[0].skills.push('raise');
const rescue=sessionFor(config),revived=new Set();
for(let round=0;round<12&&!rescue.outcome&&!revived.size;round++){
 for(const id of rescue.active){
  const legal=rescue.legal(id);
  const command=(id==='leon'&&legal.find(c=>c.skill==='raise'&&c.target?.id==='shion'))||legal.find(c=>c.skill==='guard');
  rescue.select(id,command.skill,command.target?.id??null);
 }
 rescue.submit();
 let ticks=0;
 while(rescue.busy){
  assert.ok(++ticks<3000,'revive timeline settles');
  const v=rescue.advance(20),pose=shionPose(v,meta.actors.shion);
  if(pose.clip==='revive')revived.add(index(pose.frame));
 }
}
ok([...revived],[p.down,p.kneel,p.rise,p.idle]);
ok(rescue.events.some(e=>e.type==='knockout'&&e.target==='shion'),true);
ok(rescue.events.some(e=>e.type==='revive'&&e.target==='shion'),true);
console.log(JSON.stringify({checks,configurations:gears.length,revived:[...revived],failures:0}));
