// Presentation adapter; combat engine remains the sole source of combat results.
const clone=x=>JSON.parse(JSON.stringify(x));
const vitals=s=>Object.fromEntries(Object.entries(s.actors).map(([id,a])=>[id,{...a.vitals}]));
export const PARTY=['leon','fia','glen','lucia'];
export const NAMES={leon:'レオン',fia:'フィア',glen:'グレン',lucia:'ルシア',wolf:'蒼牙狼',wolf2:'蒼牙狼 B',boss:'巨狼'};
export function makePartyConfig(core,reference,fixture,{boss=false,multi=false,seed=17,level=5,potionCount=4}={}){
 const definitions=[['leon','job_01','blade'],['fia','job_13','double'],['glen','job_11','heavy'],['lucia','job_19','spell']];
 const actors=definitions.map(([id,job,skill])=>{const p=reference.characters.find(x=>x.id===id),j=reference.jobs.find(x=>x.id===job);return {id,side:'party',stats:core.derive({innate:p.innate,coefficientBp:j.coefficientBp,level}),skills:[skill],rules:fixture.characters[id]?.personal??[]}});
 const neutral=Object.fromEntries(core.KEYS.map(k=>[k,65])),coef=Object.fromEntries(core.KEYS.map(k=>[k,10000]));const enemy=core.derive({innate:neutral,coefficientBp:coef,level});
 const id=boss?'boss':'wolf'; actors.push({id,side:'enemy',stats:{...enemy,hp:boss?3200:700,patk:boss?170:100},skills:['claw'],ai:[{skill:'claw'}]});
 if(multi&&!boss)actors.push({id:'wolf2',side:'enemy',stats:{...enemy,hp:700,patk:100},skills:['claw'],ai:[{skill:'claw'}]});
 const attack=(kind,coefficientBp,hits=1,mp=0,reach='melee')=>({kind:'attack',components:[{kind,coefficientBp}],hits,mp,reach,target:'enemy_single',magical:kind==='magic'});
 return {seed,actors,front:[...PARTY],reserve:[],enemies:multi&&!boss?[id,'wolf2']:[id],frontLimit:4,maxRounds:30,skills:{blade:attack('physical',14800,1,12),double:attack('physical',7400,2,12),heavy:attack('physical',13200,1,12),spell:{...attack('magic',15500,1,18,'ranged'),target:multi&&!boss?'enemy_all':'enemy_single'},claw:attack('physical',10000)},items:{potion:{count:potionCount,effect:{kind:'heal',coefficientBp:0,fixed:180,target:'ally_single'}}}};
}
// Only single round submissions from complete, valid selections. Never changes engine state outside API.
export class PartySession {
 constructor(battle,config,clips,characterClips={},skillMotions={}){this.skillMotions=skillMotions;this.characterClips=characterClips;this.battle=battle;this.config=clone(config);this.clips=clips;this.state=battle.create(clone(config));this.shown=vitals(this.state);this.inventory={...this.state.inventory};this.clock=0;this.seq=this.state.eventSeq;this.events=[];this.pending=[];this.motion={};this.impacts=[];this.selected={};this.busy=false;this.round=this.state.round;this.outcome=null;this.history=[]}
 get active(){return this.state.front.filter(id=>this.state.actors[id].vitals.hp>0)}
 legal(id){return !this.busy&&this.state.phase==='planning'&&this.active.includes(id)?this.battle.legalCommands(this.state,id):[]}
 select(id,skill,target=null){const cmd=this.legal(id).find(c=>c.skill===skill&&(target?c.target?.mode==='actor'&&c.target.id===target:c.target===null));if(!cmd)throw Error('選択できない行動');if(Object.hasOwn(this.state.inventory,skill)){const used=Object.entries(this.selected).filter(([k,c])=>k!==id&&c.skill===skill).length;if(used>=this.state.inventory[skill])throw Error('アイテムの残数が不足しています')}this.selected[id]=cmd;return cmd}
 get complete(){return !this.busy&&this.state.phase==='planning'&&this.active.length>0&&this.active.every(id=>this.selected[id])}
 submit(){if(!this.complete)throw Error('全員の行動を選択してください');const commands=this.active.map(id=>this.selected[id]);const next=this.battle.submit(this.state,commands);this.history.push(clone(commands));this.selected={};this.busy=true;this.install(next)}
 install(next){const {events,lost}=this.battle.eventsSince(next,this.seq);if(lost||events.length!==next.eventSeq-this.seq||events.some((e,i)=>e.seq!==this.seq+i+1))throw Error('event gap');this.state=next;this.pending=[];let t=this.clock,end=t,contact=t,owner=null,markIndex=0,hitInterval=95,statusCue=false;const queue=(at,type,data)=>this.pending.push({at,type,data});
  for(const e of events){
   if(e.type==='action'||e.type==='reaction'){
    t=Math.max(t,end);owner=e.actor;markIndex=0;contact=t;hitInterval=95;statusCue=false;
    const skill=next.catalog[e.skill];
    const kind=e.type==='action'?skill?.kind:['counter','followup','follow_up'].includes(e.kind)?'attack':null;
    const clip=kind==='attack'?'attack':kind==='guard'||kind==='cover'?'guard':kind&& !['wait','swap'].includes(kind)?'cast':null;
    if(clip){
     let duration=clip==='attack'?760:clip==='cast'?880:520,mark=clip==='attack'?360:clip==='cast'?420:240;
     if(next.actors[owner]?.side!=='party'){duration=520;mark=240}
     if(owner==='leon'&&this.clips[clip]){
      duration=this.clips[clip].reduce((sum,f)=>sum+f.ms,0);
      mark=0;
      for(const f of this.clips[clip]){if(f.contact)break;mark+=f.ms}
      if(mark===duration)mark=Math.floor(duration*.55);
     }
     const timing=e.type==='action'&&Object.hasOwn(this.skillMotions,e.skill)?this.skillMotions[e.skill]:null;
     if(timing){statusCue=timing.statusCue===true;duration=timing.duration;mark=timing.contact;hitInterval=timing.hitInterval??95}
     queue(t,'motion',{
      id:owner,clip,duration,contact:mark,
      strikeCount:timing?.hitInterval?skill.hits:owner==='fia'&&e.skill==='double'?2:1,
      ...(timing?.hitInterval?{hitInterval}:{}),
      ...(timing?.pose?{pose:timing.pose}:{}),
      reach:skill?.reach??'melee',targets:e.targets??[],
      ...(timing?.projectile?{projectile:timing.projectile,launch:timing.launch}:{}),
      ...(this.characterClips[owner]&&e.type==='action'&&skill?.magical?{magic:true}:{}),
     });
     end=t+duration;contact=t+mark;
    }
   }
   if(e.type==='hit'){t=Math.max(t,contact+markIndex*hitInterval);markIndex++;queue(t,'impact',e);if(e.landed&&(e.hpDamage||e.shieldDamage)&&e.target!==owner){const d=e.target==='leon'?this.clips.hit.reduce((s,f)=>s+f.ms,0):330;queue(t,'motion',{id:e.target,clip:'hit',duration:d});end=Math.max(end,t+d)}else end=Math.max(end,t+330)}else if(['heal','barrier','revive','mp_restored'].includes(e.type)){t=Math.max(t,contact);if(['heal','barrier','mp_restored'].includes(e.type)&&e.effective>0){queue(t,'impact',e);end=Math.max(end,t+330)}}
   if(statusCue&&e.type==='status_applied'&&e.source===owner){t=Math.max(t,contact);queue(t,'impact',e);end=Math.max(end,t+460)}
   if(e.type==='revive'&&(['leon','fia'].includes(e.target)||this.characterClips[e.target]?.revive?.length)){const frames=e.target==='leon'?this.clips.revive:this.characterClips[e.target]?.revive;const duration=frames?.reduce((n,f)=>n+f.ms,0)??720;queue(t,'motion',{id:e.target,clip:'revive',duration});end=Math.max(end,t+duration)}
   if(e.type==='battle_end'&&e.outcome==='win'){t=Math.max(t,end);for(const id of next.front)if(next.actors[id]?.vitals.hp>0){const duration=id==='leon'?this.clips.victory.reduce((n,f)=>n+f.ms,0):900;queue(t,'motion',{id,clip:'victory',duration});end=Math.max(end,t+duration)}}
   if(e.type==='knockout'){t=Math.max(t,end);const d=e.target==='leon'?this.clips.knockout.reduce((s,f)=>s+f.ms,0):650;queue(t,'motion',{id:e.target,clip:'knockout',duration:d});end=t+d}queue(t,'event',e);
  }queue(Math.max(t,end,this.clock+1),'settle',{vitals:vitals(next),round:next.round,outcome:next.outcome,inventory:{...next.inventory}});this.pending.sort((a,b)=>a.at-b.at)
 }
 apply(c){const d=c.data;if(c.type==='motion'){this.motion[d.id]={...d,start:c.at};return}if(c.type==='impact'){this.impacts.push({...d,time:c.at});return}if(c.type==='settle'){this.shown=d.vitals;this.round=d.round;this.outcome=d.outcome;this.inventory=d.inventory;return}const e=d;if(e.seq!==++this.seq)throw Error('visual seq');this.events.push(e);let a=this.shown[e.actor],v=this.shown[e.target];if(e.type==='action'&&a){a.mp-=e.mpSpent;a.spCenti-=e.spSpentCenti}if(['hit','dot'].includes(e.type)&&v){v.hp=e.hp;v.shield=Math.max(0,v.shield-(e.shieldDamage??0))}if(e.type==='knockout'&&v){v.hp=0;v.shield=0};if(e.type==='revive'&&v)v.hp=e.hp;if(e.type==='barrier'&&v)v.shield+=e.effective;if(e.type==='heal'&&v)v.hp=Math.min(v.hpMax,v.hp+e.effective);if(e.type==='mp_restored'&&v)v.mp=Math.min(v.mpMax,v.mp+e.effective);if(e.type==='sp_gain'&&a)a.spCenti=Math.min(10000,a.spCenti+e.amount);if(e.type==='item_consumed')this.inventory[e.item]=e.remaining;if(e.type==='round_start')this.round=e.round}
 advance(ms){if(!Number.isFinite(ms)||ms<0)throw Error('invalid dt');const until=this.clock+ms;let count=0;while(this.busy){if(++count>30000)throw Error('timeline runaway');if(this.pending.length&&this.pending[0].at<=until){const c=this.pending.shift();this.clock=c.at;this.apply(c);continue}if(this.pending.length)break;if(this.state.phase==='resolving'){this.install(this.battle.step(this.state));continue}this.busy=false;break}this.clock=until;this.impacts=this.impacts.filter(e=>until-e.time<650);return this.view()}
 view(){return {vitals:clone(this.shown),round:this.round,outcome:this.outcome,busy:this.busy,clock:this.clock,motion:clone(this.motion),impacts:clone(this.impacts),inventory:{...this.inventory},selected:clone(this.selected),active:[...this.active],complete:this.complete,enemy:this.config.enemies[0],enemies:[...this.state.enemies],events:this.events.slice(-6)}}
}
