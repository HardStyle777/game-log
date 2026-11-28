import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {core} from './engine/src/core/combat-math.js';
import {battle} from './engine/src/core/battle-engine.js';
import {PartySession} from './party-session-r57.js';
import {configureBattleMeta} from './battle-appearance-r74.js';
import {actorPosition,partyFormation} from './battle-visuals-r38.js';
import {makeRosterConfig,rosterKey,readRoster,saveRoster,frontParty,ward,skillMotions} from './party-roster-r74.js';
import * as prior from './party-roster-r73.js';
import {elnaPose,elnaClips,elnaPoses as p} from './elna-motion-r74.js';
import {elnaGear} from './elna-options-r74.js';
import {FIELD_ACTORS,fieldFrame,explorationFrame,motionClock,nextFieldActor} from './field-actor-r74.js';
import {fieldFrame as oldField} from './field-actor-r73.js';

const load=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const meta=configureBattleMeta(load('./assets/r26/motion.json'));
const reference=load('./engine/data/core/reference-input-v0.4.json');
const fixture=load('./engine/tests/fixtures/personal-contracts-v0.5.json');
const index=f=>f.x/240+f.y/216*4;
let checks=0;
function ok(a,b,message){checks++;assert.deepEqual(a,b,message);}

const data=new Map(),storage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
ok(readRoster(storage),'lucia');
prior.saveRoster(storage,'shion');ok(readRoster(storage),'shion');
saveRoster(storage,'elna');ok(readRoster(storage),'elna');
ok(prior.readRoster(storage),'shion');
data.set(rosterKey,'bad');ok(readRoster(storage),'shion');
assert.throws(()=>saveRoster(storage,'wolf'),/編成/);checks++;
ok(frontParty('elna'),['leon','fia','glen','elna']);
for(const choice of ['lucia','cecilia','alto','gald','mira','shion']){
 ok(makeRosterConfig(core,reference,fixture,choice),prior.makeRosterConfig(core,reference,fixture,choice));
}
const gears=Object.entries(elnaGear.slots).reduce((rows,[slot,values])=>
  rows.flatMap(row=>values.map(value=>({...row,[slot]:value}))),[{}]);
ok(gears.length,64);
for(const gear of gears){elnaGear.saveAppearance(storage,gear);ok(elnaGear.readAppearance(storage),gear);}
data.set(elnaGear.key,'{');ok(elnaGear.readAppearance(storage),elnaGear.defaults);

ok(new Set(Object.values(elnaClips).flat().map(index)).size,12,'all independent poses are used');
ok(nextFieldActor('shion'),'elna');ok(nextFieldActor('elna'),'fia');
for(const [row,spriteFacing] of ['south','east','north','west'].entries()){
 const moving={map:'town',x:152,y:208,spriteFacing,moving:true};
 for(let time=0;time<620;time+=25){
  for(const id of FIELD_ACTORS){
   if(id!=='elna')ok(fieldFrame(moving,time,true,id),oldField(moving,time,true,id));
  }
  const f=fieldFrame(moving,time,true,'elna');
  ok(f.row,row);ok(f.asset,'elna');ok(explorationFrame('elna','run',row,time),{asset:'walk',x:f.sx,y:f.sy,w:96,h:96});
 }
 const first=motionClock(null,moving,'elna',false,20);
 ok(motionClock(first,moving,'elna',false,20).elapsed,20);
 ok(motionClock(first,moving,'elna',true,20).elapsed,0);
}

const sessionFor=config=>new PartySession(battle,config,meta.actors.leon.clips,{elna:elnaClips},skillMotions);
const formation={...partyFormation,elna:partyFormation.lucia};
const box={x:101,y:205,w:128,h:80};
{
 const config=makeRosterConfig(core,reference,fixture,'elna',{seed:17});
 const wolf=config.actors.find(a=>a.id==='wolf');wolf.stats={...wolf.stats,acc:1000};
 wolf.ai=[{skill:'claw',target:'first'}];
 const s=sessionFor(config),mp=s.shown.elna.mp,hp=s.shown.fia.hp;
 ok(s.state.catalog[ward].kind,'barrier');ok(s.state.catalog[ward].target,'ally_single');
 for(const id of s.active)s.select(id,id==='elna'?ward:'guard',id==='elna'?'fia':null);
 s.submit();
 let barrier,blocked,steps=0;
 while(s.busy){
  assert.ok(++steps<3000,'ward timeline settles');
  const v=s.advance(5),m=v.motion.elna;
  if(m?.clip==='cast'&&v.clock>=m.start&&v.clock<m.start+m.contact){
   ok(v.vitals.fia.shield,0);ok(v.vitals.fia.hp,hp);
   ok(actorPosition(v,'elna',box,formation),formation.elna);
  }
  if(!barrier){
   barrier=v.impacts.find(e=>e.type==='barrier'&&e.target==='fia');
   if(barrier){
    ok(barrier.time,m.start+m.contact);ok(v.vitals.fia.shield,barrier.effective);
    ok(v.vitals.fia.hp,hp);ok(v.vitals.leon.shield,0);
    ok(index(elnaPose(v,meta.actors.elna).frame),p.ward);
    ok(v.vitals.elna.mp,mp-15);
   }
  }
  if(!blocked){
   blocked=v.impacts.find(e=>e.type==='hit'&&e.target==='fia'&&e.shieldDamage>0);
   if(blocked){
    ok(v.vitals.fia.shield,barrier.effective-blocked.shieldDamage);
    ok(blocked.hpDamage,0);ok(v.vitals.fia.hp,hp);
   }
  }
 }
 ok(Boolean(barrier&&blocked),true,'actual enemy attack absorbed');
 ok(s.shown.fia.shield,s.state.actors.fia.vitals.shield);
 ok(s.seq,s.state.eventSeq);
}

const config=makeRosterConfig(core,reference,fixture,'elna',{seed:1});
const elna=config.actors.find(a=>a.id==='elna'),wolf=config.actors.find(a=>a.id==='wolf');
elna.hp=1;elna.stats={...elna.stats,eva:0};wolf.stats={...wolf.stats,patk:250,acc:1000};
config.skills.claw.reach='ranged';
config.skills.raise={kind:'revive',ratioBp:5000,target:'ally_dead',mp:0};config.actors[0].skills.push('raise');
const rescue=sessionFor(config),revived=new Set();
for(let round=0;round<12&&!rescue.outcome&&!revived.size;round++){
 for(const id of rescue.active){
  const legal=rescue.legal(id);
  const command=(id==='leon'&&legal.find(c=>c.skill==='raise'&&c.target?.id==='elna'))||legal.find(c=>c.skill==='guard');
  rescue.select(id,command.skill,command.target?.id??null);
 }
 rescue.submit();
 let ticks=0;
 while(rescue.busy){
  assert.ok(++ticks<3000,'revive timeline settles');
  const v=rescue.advance(20),pose=elnaPose(v,meta.actors.elna);
  if(pose.clip==='revive')revived.add(index(pose.frame));
 }
}
ok([...revived],[p.down,p.kneel,p.rise,p.idle]);
ok(rescue.events.some(e=>e.type==='knockout'&&e.target==='elna'),true);
ok(rescue.events.some(e=>e.type==='revive'&&e.target==='elna'),true);
console.log(JSON.stringify({checks,configurations:gears.length,revived:[...revived],failures:0}));
