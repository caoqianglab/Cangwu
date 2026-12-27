(() => {
'use strict';
const {h,fmt,ci,metric}=MRView,{axes,dims,sid,tid,gid,dir,group,omission}=MR;
const stamp=()=>new Date().toISOString().slice(0,10);
function download(name,content,type='text/plain'){
 const url=URL.createObjectURL(content instanceof Blob?content:new Blob([content],{type:type+';charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
const crcTable=Array.from({length:256},(_,i)=>{let n=i;for(let j=0;j<8;j++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function zip(files){
 const enc=new TextEncoder(),entries=[],directory=[];let offset=0,size=0;
 const le=(...values)=>new Uint8Array(values.flatMap(([v,n])=>Array.from({length:n},(_,j)=>(v>>>(8*j))&255)));
 for(const [name,content] of Object.entries(files)){
   const path=enc.encode(name),data=enc.encode(content);
   let crc=0xffffffff;
   for(const b of data)crc=crcTable[(crc^b)&255]^(crc>>>8);
   const body=le([20,2],[2048,2],[0,2],[0,2],[33,2],[crc^0xffffffff,4],[data.length,4],[data.length,4],[path.length,2],[0,2]);
   entries.push(le([0x04034b50,4]),body,path,data);
   directory.push(le([0x02014b50,4],[20,2]),body,le([0,10],[offset,4]),path);
   offset+=30+path.length+data.length;size+=46+path.length;
 }
 const n=Object.keys(files).length;
 return new Blob([...entries,...directory,le([0x06054b50,4],[0,4],[n,2],[n,2],[size,4],[offset,4],[0,2])],{type:'application/zip'});
}
function project(s){
 const {name,demo,filters,picks,held,notes,x,y,focus,tab,poolKey,by,across,series,when}=s;
 return JSON.stringify({schema:'Cangwu/1',name,demo,filters,picks,held,notes,x,y,focus,tab,poolKey,by,across,series,when,csv:MRData.csv(s.rows)},null,2);
}
function captioned(s,svg,headline,detail){
 const [_,w,ht]=svg.match(/viewBox="0 0 (\d+) (\d+)"/);
 const lines=[(s.demo?'SYNTHETIC  /  ':'')+headline,detail].map(str=>String(str).replace(/[\u0000-\u001f]/g,' '));
 const labels=lines.map((line,i)=>{
   const compact=MRView.short(line,Math.floor((+w-32)/8.7));
   return `<text x="16" y="${23+22*i}" font-size="15" font-weight="${i?'normal':'bold'}" ${compact.length>(w-32)/14?'textLength="'+(w-32)+'" lengthAdjust="spacingAndGlyphs"':''}>${h(compact)}</text>`
 }).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${+ht+58}" viewBox="0 0 ${w} ${+ht+58}" font-family="Times New Roman, serif"><title>${h(lines.join(' · '))}</title><rect width="100%" height="100%" fill="#fcfcfa"/>${labels}${svg.replace('<svg ','<svg y="58" ')}</svg>`;
}
function report(s,v,scoped=false){
 const keys=Object.keys(axes),tally=(n,one,many=one+'s')=>n+' '+(n===1?one:many);
 const fil=Object.entries(s.filters).filter(([k,v])=>v).map(([k,v])=>dims[k]+' = '+v).join(' • ');
 const defs=keys.map(k=>axes[k]+': '+(v.picks[k]?JSON.parse(v.picks[k]).join(' · '):'—'));
 const table=(head,rows)=>`<table><thead><tr>${head.map(x=>'<th>'+h(x)+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(x=>'<td>'+h(x)+'</td>').join('')+'</tr>').join('')}</tbody></table>`;
 const eligible=v.cs.filter(c=>c.pool);
 const summary=eligible.map(c=>{const r=c.list[0],p=c.pool;return [r.endpoint+' · '+r.direction,r.setting+' / '+r.infection+' / '+r.pathway,[r.contrast,r.compartment,r.origin,r.strategy,r.mm_therapy,r.infection_detail,r.host_node].filter(Boolean).join(' / '),r.day,p.k,metric(r.fx.metric)+' '+ci(p),fmt(p.i2,1)+'%']});
 const counts=keys.map(k=>[axes[k],v.fs.filter(f=>f.selected[k]).length,...['positive','uncertain','negative'].map(t=>v.fs.filter(f=>dir(f.selected[k])===t).length)]);
 const sel=v.pairs.find(f=>f.key===s.focus);
 const ss=group(v.fs,f=>f.series).get(s.series)||[];
 return `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>Cangwu · ${h(s.name)}</title><style>body{font:17px/1.45 "Times New Roman",serif;margin:4% auto;max-width:1100px;padding:0 4%;overflow-wrap:anywhere}h1{border-bottom:2px solid #64462e}h2{break-after:avoid}table{width:100%;border-collapse:collapse;font-size:14px;border-block:1.6px solid #000;table-layout:fixed}th{border-bottom:1px solid #000;text-align:left}td,th{padding:6px}svg{width:100%;height:auto;max-width:820px}figure,tr{break-inside:avoid}figure{margin:0}small{letter-spacing:2px} @page{margin:16mm}</style><body><small>CANGWU 1.1  /  ${stamp()}  /  ${s.demo?'SYNTHETIC DEMONSTRATION':'IMPORTED SUMMARY DATA'}</small><h1>${h(s.name)}</h1><p>${h(fil||'All contexts')} · ${scoped?'Retained results only':s.held.length+' comparisons held out in the project.'}</p>
 <h2>Co-reported outcomes</h2><p>${tally(v.rows.length,'readout')} from ${tally(group(v.rows,r=>r.study).size,'study','studies')}. ${tally(v.fs.length,'study–cohort–comparison day')} · ${tally(v.fs.filter(f=>f.complete).length,'complete defense, injury and myeloma triad')}. Repeated days count separately.</p>
 <p>${defs.map(h).join('<br>')}</p>
 ${table(['Axis','Reported','Above zero','Includes zero','Below zero'],counts)}
 ${v.pairs.length?`<figure><h2>${h(axes[s.x])} × ${h(axes[s.y])}</h2>${MRView.plane(v.pairs,s.x,s.y,s.focus)}<p>${v.pairs.length} pairs. Focus: ${sel?h(sel.r.study+' / '+sel.r.cohort+' / '+sel.r.contrast+' · day '+sel.r.day):'no pair at the selected day'}. Whiskers are separate marginal 95% intervals. Shape encodes ${h(axes[['myeloma','injury','defense'].find(a=>a!==s.x&&a!==s.y)])}. The dashed line joins available pairs within this comparison.</p></figure>`:'<p>No matched pairs on the selected axes.</p>'}
 <p>Filled circle = interval above zero. Diamond = includes zero. Inverted triangle = below zero. Open circle = absent. Independent-arm effects use the direction set at import. Matched differences are raw, arm 1 minus arm 0, with Student t intervals.</p>
 ${ss.length?`<figure><h2>Immune course</h2>${MRView.course(ss,s.focus)}<p>${h(ss[0].r.study+' / '+ss[0].r.cohort+' / '+ss[0].r.contrast)}. Each track has an independent scale. Crosses represent absent readings under the selected definitions.</p></figure>`:''}
 <h2>Host defense and myeloma concordance</h2><p>One observation per comparison, using the ${s.when==='first'?'earliest':'latest'} complete day in scope. Opposing intervals have at least one above and one below zero. Other triads with intervals including zero are unresolved.</p>
 ${table(['Myeloma setting','Comparison','Day','Defense','Injury restraint','Myeloma control','Pattern'],MR.concordance(v.fs,s.when).map(r=>[r.setting,JSON.parse(r.series).join(' / '),r.day,r.defense,r.injury,r.myeloma,r.status]))}
 <h2>Retained individual estimates</h2>
 ${table(['Study / cohort','Comparison / day','Readout','Units','Arm 1 / 0','Effect [95% CI]'],v.rows.map(r=>[r.study+' / '+r.cohort,r.contrast+' / '+r.day,r.endpoint,metric(r.fx.metric),r.type==='paired'?r.n1+' pairs':r.n1+' / '+r.n0,ci(r.fx)]))}
 <h2>Arm summaries</h2>
 ${table(['Study / contrast','Endpoint / day','Arm 1','Reference','SD of differences','Interpretation'],v.rows.map(r=>[r.study+' / '+r.cohort+' / '+r.contrast,r.endpoint+' / '+r.day,...['1','0'].map(i=>r.type==='binary'?r['events'+i]+' / '+r['n'+i]:fmt(+r['mean'+i],4)+' (SD '+fmt(+r['sd'+i],4)+')'),r.type==='paired'?fmt(+r.sd_diff,4):'—',r.type==='paired'?'Raw 1 − 0':r.direction+' favorable']))}
 <h2>Matched study estimates</h2><p>All compatible groups in the retained scope, across endpoint definitions. Random effects with Paule–Mandel variance and modified Knapp–Hartung intervals. Check cohort independence and outcome definitions against the original reports before interpretation.</p>
 ${summary.length?table(['Endpoint','Context','Comparison','Day','k','Effect [95% CI]','I²'],summary):'<p>No compatible independent group. Individual estimates are listed above.</p>'}
 ${scoped?'<h2>Retained sources</h2>'+table(['Study','Cohort','Source'],[...group(v.rows,r=>JSON.stringify([r.study,r.cohort,r.source]))].map(([k])=>JSON.parse(k))):'<h2>Review trail · full project</h2>'+table(['Study / cohort / contrast','Decision','Note','Sources'],[...group(s.rows,sid)].map(([k,rs])=>[JSON.parse(k).join(' / '),s.held.includes(k)?'Held out':'Retained',s.notes[k]||'',Array.from(new Set(rs.map(r=>r.source))).join(', ')]))}
 <p>Aggregate research summaries. Co-reporting does not identify within-person covariance or establish a causal sequence.</p></body></html>`;
}
function bundle(s,v){
 const csv=(rows,fields)=>'\ufeff'+MRData.csv(rows,fields),base=['study','cohort','contrast','day'];
 const fxKeys=['metric','est','lo','hi','se','corrected'],poolKeys=['k','est','se','lo','hi','tau2','i2','q'];
 const frameRows=v.fs.map(f=>{const out={...f.r,complete:f.complete};for(const k of Object.keys(axes)){
   const r=f.selected[k];out[k+'_status']=dir(r);out[k+'_endpoint']=r?.endpoint;for(const a of fxKeys)out[k+'_'+a]=r?.fx[a]
 }return out});
 const chosen=v.pairs.find(p=>p.key===s.focus);
 const files={ 
 'Report.html':report(s,v),'Reopen.json':project(s),
 'Original-fields.csv':csv(s.rows,MRData.fields),
 'Retained-effects.csv':csv(v.rows.map(r=>({...r,...r.fx,interval:dir(r)})),[...MRData.fields,...fxKeys,'interval']),
 'Linked-days.csv':csv(frameRows,[...base,'complete',...Object.keys(axes).flatMap(k=>['status','endpoint',...fxKeys].map(a=>k+'_'+a))]),
 'Synthesis.csv':csv(v.cs.map(c=>({...c.list[0],metric:c.list[0].fx.metric,studies:c.distinct,status:c.pool?'estimated':c.descriptive?'paired summary':c.duplicate?'repeated study':'single study',...c.pool})),['axis','endpoint','direction','metric',...Object.keys(dims).filter(k=>k!=='study'),'studies','status',...poolKeys]),
 'Measurement-timing.csv':csv(MR.timing(v.fs),['study','cohort','contrast','setting','compartment','origin','infection','strategy','pathway','mm_therapy','infection_detail','host_node','innate','adaptive','lag','firstTriad','joint','days']),
 'Concordance.csv':csv(MR.concordance(v.fs,s.when),['study','cohort','contrast','setting','day','complete_days','defense','injury','myeloma','status']),
 'Review-shifts.csv':csv(s.held.length?MR.decisions(v.all,v.cs):[],['axis','endpoint','direction','metric',...Object.keys(dims).filter(k=>k!=='study'),'from','to','before_k','after_k','before','before_lo','before_hi','after','after_lo','after_hi','shift']),
 'Review.csv':csv([...group(s.rows,sid)].map(([key,rs])=>({...rs[0],hold:s.held.includes(key),note:s.notes[key]})),['study','cohort','contrast','hold','note']),
 'README.txt':(s.demo?'SYNTHETIC DEMONSTRATION\r\n':'')+'Open Report.html in a browser. Open Reopen.json in Cangwu. Original-fields.csv contains all normalized input including held studies. Retained-effects.csv and Synthesis.csv use the active filters and holds. Linked-days.csv also applies endpoint selections. Concordance.csv selects one complete day per comparison as configured. Measurement-timing.csv describes first recorded days (lag = adaptive minus innate, joint = days with all five tracks). Review-shifts.csv compares compatible groups before and after review within scope. The forest and deletion table use the selected synthesis group. See Reopen.json for full state. All intervals are 95%.'
 };
 if(v.pairs.length)files['Paired-effects.svg']=captioned(s,MRView.plane(v.pairs,s.x,s.y,s.focus),axes[s.x]+' × '+axes[s.y]+' · symbols: '+axes[['myeloma','injury','defense'].find(a=>a!==s.x&&a!==s.y)],chosen?JSON.parse(chosen.key).join(' / '):'No matching pair for selected day');
 if(v.sf.length)files['Immune-course.svg']=captioned(s,MRView.course(v.sf,s.focus),'Immune course · reported days',JSON.parse(v.sf[0].series).join(' / '));
 if(v.current){
   const r=v.current.list[0];
   files['Forest.svg']=captioned(s,MRView.forest(v.current),r.endpoint+' · Day '+r.day+' · '+r.direction,[r.contrast,r.setting,r.infection,r.pathway].filter(Boolean).join(' / '));
   if(v.current.pool&&v.current.list.length>=3&&v.current.list.length<=120)files['Leave-one-out.csv']=csv(omission(v.current).map(o=>({...r,...o,metric:r.fx.metric})),['study','endpoint','axis','direction','metric',...Object.keys(dims).filter(k=>k!=='study'),...poolKeys]);
 }
 return zip(files);
}
globalThis.MROut={bundle,download,project,report,zip};
})();
