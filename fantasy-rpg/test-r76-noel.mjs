import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {core} from './engine/src/core/combat-math.js';
import {battle} from './engine/src/core/battle-engine.js';
import {PartySession} from './party-session-r57.js';
import {configureBattleMeta} from './battle-appearance-r76.js';
import {actorPosition,partyFormation} from './battle-visuals-r38.js';
import {makeRosterConfig,rosterKey,readRoster,saveRoster,frontParty,anthem,skillMotions} from './party-roster-r76.js';
import * as prior from './party-roster-r75.js';
import {noelPose,noelClips,noelPoses as p} from './noel-motion-r76.js';
import {noelGear} from './noel-options-r76.js';
import {FIELD_ACTORS,fieldFrame,explorationFrame,motionClock,nextFieldActor} from './field-actor-r76.js';
import {fieldFrame as oldField} from './field-actor-r75.js';

const load=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const meta=configureBattleMeta(load('./assets/r26/motion.json'));
const reference=load('./engine/data/core/reference-input-v0.4.json');
const fixture=load('./engine/tests/fixtures/personal-contracts-v0.5.json');
const index=f=>f.x/240+f.y/216*4;
let checks=0;
function ok(a,b,message){checks++;assert.deepEqual(a,b,message);}

const data=new Map(),storage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
ok(readRoster(storage),'lucia');
prior.saveRoster(storage,'lloyd');ok(readRoster(storage),'lloyd');
saveRoster(storage,'noel');ok(readRoster(storage),'noel');
ok(prior.readRoster(storage),'lloyd');
data.set(rosterKey,'bad');ok(readRoster(storage),'lloyd');
assert.throws(()=>saveRoster(storage,'wolf'),/編成/);checks++;
ok(frontParty('noel'),['leon','fia','glen','noel']);
for(const choice of ['lucia','cecilia','alto','gald','mira','shion','elna','lloyd']){
 ok(makeRosterConfig(core,reference,fixture,choice),prior.makeRosterConfig(core,reference,fixture,choice));
}
const gears=Object.entries(noelGear.slots).reduce((rows,[slot,values])=>
  rows.flatMap(row=>values.map(value=>({...row,[slot]:value}))),[{}]);
ok(gears.length,64);
for(const gear of gears){noelGear.saveAppearance(storage,gear);ok(noelGear.readAppearance(storage),gear);}
data.set(noelGear.key,'{');ok(noelGear.readAppearance(storage),noelGear.defaults);

ok(new Set(Object.values(noelClips).flat().map(index)).size,12,'all independent poses are used');
ok(nextFieldActor('lloyd'),'noel');ok(nextFieldActor('noel'),'fia');
for(const [row,spriteFacing] of ['south','east','north','west'].entries()){
 const moving={map:'town',x:152,y:208,spriteFacing,moving:true};
 for(let time=0;time<620;time+=25){
  for(const id of FIELD_ACTORS){
   if(id!=='noel')ok(fieldFrame(moving,time,true,id),oldField(moving,time,true,id));
  }
  const f=fieldFrame(moving,time,true,'noel');
  ok(f.row,row);ok(f.asset,'noel');ok(explorationFrame('noel','run',row,time),{asset:'walk',x:f.sx,y:f.sy,w:96,h:96});
 }
 const first=motionClock(null,moving,'noel',false,20);
 ok(motionClock(first,moving,'noel',false,20).elapsed,20);
 ok(motionClock(first,moving,'noel',true,20).elapsed,0);
}

const sessionFor=config=>new PartySession(battle,config,meta.actors.leon.clips,{noel:noelClips},skillMotions);
const formation={...partyFormation,noel:partyFormation.lucia};
const box={x:101,y:205,w:128,h:80};
// Check the presentation timeline, then compare the shared engine's damage with and without the song.
function scenario(useSong,withKo=false){
 const config=makeRosterConfig(core,reference,fixture,'noel',{seed:17});
 const wolf=config.actors.find(a=>a.id==='wolf');wolf.stats={...wolf.stats,eva:0};
 wolf.ai=[{skill:'wait'}];
 if(withKo)config.actors.find(a=>a.id==='fia').hp=0;
 const s=sessionFor(config),initialMP=s.shown.noel.mp;
 ok(s.state.catalog[anthem].kind,'empower');ok(s.state.catalog[anthem].target,'ally_all');
 const round=(first)=>{
  for(const id of s.active){
   const action=id==='noel'&&first&&useSong?anthem:id==='leon'?'basic':'guard';
   s.select(id,action,action==='basic'?'wolf':null);
  }
  s.submit();
  const seen=new Set(),cues=new Map();
  let damage,steps=0;
  while(s.busy){
   assert.ok(++steps<3000,'song timeline settles');
   const v=s.advance(10),m=v.motion.noel,pose=noelPose(v,meta.actors.noel);
   if(pose.clip==='song'){
    seen.add(index(pose.frame));
    ok(actorPosition(v,'noel',box,formation),actorPosition({...v,motion:{}},'noel',box,formation));
   }
   for(const cue of v.impacts){
    if(cue.type==='status_applied'&&cue.source==='noel'&&!cues.has(cue.target)){
     ok(cue.time,m.start+m.contact);
     ok(index(pose.frame),p.pluckUp);
     ok([cue.status,cue.powerBp,cue.remaining],['might',2200,2]);
     cues.set(cue.target,cue);
    }
    if(cue.type==='hit'&&cue.source==='leon'&&cue.landed)damage=cue.hpDamage;
   }
  }
  if(first&&useSong){
   ok([...seen],[p.idle,p.pluckDown,p.pluckUp,p.retract]);
   ok([...cues.keys()].sort(),(withKo?['glen','leon','noel']:['fia','glen','leon','noel']));
   ok(s.shown.noel.mp,initialMP-16);
   ok(s.state.actors.leon.statuses.might.powerBp,2200);
   if(withKo)ok(s.state.actors.fia.statuses.might,undefined);
  }
  ok(s.seq,s.state.eventSeq);
  return damage;
 };
 const first=round(true),second=round(false);
 ok(s.state.actors.leon.statuses.might?.remaining,useSong?1:undefined);
 round(false);
 ok(s.state.actors.leon.statuses.might,undefined);
 return [first,second];
}
const baseline=scenario(false),boosted=scenario(true);
ok(boosted[0]>baseline[0],true,'physical damage increases after the song');
ok(boosted[1]>baseline[1],true,'buff remains active for the next round');
scenario(true,true);

const config=makeRosterConfig(core,reference,fixture,'noel',{seed:1});
const noel=config.actors.find(a=>a.id==='noel'),wolf=config.actors.find(a=>a.id==='wolf');
noel.hp=1;noel.stats={...noel.stats,eva:0};wolf.stats={...wolf.stats,patk:250,acc:1000};
config.skills.claw.reach='ranged';
config.skills.raise={kind:'revive',ratioBp:5000,target:'ally_dead',mp:0};config.actors[0].skills.push('raise');
const rescue=sessionFor(config),revived=new Set();
for(let round=0;round<12&&!rescue.outcome&&!revived.size;round++){
 for(const id of rescue.active){
  const legal=rescue.legal(id);
  const command=(id==='leon'&&legal.find(c=>c.skill==='raise'&&c.target?.id==='noel'))||legal.find(c=>c.skill==='guard');
  rescue.select(id,command.skill,command.target?.id??null);
 }
 rescue.submit();
 let ticks=0;
 while(rescue.busy){
  assert.ok(++ticks<3000,'revive timeline settles');
  const v=rescue.advance(20),pose=noelPose(v,meta.actors.noel);
  if(pose.clip==='revive')revived.add(index(pose.frame));
 }
}
ok([...revived],[p.down,p.rise,p.retract,p.idle]);
ok(rescue.events.some(e=>e.type==='knockout'&&e.target==='noel'),true);
ok(rescue.events.some(e=>e.type==='revive'&&e.target==='noel'),true);
console.log(JSON.stringify({checks,configurations:gears.length,revived:[...revived],failures:0}));
