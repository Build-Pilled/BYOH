import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';import{join}from'node:path';
import {cliOk,firstEngine,mockBot,saveJson,until,windowStep,writeTeam}from'./lib.mjs';
const move={id:'team-map-drag-membership-persists',title:'team-map R1, R3, R5: pointer-drag a non-lead between teams; source removes and target adds once, persisted membership survives reload',run:async kit=>{
 const ev={commands:[],steps:{}};try{for(const bot of ['otlead','otmember','otother'])await mockBot(kit,bot,firstEngine(kit),ev.commands);writeTeam(kit,'otsource','otlead',['otmember']);writeTeam(kit,'ottarget','otother',[]);await cliOk(kit,['validate'],ev.commands);
 const file=id=>readFileSync(join(kit.home,'teams',id+'.toml'),'utf8');const before={source:file('otsource'),target:file('ottarget')};
 const roster=async id=>{const r=await kit.api('GET','/bots');assert.equal(r.status,200);return r.json.bots.find(b=>b.id===id).roster;};
 await windowStep(kit,ev,'team-map-drag-membership-persists',async w=>{
  if(!(await w.read('button','Tools')).states.expanded)await w.click('button','Tools');await w.click('button','Team map',{in:{role:'region',name:'Tools'}});await w.waitFor('region','Team map');
  await w.drag({role:'button',name:'Open bot otmember',in:{role:'group',name:'Team otsource'}},{role:'group',name:'Team ottarget'});
  await until('source membership removed',async()=>!(await roster('otlead')).includes('otmember'));
  ev.steps.source=file('otsource');ev.steps.target=file('ottarget');assert.ok((await roster('otother')).includes('otmember'),'drag into target column must not unteam the member');
  assert.equal((await roster('otother')).filter(id=>id==='otmember').length,1);assert.notEqual(file('otsource'),before.source);assert.notEqual(file('ottarget'),before.target);
  const origin=await w.eval('performance.timeOrigin');await w.eval('location.reload()');await until('new team-map document',async()=>(await w.eval('performance.timeOrigin'))!==origin);await w.waitFor('region','Team map');
  await w.read('button','Open bot otmember',{in:{role:'group',name:'Team ottarget'}});ev.steps.source=file('otsource');ev.steps.target=file('ottarget');
 });}finally{saveJson(kit,'team-map-drag-membership-persists',ev);}
}};export default{section:'team-map',cases:[move]};
