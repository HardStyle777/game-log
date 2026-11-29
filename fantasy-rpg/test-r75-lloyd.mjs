import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {core} from './engine/src/core/combat-math.js';
import {battle} from './engine/src/core/battle-engine.js';
import {PartySession} from './party-session-r57.js';
import {configureBattleMeta} from './battle-appearance-r75.js';
import {actorPosition,partyFormation} from './battle-visuals-r38.js';
import {makeRosterConfig,rosterKey,readRoster,saveRoster,frontParty,spear,pierce,skillMotions} from './party-roster-r75.js';
import * as prior from './party-roster-r74.js';
import {lloydPose,lloydClips,lloydPoses as p} from './lloyd-motion-r75.js';
import {lloydGear} from './lloyd-options-r75.js';
import {FIELD_ACTORS,fieldFrame,explorationFrame,motionClock,nextFieldActor} from './field-actor-r75.js';
import {fieldFrame as oldField} from './field-actor-r74.js';

const load=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const meta=configureBattleMeta(load('./assets/r26/motion.json'));
const reference=load('./engine/data/core/reference-input-v0.4.json');
const fixture=load('./engine/tests/fixtures/personal-contracts-v0.5.json');
const index=f=>f.x/240+f.y/216*4;
let checks=0;
function ok(a,b,message){checks++;assert.deepEqual(a,b,message);}

const data=new Map(),storage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
ok(readRoster(storage),'lucia');
prior.saveRoster(storage,'elna');ok(readRoster(storage),'elna');
saveRoster(storage,'lloyd');ok(readRoster(storage),'lloyd');
ok(prior.readRoster(storage),'elna');
data.set(rosterKey,'bad');ok(readRoster(storage),'elna');
assert.throws(()=>saveRoster(storage,'wolf'),/編成/);checks++;
ok(frontParty('lloyd'),['leon','fia','glen','lloyd']);
for(const choice of ['lucia','cecilia','alto','gald','mira','shion','elna']){
 ok(makeRosterConfig(core,reference,fixture,choice),prior.makeRosterConfig(core,reference,fixture,choice));
}
const gears=Object.entries(lloydGear.slots).reduce((rows,[slot,values])=>
  rows.flatMap(row=>values.map(value=>({...row,[slot]:value}))),[{}]);
ok(gears.length,64);
for(const gear of gears){lloydGear.saveAppearance(storage,gear);ok(lloydGear.readAppearance(storage),gear);}
data.set(lloydGear.key,'{');ok(lloydGear.readAppearance(storage),lloydGear.defaults);

ok(new Set(Object.values(lloydClips).flat().map(index)).size,12,'all independent poses are used');
ok(nextFieldActor('elna'),'lloyd');ok(nextFieldActor('lloyd'),'fia');
for(const [row,spriteFacing] of ['south','east','north','west'].entries()){
 const moving={map:'town',x:152,y:208,spriteFacing,moving:true};
 for(let time=0;time<620;time+=25){
  for(const id of FIELD_ACTORS){
   if(id!=='lloyd')ok(fieldFrame(moving,time,true,id),oldField(moving,time,true,id));
  }
  const f=fieldFrame(moving,time,true,'lloyd');
  ok(f.row,row);ok(f.asset,'lloyd');ok(explorationFrame('lloyd','run',row,time),{asset:'walk',x:f.sx,y:f.sy,w:96,h:96});
 }
 const first=motionClock(null,moving,'lloyd',false,20);
 ok(motionClock(first,moving,'lloyd',false,20).elapsed,20);
 ok(motionClock(first,moving,'lloyd',true,20).elapsed,0);
}

const sessionFor=config=>new PartySession(battle,config,meta.actors.leon.clips,{lloyd:lloydClips},skillMotions);
const formation={...partyFormation,lloyd:partyFormation.lucia};
const box={x:101,y:205,w:128,h:80};
for(const [skill,mp,clip,strike] of [[spear,0,'attack',p.thrust],[pierce,13,'pierce',p.pierce]]){
 const config=makeRosterConfig(core,reference,fixture,'lloyd',{seed:17});
 const wolf=config.actors.find(a=>a.id==='wolf');wolf.stats={...wolf.stats,eva:0};
 wolf.ai=[{skill:'wait'}];
 const s=sessionFor(config),initialMp=s.shown.lloyd.mp,initialHp=s.shown.wolf.hp;
 ok(s.state.catalog[skill].reach,'melee');ok(s.state.catalog[skill].target,'enemy_single');
 for(const id of s.active)s.select(id,id==='lloyd'?skill:'guard',id==='lloyd'?'wolf':null);
 s.submit();
 let impact,steps=0;
 while(s.busy){
  assert.ok(++steps<3000,'spear timeline settles');
  const v=s.advance(5),m=v.motion.lloyd;
  if(m?.clip==='attack'&&v.clock>=m.start&&v.clock<m.start+m.contact){
   ok(v.vitals.wolf.hp,initialHp);
   ok(index(lloydPose(v,meta.actors.lloyd).frame)===strike,false);
  }
  if(!impact){
   impact=v.impacts.find(e=>e.type==='hit'&&e.source==='lloyd');
   if(impact){
    ok(impact.time,m.start+m.contact);
    ok(impact.target,'wolf');ok(impact.landed,true);
    ok(v.vitals.wolf.hp,initialHp-impact.hpDamage);
    ok(lloydPose(v,meta.actors.lloyd).clip,clip);
    ok(index(lloydPose(v,meta.actors.lloyd).frame),strike);
    ok(v.vitals.lloyd.mp,initialMp-mp);
    ok(actorPosition(v,'lloyd',box,formation).x,box.x+box.w+(skill===pierce?56:43));
   }
  }
 }
 ok(Boolean(impact),true);
 ok(s.seq,s.state.eventSeq);
}

const config=makeRosterConfig(core,reference,fixture,'lloyd',{seed:1});
const lloyd=config.actors.find(a=>a.id==='lloyd'),wolf=config.actors.find(a=>a.id==='wolf');
lloyd.hp=1;lloyd.stats={...lloyd.stats,eva:0};wolf.stats={...wolf.stats,patk:250,acc:1000};
config.skills.claw.reach='ranged';
config.skills.raise={kind:'revive',ratioBp:5000,target:'ally_dead',mp:0};config.actors[0].skills.push('raise');
const rescue=sessionFor(config),revived=new Set();
for(let round=0;round<12&&!rescue.outcome&&!revived.size;round++){
 for(const id of rescue.active){
  const legal=rescue.legal(id);
  const command=(id==='leon'&&legal.find(c=>c.skill==='raise'&&c.target?.id==='lloyd'))||legal.find(c=>c.skill==='guard');
  rescue.select(id,command.skill,command.target?.id??null);
 }
 rescue.submit();
 let ticks=0;
 while(rescue.busy){
  assert.ok(++ticks<3000,'revive timeline settles');
  const v=rescue.advance(20),pose=lloydPose(v,meta.actors.lloyd);
  if(pose.clip==='revive')revived.add(index(pose.frame));
 }
}
ok([...revived],[p.down,p.rise,p.retract,p.idle]);
ok(rescue.events.some(e=>e.type==='knockout'&&e.target==='lloyd'),true);
ok(rescue.events.some(e=>e.type==='revive'&&e.target==='lloyd'),true);
console.log(JSON.stringify({checks,configurations:gears.length,revived:[...revived],failures:0}));
