/* Aggregate readouts only. All links use reported clocks and exact keys. */
(() => {
'use strict';
const axes = {defense:'Host defense',injury:'Injury restraint',myeloma:'Myeloma control',innate:'Macrophage response',adaptive:'Adaptive immunity'};
const dims = {setting:'Myeloma setting',infection:'Infection class',strategy:'Intervention class',pathway:'Host pathway',compartment:'Compartment',origin:'Macrophage origin',mm_therapy:'Myeloma treatment',infection_detail:'Infection detail',host_node:'Host signaling node',contrast:'Comparison',day:'Day',study:'Study'};
const id = (...v)=>JSON.stringify(v);
const sid = r=>id(r.study,r.cohort,r.contrast);
const tid = r=>id(r.study,r.cohort,r.contrast,r.day);
const endpoint = r=>id(r.endpoint,r.direction,r.type);
const gid = r=>id(r.axis,r.endpoint,r.direction,r.type,r.day,r.setting,r.compartment,r.origin,r.infection,r.strategy,r.pathway,r.contrast,r.mm_therapy||'',r.infection_detail||'',r.host_node||'');
function group(rows,fn){
  const map=new Map();
  for(const r of rows){const k=fn(r); if(!map.has(k))map.set(k,[]); map.get(k).push(r)}
  return map;
}
const dir=r=>!r?'missing':r.fx.lo>0?'positive':r.fx.hi<0?'negative':'uncertain';
function frames(rows,picks){
  return [...group(rows,tid)].map(([key,rr])=>{
    const f={key,series:sid(rr[0]),r:rr[0],rr,selected:{},ambiguous:[]};
    for(const a of Object.keys(axes)){
      const list=rr.filter(r=>r.axis===a);
      if(picks[a])f.selected[a]=list.find(r=>endpoint(r)===picks[a]);
      else if(list.length===1)f.selected[a]=list[0];
      else if(list.length>1)f.ambiguous.push(a);
    }
    f.complete=['defense','injury','myeloma'].every(a=>f.selected[a]);
    return f;
  }).sort((a,b)=>a.r.day-b.r.day||a.r.study.localeCompare(b.r.study,'en',{numeric:true}));
}
function subset(rows,filters,skip){
  return rows.filter(r=>Object.keys(dims).every(k=>k===skip||!filters[k]||String(r[k])===filters[k]));
}
function pairs(fs,x,y){
  return fs.filter(f=>f.selected[x]&&f.selected[y]);
}
function compatible(rows){
  return [...group(rows,gid)].map(([key,list])=>{
    const distinct=group(list,r=>r.study.normalize("NFKC").trim().toLowerCase()).size,duplicate=distinct!==list.length;
    const descriptive=list[0].type==='paired';
    const pool=list.length>=2&&!duplicate&&!descriptive ? MRStats.pool(list.map(r=>({...r.fx,study:r.study}))) : null;
    return {key,list,distinct,duplicate,descriptive,pool};
  }).sort((a,b)=>Number(!!b.pool)-Number(!!a.pool)||b.distinct-a.distinct||a.list[0].day-b.list[0].day);
}
function omission(c){
  if(!c?.pool || c.list.length<3||c.list.length>120)return [];
  return c.list.map((r,i)=>({study:r.study,...MRStats.pool(c.list.filter((_,j)=>j!==i).map(t=>({...t.fx,study:t.study})))}));
}
function synthetic(){
  const list=[];
  const ctx=[
    ['Newly diagnosed','Bone marrow','Resident','bacterial','Host-directed therapy','Phagosome maturation','A'],
    ['Relapsed / refractory','Bone marrow','Recruited','fungal','Macrophage-targeted delivery','Immunometabolism','B'],
    ['After autologous transplant','Bone marrow','Recruited','parasitic','Cell engineering','Antigen presentation','C'],
    ['After BCMA-directed therapy','Bone marrow','Resident','fungal','Host-directed therapy','Phagosome maturation','D'],
    ['Relapsed / refractory','Blood-derived','Monocyte-derived','bacterial','Macrophage-targeted delivery','Antigen presentation','E'],
    ['After autologous transplant','Bone marrow','Recruited','fungal','Cell engineering','Immunometabolism','F']
  ];
  let s=162013;const rand=()=>((s=(s*16807)%2147483647)/2147483647);
  const codes=['defense','injury','myeloma','innate','adaptive'];
  const labels=['Intracellular infection control score','Inflammatory injury score','Clonal plasma cell fraction','Macrophage functional score','Antigen-specific response score'];
  for(let i=0;i<18;i++){
    const j=i%6;
    const [setting,compartment,origin,infection,strategy,pathway,tag]=ctx[j];
    const offset=rand()*.8-.4;
    const n=32+Math.floor(rand()*45);
    for(const [u,day] of [7,28,84].entries()){
      for(const [k,axis] of codes.entries()){
        if((i===5&&day===84)||(k===2&&i%5===4&&u<2)||(k===4&&u===0)||(i%7===3&&k===1&&u===1)||(i%4===2&&k===0&&u===2))continue;
        const binary=j===5&&k===0, rev=k===2||k===1;
        const shift=[.23+u*.13+(j===1?-.8:0),.37+u*.06-(j===4?.96:0),.33-(j===2?.95:0)-u*.03,.74-u*.26,.32*u][k]+offset*.65+rand()*.84-.42;
        const n1=n-u*2,n0=n+3-u*2;
        const vals=binary ? {events0:Math.round(.45*n0),events1:Math.round((.45+shift*.24)*n1)} :
          {mean0:50,mean1:(50+(rev?-1:1)*10*shift).toFixed(2),sd0:(8+rand()*4).toFixed(2),sd1:(8+rand()*4).toFixed(2)};
        list.push({study:'SIM-'+String(i+1).padStart(2,'0'),cohort:'MM-'+tag,setting,compartment,origin,infection,strategy,pathway,contrast:'Simulated '+tag+' vs reference',day,axis,endpoint:binary?'Infection control event':labels[k],direction:rev?'lower':'higher',type:binary?'binary':'continuous',n1,n0,...vals,mm_therapy:'Treatment context '+tag,infection_detail:'Simulated context '+tag,host_node:'Reported marker '+tag,source:'Synthetic demonstration • no patient observations'});
      }
    }
  }
  return list;
}
function timing(fs){
 return [...group(fs,f=>f.series)].map(([series,list])=>{
  const clock=[...list].sort((a,b)=>a.r.day-b.r.day);
  const start=k=>clock.find(f=>f.selected[k])?.r.day??null;
  const innate=start('innate'),adaptive=start('adaptive');
  const lag=innate===null||adaptive===null?null:adaptive-innate;
  const firstTriad=clock.find(f=>f.complete)?.r.day??null;
  const joint=clock.filter(f=>f.complete&&f.selected.innate&&f.selected.adaptive).length;
  return {...clock[0].r,series,innate,adaptive,lag,firstTriad,joint,days:clock.length};
 });
}
function concordance(fs,which='last'){
 const list=[];
 for(const [series,days] of group(fs,f=>f.series)){
  const complete=days.filter(f=>f.complete).sort((a,b)=>a.r.day-b.r.day);
  const f=which==='first'?complete[0]:complete.at(-1);
  const row={study:days[0].r.study,cohort:days[0].r.cohort,contrast:days[0].r.contrast,setting:days[0].r.setting,series,day:f?.r.day??'',key:f?.key??'',complete_days:complete.length};
  row.status='No complete day';
  if(f){
   const ds=['defense','injury','myeloma'].map(a=>{row[a]=dir(f.selected[a]);return row[a]});
   row.status=ds.includes('positive')&&ds.includes('negative')?'Opposing intervals':
    ds.includes('uncertain')?'Unresolved':ds[0]==='positive'?'All above zero':'All below zero';
  }
  list.push(row);
 }
 return list;
}
function decisions(all,retained){
 const baseline=compatible(all),kept=new Map(retained.map(c=>[c.key,c])),result=[];
 for(const c of baseline){
  const next=kept.get(c.key);
  if(c.list.length===next?.list.length)continue;
  const base=c.list[0];
  const status=t=>!t?'No retained data':t.descriptive?'Paired summary':t.duplicate?'Repeated study':!t.pool?'Single study':'Estimated';
  result.push({...base,metric:base.fx.metric,from:status(c),to:status(next),before_k:c.distinct,after_k:next?.distinct||0,before:c.pool?.est,before_lo:c.pool?.lo,before_hi:c.pool?.hi,after:next?.pool?.est,after_lo:next?.pool?.lo,after_hi:next?.pool?.hi,shift:c.pool&&next?.pool?next.pool.est-c.pool.est:null,key:c.key});
 }
 return result;
}
globalThis.MR={timing,concordance,decisions,axes,dims,id,sid,tid,endpoint,gid,group,dir,frames,subset,pairs,compatible,omission,synthetic};
})();
