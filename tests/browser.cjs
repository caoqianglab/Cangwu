'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
process.chdir(path.join(__dirname,'..'));
const uri=pathToFileURL(path.resolve('Cangwu.html')).href;
const folder='tests/results';fs.mkdirSync(folder,{recursive:true});
const output={};
async function test(channel) {
 const browser=await chromium.launch({headless:true,channel});
 const errors=[],requests=[];
 const context=await browser.newContext({viewport:{width:1366,height:768},offline:true,acceptDownloads:true});
 const p=await context.newPage();
 p.setDefaultTimeout(4500);
 p.on('pageerror',err=>errors.push(err.message));
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,230))});
 p.on('request',r=>{if(r.url().startsWith('http'))requests.push(r.url().split(':')[0])});
 const $=a=>p.locator(a),act=k=>'[data-act="'+k+'"]',press=async(k,root='')=>$(root+' '+act(k)).first().click();
 const tab=k=>$('#dock [data-val="'+k+'"]').click();
 const sel=(name,val)=>$('[data-select="'+name+'"]').selectOption(val);
 const read=selector=>$(selector).first().innerText();
 const get=async(k,path)=>{const [d]=await Promise.all([p.waitForEvent('download'),press(k)]);if(path)await d.saveAs(path);return fs.readFileSync(await d.path(),'utf8')};
 const title=()=>read('h1');
 const heading=()=>read('.heading .kicker');
 let visits=0;
 try{
  await p.goto(uri);assert.equal(await $('#dock').isVisible(),false);assert.equal(await $('main .plot').count(),0);
  await press('guide');await press('format','dialog');assert.ok((await read('dialog')).includes('events1'));await press('close','dialog .line');
  assert.match(await get('template'),/study,cohort,setting/);
  await press('demo');assert.match(await heading(),/234/);assert.equal(await $('.graph .plot [data-frame]').count(),39);
  await sel('x','injury');assert.equal(await $('[data-select="y"]').inputValue(),'defense');
  await sel('x','defense');await sel('focus',{index:4});assert.equal(await $('[data-select=focus]').evaluate(s=>s.selectedIndex),4);
  await press('inspect');assert.match(await read('dialog'),/Reference/);await press('group');
  assert.equal(await title(),'Study synthesis');assert.ok(await $('.forest').isVisible());
  await tab('course');await sel('series',{label:'SIM-04 / MM-D / Simulated D vs reference'});await sel('focus',{index:1});const selectedDay=await $('[data-select=focus]').inputValue();
  await tab('plane');assert.equal(await $('[data-select=focus]').inputValue(),selectedDay);assert.equal(await $('.plot [aria-pressed=true]').count(),0);
  await press('export');assert.match(await get('report'),/no pair at the selected day/);await press('close','dialog .line');await tab('course');assert.equal(await $('[data-select=focus]').inputValue(),selectedDay);
  await tab('matrix');await sel('by','pathway');await sel('across','setting');await sel('when','first');
  await press('triad');await press('goto');assert.equal(await title(),'Immune course');
  await sel('series',{index:1});await sel('focus',{index:1});assert.equal(await read('.course-grid article:nth-child(2) h2'),'Day 28');
  await tab('matrix');await press('cell');assert.equal(await title(),'Response plane');assert.ok(await $('.chips').isVisible());await press('reset');
  await press('filter');await sel('d-infection','fungal');await sel('d-setting','After autologous transplant');await press('apply');
  assert.match(await heading(),/3 STUDIES/i);
  await press('filter');await sel('e-defense',{index:1});await press('apply');await press('reset');
  await tab('ledger');await $('#search').fill('SIM-01');const matched=await get('matches');assert.equal(matched.trim().split(/\r?\n/).length,15);assert.doesNotMatch(matched,/SIM-02/);await press('review');
  await $('#hold').check();await press('decision');assert.ok(await $('#modal').isVisible());await $('#note').fill('Synthetic QA <tag> & review');await press('decision');
  assert.match(await heading(),/220/);await tab('pool');assert.match(await read('main'),/Impact of review decisions/);
  const project=await get('save',folder+'/Roundtrip.json'),state=JSON.parse(project);assert.equal(state.held.length,1);assert.equal(state.when,'first');
  await press('export');const scoped=await get('report');assert.doesNotMatch(scoped,/SIM-01|Synthetic QA/);await get('bundle',folder+'/Analysis.zip');
  await p.reload();await $('#file').setInputFiles(folder+'/Roundtrip.json');await press('confirm');assert.equal(await title(),'Study synthesis');assert.match(await heading(),/220/);
  assert.deepEqual(JSON.parse(await get('save')),state);
  await press('held');await press('review');assert.equal(await $('#note').inputValue(),'Synthetic QA <tag> & review');await $('#hold').uncheck();await press('decision');await get('save');
  assert.match(await heading(),/234/);await sel('ledgerMode','all');await press('next');assert.match(await read('#records'),/2 \/ 8/);
  await p.reload();await press('paste');const rows=state.csv.trim().split(/\r?\n/);
  const tsv=rows.slice(0,5).join('\n').replaceAll(',','\t').replaceAll('SIM-01','A & <A>').replaceAll('Synthetic demonstration • no patient observations','Table 1');
  await $('#raw').fill(tsv);await press('validate');await press('confirm');assert.match(await heading(),/4 READOUTS/i);assert.equal(await $('.project .tag').count(),0);assert.equal(await $('main a').count(),0);
  await tab('pool');assert.match(await read('main'),/One independent study/);
  await press('review');await $('#hold').check();await $('#note').fill('Hold all');await press('decision');assert.match(await heading(),/0 READOUTS/i);
  await press('export');await get('bundle',folder+'/Empty-scope.zip');await get('save');await p.reload();
  await press('paste');await $('#raw').fill(rows.slice(0,3).concat(rows[1]).join('\n'));await press('validate');
  assert.match(await read('dialog'),/Duplicate outcome/);await press('close');assert.equal(await $('main .plot').count(),0);
  await $('#file').setInputFiles('Data/Synthetic example.csv');await press('confirm');assert.match(await heading(),/234/);
  for(const [w,height] of [[320,680],[390,844],[768,890],[820,650],[840,780],[960,640],[1024,720],[1280,720],[1366,768],[1536,864],[1920,1080]]){
   await p.setViewportSize({width:w,height});
   for(const name of ['plane','course','matrix','pool','ledger']){
    await tab(name);
    const layout=await p.evaluate(()=>{
      const q=s=>document.querySelector(s),rect=s=>q(s).getBoundingClientRect();
      const m=rect('main'),n=rect('#dock'),head=rect('#mast');
      const overflow=[...document.querySelectorAll('.paper,.heading,.project,.tools,header,nav,main,.inside,.effects,.grid2')].filter(e=>e.scrollWidth>e.clientWidth+2).map(el=>el.className||el.id);
      return {doc:document.documentElement.scrollWidth-innerWidth,navOverlap:n.top<m.bottom-.5,headerOverlap:head.bottom>m.top+.5,overflow};
    });
    assert.deepEqual(layout,{doc:0,navOverlap:false,headerOverlap:false,overflow:[]},JSON.stringify({name,w,layout}));visits++;
   }
  }
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  output[channel]={browser:browser.version(),offline:true,tests:'passed',responsiveChecks:visits,initialSelectionPairs:39,fullReadouts:234,retainedAfterOneHold:220,restored:234,requests:requests.length,errors:errors.length};
  console.log(channel,output[channel]);
 }catch(err){console.error(errors,await read('body').then(s=>s.slice(0,400)));throw err}finally{await browser.close()}
}
(async()=>{for(const c of ['chrome','msedge'])await test(c);fs.writeFileSync(folder+'/browser.json',JSON.stringify(output,null,2))})().catch(err=>{console.error(err);process.exitCode=1});
