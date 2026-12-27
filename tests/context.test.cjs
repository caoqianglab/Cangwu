'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
for(const name of ['stats','data','model'])require('../src/'+name+'.js');
const fixture=MR.synthetic()[0];
const parse=rows=>MRData.parse(MRData.csv(rows));
test('The optional myeloma, infection and host annotations can be absent or fully specified',()=>{
 const version1=MRData.fields.slice(0,-4);
 const {rows,issues}=MRData.parse(MRData.csv([fixture],version1));
 assert.deepEqual(issues,[]);
 assert.deepEqual([rows[0].mm_therapy,rows[0].infection_detail,rows[0].host_node],['','','']);
 const imported=parse([fixture]).rows[0];
 assert.notEqual(MR.gid(imported),MR.gid(rows[0]));
});
test('Changing a context label cannot silently link immune tracks',()=>{
 for(const field of ['mm_therapy','infection_detail','host_node']){
   const {issues}=parse([fixture,{...fixture,day:21,[field]:'Second condition'}]);
   assert.equal(issues.length,1);assert.equal(issues[0].field,field);
 }
});
test('Earliest sample day is not inferred from later effects and missing data stay absent',()=>{
 const reading=(day,axis)=>({...fixture,day,axis});
 const {rows}=parse([reading(28,'innate'),reading(0,'adaptive'),reading(1,'innate'),reading(0,'defense')]);
 const [timing]=MR.timing(MR.frames(rows,{}));
 assert.equal(timing.innate,1);assert.equal(timing.adaptive,0);assert.equal(timing.lag,-1);
 assert.equal(timing.firstTriad,null);assert.equal(timing.joint,0);
 const [subset]=MR.timing(MR.frames(rows.filter(r=>r.day===28),{}));
 assert.equal(subset.adaptive,null);assert.equal(subset.lag,null);
});
test('Matched time coverage and joint complete days use the selected definitions only',()=>{
 const {rows}=parse(MR.synthetic()),picks=Object.fromEntries(Object.keys(MR.axes).map(k=>[k,MR.endpoint(rows.find(r=>r.axis===k))]));
 const timing=MR.timing(MR.frames(rows,picks));
 assert.equal(timing.length,18);assert.equal(timing.reduce((n,r)=>n+r.joint,0),21);
 assert.equal(timing[0].firstTriad,7);
 assert.equal(timing[0].lag,21);
});
