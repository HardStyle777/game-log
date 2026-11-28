// Real Chromium, checked-out game served locally.
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(process.env.PLAYWRIGHT_REQUIRE_FROM||import.meta.url),{chromium}=require('playwright');
const root=resolve('fantasy-rpg'),mime={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{try{const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!path.startsWith(root+sep))throw Error('path');await stat(path);res.setHeader('Content-Type',mime[extname(path)]||'application/octet-stream');res.end(await readFile(path))}catch{res.statusCode=404;res.end('not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
let browser;
try {
 browser=await chromium.launch({headless:true,...(process.env.CHROME_EXECUTABLE ? {executablePath:process.env.CHROME_EXECUTABLE} : {channel:process.env.CHROME_CHANNEL||'chrome'}),args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 let checks=0;
 const ok=(value,message)=>{checks++;if(!value)throw Error(message);};
 const ready=()=>page.waitForFunction(()=>window.__field?.ready&&window.__field.frames>2);
 const gear={main:'ash',offhand:'pine',head:'olive',body:'oak',feet:'pineboots',accessory:'leaf'};
 const saved=()=>page.evaluate(value=>Object.entries(value).every(([slot,id])=>window.__field.altoAppearance[slot]===id),gear);
 const sample=selector=>page.locator(selector).evaluate(canvas=>canvas.toDataURL());
 await page.goto(url+'/field-r70.html');await ready();
 ok((await page.locator('#rosterOpen').textContent()).includes('ルシア'),'existing roster selected by default');
 for(let index=0;index<5;index++)await page.locator('#fieldActor').click();
 ok(await page.evaluate(()=>window.__field.actor==='alto'&&window.__field.frame.asset==='alto'),'Alto exploration');
 await page.locator('#gearOpen').click();
 ok(await page.locator('#gearCharacter').inputValue()==='alto','Alto appearance opens with the field actor');
 for(const [slot,option] of Object.entries(gear))await page.locator('#alto-'+slot).selectOption(option);
 const pose=page.locator('#gearPose');
 await pose.selectOption('guard');const before=await sample('#gearBattle');
 await page.locator('#gearNext').click();ok(await sample('#gearBattle')!==before,'archer guarding pose');
 await pose.selectOption('revive');const rising=new Set([await sample('#gearBattle')]);
 for(let i=0;i<3;i++){await page.locator('#gearNext').click();rising.add(await sample('#gearBattle'));}
 ok(rising.size===4,'down, kneel, rise, stand in the preview');
 await page.locator('#gearExploreMode').selectOption('run');await page.locator('#gearExploreDir').selectOption('2');
 const running=new Set();for(let i=0;i<9;i++){running.add(await sample('#gearPreview'));await page.waitForTimeout(90);}
 ok(running.size>=3,'three frames in the rear running loop');
 await page.locator('#gearApply').click();ok(await saved(),'all six settings applied');
 await page.locator('#rosterOpen').click();
 await page.locator('#rosterChoice').selectOption('alto');
 await page.locator('#rosterForm button[type="submit"]').click();
 ok((await page.locator('#rosterOpen').textContent()).includes('アルト'),'Alto assigned');
 if(process.env.GEAR_REVIEW_DIR)await page.screenshot({path:process.env.GEAR_REVIEW_DIR+'/r70-alto-field.png'});
 for(const [width,height] of [[320,640],[430,932]]){
  await page.setViewportSize({width,height});
  ok(await page.evaluate(()=>document.documentElement.scrollWidth===document.documentElement.clientWidth),`field fits ${width}px`);
 }
 await page.setViewportSize({width:390,height:844});
 await page.locator('#run').click();
 const expectedBattle=page.waitForURL('**/battle-r70.html?*token=*',{timeout:20000});
 await page.keyboard.down('ArrowDown');await expectedBattle;await page.keyboard.up('ArrowDown');
 await page.waitForFunction(()=>window.__r12?.live&&window.__r12.frames>1);
 ok(new URL(page.url()).searchParams.get('from')==='field','real encounter from exploration');
 ok(await page.locator('#member-alto img').evaluate(image=>image.complete&&image.naturalWidth===256&&image.src.endsWith('/r70/alto-portrait.png')),'dedicated portrait loaded');
 ok(await page.locator('#party .member').count()===4&&await page.locator('#member-lucia').count()===0,'four front slots with Alto');
 const targets=page.locator('#fieldTargets [data-target="wolf"]');
 const skill=choice=>page.locator(`[data-action="${choice}"]`).click();
 async function round(altoAction,other='basic'){
  await page.locator('#member-alto').click();
  if(altoAction==='tech')ok(await page.locator('#techLabel').textContent()==='狙い撃ち','aimed shot label');
  if(altoAction==='basic')ok(await page.locator('#basicLabel').textContent()==='射撃','basic bow label');
  await skill(altoAction);
  if(altoAction!=='guard'){
   await targets.dblclick({delay:45});
   const id=altoAction==='tech'?'aimed_shot':'bow_shot';
   ok(await page.evaluate(skill=>window.__r12.view.selected.alto.skill===skill,id),'bow skill selected');
  }
  for(const actor of ['leon','fia','glen']){
   if(!await page.evaluate(id=>window.__r12.view.active.includes(id),actor))continue;
   await page.locator('#member-'+actor).click();await skill(other);
   if(other==='basic')await targets.dblclick({delay:45});
  }
  ok(await page.evaluate(()=>window.__r12.view.complete&&!window.__r12.planningInputOpen),'confirmed round locks inputs');
  await page.locator('#submit').click();
 }
 const skip=async()=>{
  if(await page.locator('#skip').isVisible())await page.locator('#skip').click();
  await page.waitForFunction(()=>!window.__r12.view.busy);
 };
 await round('guard','guard');
 await page.waitForFunction(()=>window.__r12.poses.alto.clip==='guard'&&window.__r12.poses.alto.frame.x===240&&window.__r12.poses.alto.frame.y===216,{},{timeout:10000});
 await skip();
 const initialMP=await page.evaluate(()=>window.__r12.view.vitals.alto.mp);
 let landed=0,launchTimes={};
 for(const [action,style] of [['basic','arrow'],['tech','aimed-arrow']]){
  const initialHp=await page.evaluate(()=>window.__r12.view.vitals.wolf.hp);
  await round(action,'guard');
  await page.waitForFunction(expected=>{
   const api=window.__r12,v=api.view,m=v.motion.alto,p=api.poses.alto;
   return m?.projectile===expected&&p.clip==='attack'&&p.frame.x===480&&v.clock-m.start<m.launch;
  },style,{timeout:10000});
  const launch=await page.waitForFunction(({style,initialHp})=>{
   const api=window.__r12,v=api.view,m=v.motion.alto,p=api.poses.alto;
   return api.projectile?.progress>0&&api.projectile.progress<1&&m.projectile===style&&p.frame.x===720&&v.vitals.wolf.hp===initialHp&&m.launch;
  },{style,initialHp},{timeout:10000});
  launchTimes[style]=await launch.jsonValue();
  if(action==='tech'&&process.env.GEAR_REVIEW_DIR)await page.screenshot({path:process.env.GEAR_REVIEW_DIR+'/r70-alto-flight.png'});
  const receipt=await page.waitForFunction(()=>{
   const v=window.__r12.view,m=v.motion.alto;
   return v.impacts.find(e=>e.type==='hit'&&e.source==='alto'&&e.target==='wolf'&&e.time===m.start+m.contact);
  },{},{timeout:10000});
  const hit=await receipt.jsonValue();
  if(hit.landed&&hit.hpDamage>0)landed++;
  ok(hit.hp===initialHp-hit.hpDamage,'engine reports HP at the registered arrow contact');
  await skip();
 }
 ok(launchTimes['aimed-arrow']>launchTimes.arrow,'aimed shot has longer draw');
 ok(landed>0,'at least one live arrow inflicted damage');
 ok(await page.evaluate(value=>window.__r12.view.vitals.alto.mp===value-12,initialMP),'only aimed shot consumes MP');
 for(let i=0;i<15&&!await page.evaluate(()=>window.__r12.view.outcome);i++){
  await round('basic');if(await page.locator('#skip').isVisible())await page.locator('#skip').click();
  await page.waitForFunction(()=>!window.__r12.view.busy);
 }
 ok(await page.evaluate(()=>window.__r12.view.outcome==='win'),'victory');
 const victories=new Set();for(let i=0;i<14;i++){
  const value=await page.evaluate(()=>window.__r12.poses.alto);ok(value.clip==='victory','victory remains on screen');victories.add(value.frame.x);await page.waitForTimeout(95);
 }
 ok(victories.size===2,'both victory poses played');
 await Promise.all([page.waitForURL('**/field-r70.html'),page.locator('#fieldReturn').click()]);await ready();
 ok(await saved()&&await page.evaluate(()=>window.__field.actor==='alto'&&window.__field.state.cleared.includes('wolf')),'Alto and equipment persist on return');
 await page.reload();await ready();ok(await saved(),'Alto equipment persists on reload');
 ok((await page.locator('#money').textContent()).trim()==='130 G','reward credited once');
 await page.locator('#rosterOpen').click();
 await page.locator('#rosterChoice').selectOption('lucia');
 await page.locator('#rosterForm button[type="submit"]').click();
 await page.goto(url+'/battle-r70.html?encounter=boss');
 await page.waitForFunction(()=>window.__r12?.live&&window.__r12.frames>1);
 ok(await page.locator('#member-lucia').count()===1&&await page.locator('#member-alto').count()===0,'switching back restores Lucia');
 await page.goto(url+'/battle-r70.html?member=cecilia');
 await page.waitForFunction(()=>window.__r12?.live&&window.__r12.frames>1);
 ok(await page.locator('#member-cecilia').count()===1,'Cecilia remains a selectable candidate');
 await page.goto(url+'/battle-r70.html?encounter=boss&member=alto');
 await page.waitForFunction(()=>window.__r12?.live&&window.__r12.frames>1);
 ok(await page.locator('#member-alto').count()===1&&await page.locator('#enemyName').textContent()==='巨狼','direct boss preview with Alto');
 for(const [width,height] of [[320,640],[430,932]]){
  await page.setViewportSize({width,height});
  ok(await page.evaluate(()=>document.documentElement.scrollWidth===document.documentElement.clientWidth),`battle fits ${width}px`);
 }
 await page.goto(url+'/review-equipment-r70.html');await page.locator('#status').waitFor({state:'hidden'});
 ok(await page.locator('#actor').inputValue()==='alto','Alto starts in comparison');
 ok(await page.locator('#gear option').count()===7,'six individually selectable gear appearances');
 await page.locator('#actor').selectOption('fia');await page.locator('#gear').selectOption('offhand');
 await page.locator('#actor').selectOption('leon');await page.locator('#gear').selectOption('accessory');
 await page.locator('#actor').selectOption('glen');
 await page.locator('#actor').selectOption('lucia');
 await page.locator('#actor').selectOption('cecilia');
 await page.locator('#actor').selectOption('alto');await page.locator('#pose').selectOption('attack');
 for(const [width,height] of [[320,640],[430,932]]){
  await page.setViewportSize({width,height});
  ok(await page.evaluate(()=>document.documentElement.scrollWidth===document.documentElement.clientWidth),`comparison fits ${width}px`);
 }
 if(process.env.GEAR_REVIEW_DIR)await page.screenshot({path:process.env.GEAR_REVIEW_DIR+'/r70-alto-comparison.png'});
 ok(errors.length===0,'browser errors: '+errors.join(','));
 console.log(JSON.stringify({uiChecks:checks, failures:0}));
 const result=await page.evaluate(async()=>await (await import('./test-r70-alto-browser.js')).verifyAlto());
 console.log(JSON.stringify(result));
} finally {await browser?.close();await new Promise(r=>server.close(r));}
