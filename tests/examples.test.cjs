'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
for(const mod of ['stats','data','model'])require('../src/'+mod+'.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..','Validation',file),'utf8').replace(/^\uFEFF/,'');
const near=(x,y,eps=1e-11)=>assert.ok(Math.abs(x-y)<eps,String(x)+' differs from '+String(y));
test('Figure 2: MM-D, day 28 host-defense score, full and deletion fits',()=>{
 const rows=MRData.parse(MRData.csv(MR.synthetic())).rows;
 const c=MR.compatible(rows).find(g=>{const r=g.list[0];return r.day===28&&r.axis==='defense'&&r.cohort==='MM-D'});
 assert.equal(c.pool.k,3);
 near(c.pool.est,0.59994065349);near(c.pool.lo,0.12424964033);near(c.pool.hi,1.07563166665);
 const reduced=MR.omission(c);
 assert.deepEqual(reduced.map(x=>x.study),['SIM-04','SIM-10','SIM-16']);
 for(const e of reduced)assert.ok(e.est>0 && e.lo<0 && e.hi>0);
 for(const [i,expected] of [0.65188781087,0.49729435637,0.60799851027].entries())near(reduced[i].est,expected);
});
test('Published aggregate summaries agree with 43 independent reference values',()=>{
 const rows=['GSE122160-macrophage.csv','MM-monocyte.csv'].flatMap(name=>{
  const parsed=MRData.parse(read(name));assert.deepEqual(parsed.issues,[]);return parsed.rows;
 });
 assert.equal(rows.length,4);
 assert.equal(MR.compatible(rows).filter(c=>c.pool).length,0);
 const list=read('Browser-vs-SciPy.csv').trim().split(/\r?\n/).slice(1);
 // The reference export uses six fields without embedded delimiters.
 assert.equal(list.length,43);
 for(const line of list){
  const parts=line.split(',');assert.equal(parts.length,6);
  const [study,contrast,field,browser,ref]=parts;
  const record=rows.find(r=>r.study===study&&r.contrast===contrast);
  assert.ok(record);near(Number(record.fx[field]??record[field]),Number(ref));near(Number(browser),Number(ref));
 }
});
