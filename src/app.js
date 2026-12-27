(() => {
'use strict';
const {axes,dims,sid,tid,endpoint,gid,group,dir,frames,subset,pairs,compatible,omission}=MR;
const {h,fmt,ci,metric,short,plane,course,forest}=MRView;
const {download,bundle,project,report}=MROut;
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)];
const main=$('#main'),modal=$('#modal'),dock=$('#dock'),mast=$('#mast');
const names={plane:'Response plane',course:'Immune course',matrix:'Myeloma matrix',pool:'Study synthesis',ledger:'Source ledger'};
const icons={
 open:'M3 7V4h7l2 3h9v3M3 7v13h16l3-10H6L3 20',
 upload:'M12 16V3m-5 5 5-5 5 5M3 15v6h18v-6',
 save:'M4 3h13l4 4v14H3V3h1M7 3v6h9V3M7 21v-8h10v8',
 export:'M12 3v13m-5-5 5 5 5-5M3 16v5h18v-5',
 guide:'M12 6C9 3 4 4 2 4v15c3 0 7-1 10 2 3-3 7-2 10-2V4c-3 0-7-1-10 2v15',
 paste:'M8 5H4v16h16V5h-4M8 3h8v5H8zM8 12h8m-8 4h6',
 plane:'M12 2v20M2 12h20M18 6a2 2 0 1 0 .01 0M6 14a2 2 0 1 0 .01 0M6 4a1 1 0 1 0 .01 0',
 course:'M2 18h20M2 10h5l3-7 4 12 3-7 2 2h3M4 21h0m8 0h0m8 0h0',
 matrix:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 pool:'M12 2v20M2 6h12M5 12h16M9 18h12M6 4v4m10 2v4m2 2v4',
 ledger:'M4 3h16v18H4zM4 8h16M4 14h16M9 8v13',
 filter:'M3 5h6m4 0h8M3 12h11m4 0h3M3 19h4m4 0h10M9 3v4h4V3zM14 10v4h4v-4zM7 17v4h4v-4z',
 arrow:'M3 12h17m-6-6 6 6-6 6',close:'M5 5l14 14M19 5 5 19',home:'M2 11l10-9 10 9M5 9v12h14V9',plus:'M12 4v16M4 12h16',back:'M20 12H4l6-6m-6 6 6 6',edit:'M4 16 17 3l4 4-13 13-5 1zM15 5l4 4'
};
const icon=(k,size=18)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]||''}"/></svg>`;
const logo=`<svg viewBox="0 0 60 60" width="48" height="48" aria-hidden="true">${[0,60,120,180,240,300].map((a,i)=>`<g transform="rotate(${a} 30 30)"><path d="M29 4C48 4 43 19 32 24C39 16 38 10 29 4Z" fill="${i%2?'#894627':'#145e57'}"/><path d="M29 4Q19 8 26 22" stroke="#39291a" stroke-width="1.5" fill="none"/></g>`).join('')}<circle cx="30" cy="30" r="5" fill="#69422c"/></svg>`;
const btn=(act,label,ico='',cls='',val='')=>`<button type="button" data-act="${act}" data-val="${h(val)}" class="${cls}">${ico?icon(ico):''}${h(label)}</button>`;
const opt=(k,label,v)=>`<option value="${h(k)}" ${String(k)===String(v)?'selected':''}>${h(label)}</option>`;
const select=(key,label,items,v)=>`<label>${h(label)}<select data-select="${key}">${items.map(([k,n])=>opt(k,n,v)).join('')}</select></label>`;
const table=(heads,body,cls='')=>`<div class="scroll"><table class="${cls}"><thead><tr>${heads.map(x=>'<th>'+h(x)+'</th>').join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const tag=(t,cls='')=>`<span class="tag ${cls}">${h(t)}</span>`;
const unique=(a)=>[...new Set(a)].sort((x,y)=>String(x).localeCompare(String(y),'en',{numeric:true}));
const keylist=Object.keys(axes),dimlist=Object.keys(dims),core=keylist.slice(0,3);
const sym=t=>`<i class="symbol ${t}" aria-hidden="true"></i>`;
const legend=(missing=true)=>`<div class="legend">${[['positive','Above zero'],['uncertain','Includes zero'],['negative','Below zero'],['missing','No selection']].slice(0,missing?4:3).map(([k,l])=>`<span>${sym(k)}${l}</span>`).join('')}</div>`;
const fLabel=f=>f.r.study+' / '+f.r.cohort+' · Day '+f.r.day+' · '+f.r.contrast;
const direction=t=>t==='as_reported'?'as reported (1 − 0)':t+' favorable';
const eLabel=key=>{const [n,d,t]=JSON.parse(key);return n+' · '+(t==='paired'?'paired difference':t==='binary'?'log OR':'g')+' · '+direction(d)};
const tally=(n,one,many=one+'s')=>n+' '+(n===1?one:many);
const cap=s=>s[0].toUpperCase()+s.slice(1);
const empty=(msg)=>`<section class="blank"><h2>No matching observations</h2><p>${h(msg)}</p><div class="tools">${btn('filter','Edit scope','filter')}${btn('reset','Reset scope')}</div></section>`;
let s=null,v=null,pending=null,timer,dirty=false,reviewKey='',page=0,search='',ledgerMode='all';
const defaultState=()=>({tab:'plane',when:'last',filters:{},held:[],notes:{},x:'defense',y:'injury',picks:{},by:'setting',across:'infection',focus:'',series:'',poolKey:''});
function derive(){
 const held=new Set(s.held),all=subset(s.rows,s.filters),rows=all.filter(r=>!held.has(sid(r)));
 const picks={},defs={};
 for(const a of keylist){
  const d=[...group(rows.filter(r=>r.axis===a),endpoint)].sort((a,b)=>b[1].length-a[1].length);
  defs[a]=d.map(([k,rs])=>[k,eLabel(k)+' ('+rs.length+')']);
  picks[a]=s.picks[a]||(d[0]?.[0]||'');
 }
 const fs=frames(rows,picks),pp=pairs(fs,s.x,s.y),series=group(fs,f=>f.series);
 let f=fs.find(f=>f.key===s.focus)||fs.find(f=>f.series===s.series)||(s.tab==='plane'?pp[0]:null)||fs[0];
 s.focus=f?.key||'';s.series=f?.series||'';
 const cs=compatible(rows),current=cs.find(c=>c.key===s.poolKey)||cs[0];s.poolKey=current?.key||'';
 v={all,rows,picks,defs,fs,pairs:pp,series,sf:series.get(s.series)||[],f,cs,current};
}
function message(t){const node=$('#toast');clearTimeout(timer);node.hidden=false;node.textContent=t;timer=setTimeout(()=>node.hidden=true,3400)}
function dialog(title,body,foot='',wide=false){
 if(modal.open)modal.close();
 modal.className=wide?'wide':'';
 modal.innerHTML=`<div class="line"><h2 id="modalTitle">${h(title)}</h2><button aria-label="Close" data-act="close" class="plain">${icon('close',23)}</button></div><div class="dialogbody">${body}</div>${foot?'<div class="tools foot">'+foot+'</div>':''}`;
 modal.showModal();modal.scrollTop=0;
}
function header(){
 mast.innerHTML=`<div class="brand">${logo}<div>Cangwu<small>MYELOMA IMMUNOLOGY</small></div></div>${s?`<div class="project">${s.demo?tag('Synthetic','sand'):''}<strong title="${h(s.name)}">${h(s.name)}</strong></div>`:''}<div class="tools">${btn('guide','Guide','guide','plain')}${s?btn('new','Workspace','home')+btn('save','Save','save')+btn('export','Export','export','primary'):btn('open','Open project','open')}</div>`;
 dock.hidden=!s;
 dock.innerHTML=s?Object.entries(names).map(([k,n])=>`<button data-act="tab" data-val="${k}" aria-current="${k===s.tab?'page':'false'}">${icon(k,21)}${n}</button>`).join(''):'';
 document.body.classList.toggle('loaded',!!s);
}
function landing(){
 main.innerHTML=`<div class="cover"><section class="atlas"><div class="kicker"><i></i> Multiple myeloma &nbsp; / &nbsp; Infection</div><h1>Macrophage immunity<br>in <em>multiple myeloma</em></h1><div class="art">${$('#plate').innerHTML}</div><div class="caption"><span><i></i>Marrow macrophage</span><span><i></i>Plasma cell</span></div></section>
 <section class="filecard"><div class="kicker">Research workspace</div><h2>Start a comparison</h2><p>Read host defense, inflammatory injury and myeloma control together across reported study days.</p>
 <button class="drop" data-act="open">${icon('upload',31)}<strong>Choose a file or drop it here</strong><span>CSV, TSV or Cangwu JSON</span></button>
 <div class="actions">${btn('paste','Paste table','paste')}${btn('template','Blank template','export')}</div>
 <div class="rule">or</div>
 ${btn('demo','Explore a synthetic study set','arrow','primary forward')}
 <p class="micro">Use de-identified aggregate summaries. All analysis runs locally in this browser.</p>
 </section></div><footer><span>Cangwu &nbsp; / &nbsp; 1.1.0</span><span>Host-directed therapy &nbsp; · &nbsp; Targeted delivery &nbsp; · &nbsp; Cell engineering</span>${btn('format','Data dictionary','guide','plain')}</footer>`;
}
function render(top=false){
 header();
 if(!s){landing();return}
 derive();
 const filters=Object.entries(s.filters).filter(([k,v])=>v), held=s.held.length;
 main.innerHTML=`<div class="inside">
 <section class="heading"><div><div class="kicker">${tally(group(v.rows,r=>r.study).size,'study','studies')} &nbsp; / &nbsp; ${tally(v.rows.length,'readout')} &nbsp; / &nbsp; ${tally(v.fs.length,'comparison day')}</div><h1>${names[s.tab]}</h1></div><div class="tools">${held?btn('held',new Set(v.all.filter(r=>s.held.includes(sid(r))).map(sid)).size+' / '+held+' held out in scope','ledger','held'):''}${s.tab==='ledger'?btn('data','Input data','open'):''}${btn('filter','Scope & endpoints'+(filters.length?' ('+filters.length+')':''),'filter','primary')}</div></section>
 ${filters.length||Object.keys(s.picks).length?`<div class="tools chips">${filters.map(([k,val])=>btn('unfilter',dims[k]+' · '+val,'close','chip',k)).join('')}${Object.keys(s.picks).length?tag('Manual endpoints','sand'):''}${btn('reset','Reset scope','','plain')}</div>`:''}
 ${s.tab==='ledger'?ledgerPage():!v.rows.length?(s.tab==='pool'?reviewShift():'')+empty(held?'Review held comparisons in the source ledger or broaden the scope.':'Broaden the context or reset all filters.'):({plane:planePage,course:coursePage,matrix:matrixPage,pool:poolPage})[s.tab]()}
 </div>`;
 if(top){window.scrollTo(0,0);main.scrollTop=0}
}
function extra(r){return ['mm_therapy','infection_detail','host_node'].filter(k=>r[k]).map(k=>dims[k]+' · '+r[k]).join(' / ')}
function context(r){return `<div class="context"><strong>${h(r.setting)}</strong><br>${h(r.compartment+' · '+r.origin)}<br>${h((r.infection==='unmeasured'?'Infection unmeasured':cap(r.infection))+' · '+r.strategy)}<br>${h(r.pathway)}${extra(r)?'<details><summary>Study details</summary><small>'+h(extra(r))+'</small></details>':''}</div>`}
function readouts(f){
 return `<div class="effects">${keylist.map(k=>{const r=f.selected[k];return `<div>${sym(dir(r))}<span>${axes[k]}<small>${r?h(r.endpoint):f.rr.some(row=>row.axis===k)?'Different endpoint definition':'Not reported'}</small></span>${r?btn('inspect',ci(r.fx),'','plain estimate',r.line):'—'}</div>`}).join('')}</div>`;
}
function unpaired(f){
 const rows=Object.values(f.selected).filter(Boolean);
 if(!rows.length)return empty('The selected definitions have no readings on this day. Review raw entries or adjust the endpoint definitions.');
 return `<div class="context"><strong>Individual estimates</strong><br>No exact pair on the two selected axes. Each available reading is shown on its own scale.</div>${rows.map(r=>`<h3>${h(r.endpoint)}</h3><p>${h(r.study)} · ${metric(r.fx.metric)} · ${direction(r.direction)}</p><div class="svgwrap forest-single">${forest({list:[r],pool:null})}</div>`).join('')}`;
}
function planePage(){
 const z=core.find(a=>a!==s.x&&a!==s.y),pp=v.pairs,f=v.f;
 const xr=core.map(k=>[k,axes[k]]),matched=pp.includes(f);
 return `<section class="split"><article class="paper graph"><div class="grid2">${select('x','Horizontal axis',xr,s.x)}${select('y','Vertical axis',xr,s.y)}</div>
 ${pp.length?`<div class="svgwrap">${plane(pp,s.x,s.y,s.focus)}</div><div class="line legendline"><b>${axes[z]} · 95% CI</b>${legend()}</div>`:unpaired(f)}
 <p class="small">${pp.length&&!matched?'The selected comparison day has no point on these axes. ':''}${pp.length} paired days with these definitions · ${v.fs.filter(g=>[s.x,s.y].every(a=>g.rr.some(r=>r.axis===a))).length} with any definition · ${pp.filter(p=>p.complete).length} complete triads. ${pp.length?'Select a point to inspect its two 95% intervals. A dashed path links the available pairs within that comparison.':'Missing outcomes remain unestimated.'}</p></article>
 <article class="paper read"><div class="line"><h2>${matched?'Matched readouts':'Reported readouts'}</h2>${btn('tab','Course','course','plain','course')}</div>
 ${select('focus',pp.length?'Selected day':'Available day',(pp.length?(matched?pp:[f,...pp]):v.fs).map(g=>[g.key,fLabel(g)+(pp.length&&g===f&&!matched?' · unpaired':'')]),s.focus)}
 ${context(f.r)}${readouts(f)}<p class="small">Estimates include 95% confidence intervals. Select a value for the source and arm summaries.</p>
 <div class="actions">${btn('review','Review','edit','',f.series)}${btn('filter','Endpoints','filter')}</div></article></section>
 <article class="paper definitions"><h2>Endpoint definitions</h2>${definitionList()}<p class="small">Each linked axis uses one endpoint, direction and scale. The default selects the most frequently reported definition in scope, with file order breaking ties.</p></article>`;
}
function definitionList(){
 return `<div class="definition-list">${keylist.map(a=>`<div><b>${axes[a]}</b><span>${h(v.picks[a]?eLabel(v.picks[a]):'No selection')}</span><small>${v.defs[a].length>1?v.defs[a].length+' definitions available':''}</small></div>`).join('')}</div>`;
}
function sequence(){
 const set=MR.timing(v.fs),t=set.find(r=>r.series===s.series);
 if(!t)return '';
 const day=n=>n===null?'—':'Day '+n;
 const l=t.lag===null?'Missing track':t.lag===0?'Same day':fmt(Math.abs(t.lag))+' days '+(t.lag>0?'later':'earlier');
 return `<article class="paper"><h2>First reported measurements</h2>
 <div class="definition-list"><div><b>Macrophage response</b><span>${day(t.innate)}</span></div><div><b>Adaptive immunity</b><span>${day(t.adaptive)}</span></div><div><b>Adaptive relative to innate</b><span>${l}</span></div><div><b>First complete triad</b><span>${day(t.firstTriad)}</span></div><div><b>All five tracks</b><span>${t.joint} / ${t.days} days</span></div></div>
 <p class="small">The interval uses the first reported day of each selected readout in scope. It describes measurement timing, not the onset of a biological response.</p></article>`;
}
function coursePage(){
 const f=v.f,sf=v.sf;
 const rows=sf.map(g=>`<tr class="${g.key===s.focus?'picked':''}"><td>${btn('day','Day '+g.r.day,'','plain',g.key)}</td>${['innate','adaptive',...core].map(k=>{const r=g.selected[k];return `<td>${r?sym(dir(r))+btn('inspect',fmt(r.fx.est),'','plain',r.line):'—'}</td>`}).join('')}</tr>`).join('');
 return `<div class="course-grid"><article class="paper"><div class="line"><h2>Five immune tracks</h2>${legend(false)}</div>${select('series','Study / cohort / comparison',[...v.series.keys()].map(key=>[key,JSON.parse(key).join(' / ')]),s.series)}
 <div class="svgwrap">${course(sf,s.focus)}</div><p class="small">Days are spaced by elapsed time. Each row has its own centered scale. Crosses mark missing selected endpoints. Lines connect adjacent reported days within the visible scope.</p></article>
 <article class="paper"><div class="line"><h2>Day ${f.r.day}</h2>${btn('review','Review','edit','plain',f.series)}</div>${select('focus','Reported day',sf.map(g=>[g.key,'Day '+g.r.day]),s.focus)}${context(f.r)}${readouts(f)}</article></div>
 ${sequence()}<article class="paper"><h2>Within-comparison record</h2>${table(['Time','Macrophage','Adaptive',...core.map(k=>axes[k])],rows)}<p class="small">Values are separate arm contrasts at each day. Co-reporting does not establish a within-person change or a causal sequence.</p></article>`;
}
const borders=['setting','infection','pathway','strategy','origin','compartment','mm_therapy','infection_detail','host_node','day'];
function triads(){
 const rows=MR.concordance(v.fs,s.when);
 const levels=['All above zero','Opposing intervals','All below zero','Unresolved','No complete day'];
 const body=[...group(rows,t=>t.setting)].map(([g,list])=>`<tr><td>${h(g)}</td>${levels.map(t=>{
  const members=list.filter(f=>f.status===t);
  return '<td>'+(members.length?btn('triad',String(members.length),'','plain',JSON.stringify([g,t])):'0')+'</td>'
 }).join('')}</tr>`).join('');
 return `<article class="paper"><div class="line"><h2>Host defense and myeloma concordance</h2>${select('when','One complete day per comparison',[['first','Earliest complete day'],['last','Latest complete day']],s.when)}</div>
 ${table(['Myeloma setting',...levels],body)}
 <p class="small">Each comparison contributes once. Signs for paired differences refer to raw measurement direction. Opposing intervals include at least one above and one below zero across defense, injury restraint and myeloma control. Other triads with an interval spanning zero are unresolved. Select a count to inspect the contributing days.</p></article>`;
}
function triadDetail(val){
 const [g,t]=JSON.parse(val);
 const rows=MR.concordance(v.fs,s.when).filter(q=>q.setting===g&&q.status===t);
 const body=rows.map(r=>`<tr><td>${btn('goto',r.study+' / '+r.cohort,'','plain',r.key||v.series.get(r.series)[0].key)}<small>${h(r.contrast)}</small></td><td>${r.day===''?'—':r.day}</td>${core.map(k=>'<td>'+sym(r[k]||'missing')+' '+h(r[k]||'—')+'</td>').join('')}</tr>`).join('');
 dialog(t,`<p>${h(g)} · ${s.when==='first'?'Earliest':'Latest'} complete day. Select a comparison to view all available days.</p>${table(['Comparison','Day',...core.map(k=>axes[k])],body)}`,btn('close','Done'),true);
}
function reviewShift(){
 if(!s.held.length)return '';
 const cc=MR.decisions(v.all,v.cs);
 if(!cc.length)return '';
 const body=cc.map(o=>`<tr><td>${h(o.endpoint+' · '+o.contrast+' · '+metric(o.metric)+' · '+direction(o.direction))}<small>${h([o.setting,o.infection,o.pathway,o.compartment,o.origin,o.strategy,extra(o)].filter(Boolean).join(' / '))}</small></td><td>${o.day}</td><td>${o.before_k} → ${o.after_k}</td><td>${o.from==='Estimated'?ci({est:o.before,lo:o.before_lo,hi:o.before_hi}):o.from}</td><td>${o.to==='Estimated'?ci({est:o.after,lo:o.after_lo,hi:o.after_hi}):o.to}</td><td>${fmt(o.shift,3)}</td></tr>`).join('');
 return `<article class="paper"><h2>Impact of review decisions</h2><p class="small">Affected groups within scope. Shifts compare the retained estimate with the estimate before holding out comparisons.</p>${table(['Endpoint / comparison','Day','Studies','All [95% CI]','Retained [95% CI]','Shift'],body)}</article>`;
}
function matrixPage(){
 const choices=borders.map(k=>[k,dims[k]]),a=s.by,b=s.across;
 if(v.fs.some(f=>!f.r[b]&&f.r[b]!==0||!f.r[a]&&f.r[a]!==0))return `<article class="paper"><div class="grid2">${select('by','Rows',choices,a)}${select('across','Columns',choices,b)}</div><p>Some records omit this dimension. Select a reported category in Scope &amp; endpoints or choose a dimension available for all comparisons.</p></article>${triads()}`;
 const xs=unique(v.fs.map(f=>String(f.r[b]))),ys=unique(v.fs.map(f=>String(f.r[a])));
 const cellMap=group(v.fs,f=>JSON.stringify([String(f.r[a]),String(f.r[b])]));
 if(xs.length*ys.length>12000)return `<article class="paper"><div class="grid2">${select('by','Rows',choices,a)}${select('across','Columns',choices,b)}</div><p>Choose a narrower scope to display fewer than 12,000 cells.</p></article>${triads()}`;
 const body=ys.map(y=>`<tr><th>${h(y)}</th>${xs.map(x=>{
   const key=JSON.stringify([y,x]),list=cellMap.get(key);
   if(!list)return '<td class="na">—</td>';
   const full=list.filter(f=>f.complete).length;
   const bars=keylist.map(k=>`<i title="${axes[k]}"><i style="width:${100*list.filter(f=>f.selected[k]).length/list.length}%"></i></i>`).join('');
   return `<td><button data-act="cell" data-val="${h(key)}" title="Restrict scope to this cell"><strong>${full} / ${list.length}</strong><span class="bars">${bars}</span><small>${list.filter(g=>core.every(k=>g.rr.some(r=>r.axis===k))).length} any definition</small></button></td>`;
 }).join('')}</tr>`).join('');
 const counts=[...group(v.fs,f=>f.r.pathway)].map(([pathway,list])=>{
   const cats=unique(list.map(f=>f.r.infection));
   const bridge=list.filter(f=>f.selected.innate&&f.selected.adaptive);
   return `<tr><td>${btn('pathway',pathway,'','plain',pathway)}</td><td>${h(cats.join(' · '))}</td><td>${unique(list.map(f=>f.r.setting)).length}</td><td>${bridge.length} / ${list.length}</td><td>${list.filter(f=>f.complete).length} / ${list.length}</td></tr>`;
 }).join('');
 return `<article class="paper"><div class="grid2">${select('by','Rows',choices,a)}${select('across','Columns',choices,b)}</div>
 <div class="line"><h2>Complete triads / reported days</h2><div class="bar-key">${keylist.map((k,i)=>'<span><b>'+(i+1)+'</b> '+axes[k]+'</span>').join('')}</div></div>
 ${table([dims[a]+' × '+dims[b],...xs],body,'matrix')}
 <p class="small">A triad contains defense, injury and myeloma readings for the same comparison and day. The count below includes triads available under other definitions. Bars show the share of days reporting each of the five selected endpoints, from top to bottom. Select a cell to inspect its comparisons with the same endpoint choices.</p></article>
 ${triads()}<article class="paper"><h2>Pathways across infection classes</h2>${table(['Reported host pathway','Infection classes','Myeloma settings','Macrophage + adaptive / days','Triads / days'],counts)}<p class="small">Counts describe coverage. A shared label does not imply equivalent mechanisms across studies.</p></article>`;
}
function poolPage(){
 const c=v.current,r=c.list[0],p=c.pool,loo=omission(c),n=v.cs.filter(cc=>cc.pool).length;
 const options=v.cs.map((cc,i)=>{const g=cc.list[0];return [cc.key,`${i+1}. ${axes[g.axis]} · ${g.endpoint} · ${g.setting} · ${g.infection} · ${g.contrast} · Day ${g.day} · ${cc.duplicate?'Repeated study':'k = '+cc.distinct}`]});
 const members=c.list.map(q=>`<tr><td>${h(q.study+' / '+q.cohort)}</td><td>${q.n1} / ${q.n0}</td><td>${btn('inspect',ci(q.fx),'','plain',q.line)}</td><td>${h(q.source||'Unspecified')}</td><td>${btn('review','Review','edit','',sid(q))}</td></tr>`).join('');
 const lrows=loo.map(o=>`<tr><td>${h(o.study)}</td><td>${o.k}</td><td>${ci(o)}</td><td>${fmt(o.est-p.est,3)}</td><td>${fmt(o.i2,1)}%</td></tr>`).join('');
 return `<article class="paper"><div class="line"><h2>Study contrasts</h2>${tag(n+' eligible groups / '+v.cs.length)}</div>${select('poolKey','Comparison group',options,c.key)}<div class="split forest"><div class="svgwrap">${forest(c)}</div><div class="summary">
 ${context(r)}<p>${h(r.endpoint)} · ${metric(r.fx.metric)} · ${direction(r.direction)} · Day ${r.day}</p>
 ${p?`<div class="big">${fmt(p.est)} <small>[${fmt(p.lo)}, ${fmt(p.hi)}]</small></div><p>Random effects · 95% CI</p><div class="metrics"><span>k &nbsp; ${p.k}</span><span>τ² &nbsp; ${fmt(p.tau2,3)}</span><span>I² &nbsp; ${fmt(p.i2,1)}%</span></div>`:`<p>${c.descriptive?'Paired mean differences use the reported SD of within-pair differences and a Student t interval. Each estimate is displayed separately.':c.duplicate?'Repeated study ID. Resolve overlapping comparisons in the member list to estimate this group.':'One independent study. The forest shows its reported contrast.'}</p>`}</div></div>
 <p class="small">Groups match endpoint, direction, metric, comparison, day and all context fields, across all definitions in scope. Confirm independence and equivalent measurement conventions in the original reports.</p></article>
 ${reviewShift()}<article class="paper"><h2>Group members</h2>${table(['Study / cohort','Arm sizes','Effect [95% CI]','Source','Decision'],members)}</article>
 ${p?`<article class="paper"><h2>Leave one study out</h2>${loo.length?table(['Omitted study','k','Effect [95% CI]','Shift from full estimate','I²'],lrows):'<p>Deletion estimates are available for groups of 3–120 independent studies.</p>'}</article>`:''}`;
}
function ledgerPage(){
 return `<article class="paper"><div class="ledger-tools"><label>Find in records<input id="search" placeholder="Study, endpoint or source" value="${h(search)}" type="search"></label>
 ${select('ledgerMode','Review status',[['all','All in scope'],['kept','Retained'],['held','Held out'],['missing','No source'],['corrected','Continuity correction']],ledgerMode)}
 ${btn('matches','Matching rows','export')}</div><div id="records">${records()}</div></article>`;
}
function matchingRows(){
 const text=search.trim().toLowerCase(),hold=new Set(s.held);
 return v.all.filter(r=>(ledgerMode==='all'||ledgerMode==='kept'&&!hold.has(sid(r))||ledgerMode==='held'&&hold.has(sid(r))||ledgerMode==='missing'&&!r.source||ledgerMode==='corrected'&&r.fx.corrected)&&(!text||MRData.fields.some(k=>String(r[k]).toLowerCase().includes(text))));
}
function records(){
 const rr=matchingRows(),hold=new Set(s.held);
 const pages=Math.max(1,Math.ceil(rr.length/30));page=Math.min(Math.max(0,page),pages-1);
 const body=rr.slice(page*30,page*30+30).map(r=>{
  const k=sid(r);
  return `<tr><td>${btn('inspect',r.study+' / '+r.cohort,'','plain',r.line)}<small>${h(r.contrast)}</small></td><td>${h(r.setting)}<small>${h(r.infection+' · '+r.pathway)}</small></td><td>${r.day}</td><td>${axes[r.axis]}<small>${h(r.endpoint)}</small></td><td>${btn('inspect',ci(r.fx),'','plain',r.line)}<small>${metric(r.fx.metric)}${r.fx.corrected?' · corrected':''}</small></td><td>${h(r.source||'Unspecified')}</td><td>${btn('review',hold.has(k)?'Held out':'Retained','edit',hold.has(k)?'held':'',k)}${s.notes[k]?'<small>'+h(short(s.notes[k],50))+'</small>':''}</td></tr>`;
 }).join('');
 return `<div class="line"><b>${rr.length} outcome rows</b><div class="tools">${page?btn('prev','Previous','back','plain'):''} ${page+1} / ${pages} ${page+1<pages?btn('next','Next','arrow','plain'):''}</div></div>${body?table(['Study / cohort','Context','Day','Readout','Effect [95% CI]','Source','Review'],body,'ledger'):'<p>No records match this view.</p>'}`;
}
function scope(){
 const facets=dimlist.map(k=>select('d-'+k,dims[k],[['','All'],...unique(s.rows.map(r=>String(r[k]))).filter(Boolean).map(t=>[t,t])],s.filters[k]||'')).join('');
 const picks=keylist.map(k=>select('e-'+k,axes[k],[['','Most reported in scope'],...unique(s.rows.filter(r=>r.axis===k).map(endpoint)).map(t=>[t,eLabel(t)])],s.picks[k]||'')).join('');
 dialog('Scope & endpoints',`<div class="fields">${facets}</div><h3>Linked endpoint definitions</h3><p class="small">Each track uses one definition. A manual choice remains fixed when the context changes. The ledger and synthesis retain all definitions.</p><div class="fields">${picks}</div>`,btn('reset','Reset scope')+btn('apply','Apply selection','filter','primary'),true);
}
function inspect(line){
 const r=s.rows.find(r=>r.line===Number(line));if(!r)return;
 const arms=['1','0'].map(a=>`<tr><td>${a==='1'?'Study arm':'Reference'}</td><td>${r['n'+a]}</td><td>${h(r['mean'+a]||'—')}</td><td>${h(r['sd'+a]||'—')}</td><td>${h(r['events'+a]||'—')}</td></tr>`).join('');
 dialog(axes[r.axis],`<h3>${h(r.endpoint)}</h3><p>${h(r.study+' / '+r.cohort+' · '+r.contrast+' · Day '+r.day)}</p>${context(r)}${table(['Arm','n','Mean','SD','Events'],arms)}<p><strong>${ci(r.fx)}</strong> · ${metric(r.fx.metric)} [95% CI]<br>SE ${fmt(r.fx.se,4)} · ${direction(r.direction)}${r.type==='paired'?' · '+r.n1+' pairs · SD of differences '+h(r.sd_diff):''}${r.fx.corrected?' · +0.5 in all cells':''}</p><p>Source · ${h(r.source||'Unspecified')}</p>`,btn('review','Review comparison','edit','',sid(r))+(s.held.includes(sid(r))?'':btn('group','View group','pool','primary',gid(r))));
}
function review(key){
 const rs=s.rows.filter(r=>sid(r)===key);if(!rs.length)return;
 reviewKey=key;
 dialog('Review comparison',`<h3>${h(JSON.parse(key).join(' / '))}</h3>${context(rs[0])}<p>The decision applies to all ${rs.length} readings and ${group(rs,r=>r.day).size} reported days in this comparison.</p>
 <label>Reason or annotation<textarea id="note" maxlength="3000" rows="4" placeholder="For example, an overlapping cohort or a corrected source">${h(s.notes[key]||'')}</textarea></label><label class="check"><input type="checkbox" id="hold" ${s.held.includes(key)?'checked':''}>Hold out of every analysis</label>`,btn('close','Cancel')+btn('decision','Save decision','save','primary'));
}
function guide(){
 dialog('Working with Cangwu',`<p>Compare published aggregate findings on macrophage immunity during intracellular bacterial, fungal or parasitic infection in multiple myeloma. Keep a consistent reference arm and follow-up clock.</p>
 <ol><li><b>Bring in summaries.</b> Use a UTF-8 table with one outcome per comparison and day. Choose independent arms or matched summaries. Record complete pairs and their difference SD for matched data.</li>
 <li><b>Match outcomes.</b> Choose endpoint definitions in Scope. In the response plane, inspect paired effects and the third outcome at the same study, cohort, contrast and day.</li>
 <li><b>Follow host immunity.</b> Compare macrophage and adaptive readings with the three outcome tracks. Inspect the matrix for coverage by myeloma setting, cell origin, delivery class, infection and pathway.</li>
 <li><b>Review sources.</b> Record reasons for holding out a comparison in the ledger. Synthesis groups use all compatible definitions and retained studies. Inspect each deletion estimate for dependence on one study.</li>
 <li><b>Save and return.</b> Save a JSON project before closing. Export a ZIP to retain the full input, decisions, estimates, figures and a printable HTML report. Files stay on your device.</li></ol>
 <h3>Reading the estimates</h3><p>Continuous summaries use Hedges’ g. Binary summaries use log odds ratios with a 0.5 correction in every cell when needed. Lower-favorable outcomes are sign-reversed. For independent arms, a positive estimate points in the stated favorable direction. Paired rows display the raw mean difference with a Student t interval and have no benefit orientation. The plotted 95% intervals are marginal. Repeated days are descriptive.</p>
 <p>Each synthesis uses a Paule–Mandel random-effects model with a modified Knapp–Hartung interval. Verify independent cohorts, aligned follow-up origins and biologically comparable readouts. Counts in the matrix describe coverage, not treatment efficacy.</p>`,btn('format','Data dictionary','guide')+btn('close','Done','','primary'),true);
}
function format(){
 const info=[
 ['study, cohort','Unique report and non-identifying cohort codes. Give related publications a common study ID.'],
 ['setting','Multiple myeloma treatment or disease setting, including transplant or treatment exposure where relevant.'],
 ['compartment, origin','Reported tissue or specimen and macrophage origin. Use distinct cohorts for separate compartments.'],
 ['infection','bacterial, fungal, parasitic or unmeasured. Use infection_detail to distinguish specific reported contexts within each class.'],
 ['strategy, pathway','Reported intervention class and defined host mechanism. Use consistent labels across reports.'],
 ['contrast, day','Comparison label including the reference and time origin. Day is a nonnegative number.'],
 ['axis','defense = infection control, injury = inflammatory injury, myeloma = malignant plasma cell control, innate = macrophage readout, adaptive = downstream immunity.'],
 ['endpoint, direction','Specific readout label with scale and units. Set higher or lower to indicate the favorable direction of the raw value.'],
 ['type, n1, n0','continuous, binary or paired. Supply the number of independent units in study arm 1 and reference arm 0.'],
 ['mean1, sd1, mean0, sd0','Continuous and paired rows. Enter means and standard deviations for both arms.'],
 ['sd_diff','Required for paired data only. Supply the sample SD of matched differences, equal complete-pair counts and direction as_reported. These estimates remain separate from pooled groups.'],
 ['events1, events0','Binary rows only. Enter event counts, not proportions. Leave unused outcome fields blank.'],
 ['source','Optional citation, accession or table reference.'],
 ['mm_therapy, infection_detail, host_node','Optional myeloma treatment background, specific infection label and host receptor or signaling node from the source. These fields separate synthesis groups. Leave blank only where unavailable.']
 ];
 dialog('Data dictionary',`<p>One row per aggregate outcome. Use exact labels across related days. Never enter names or individual records.</p>${table(['Column','Meaning'],info.map(([a,b])=>`<tr><td><b>${a}</b></td><td>${b}</td></tr>`).join(''))}`,btn('template','Blank template','export')+btn('example','Synthetic CSV','export')+btn('close','Done','','primary'),true);
}
function stage(text,name,demo=false){
 pending=null;
 try{
  let state={},csv=text;
  if(text.trimStart().startsWith('{')||/\.json$/i.test(name)){
   state=JSON.parse(text.replace(/^\ufeff/,''));
   if(!['Cangwu/1','MarrowRelay/1'].includes(state?.schema)||typeof state.csv!=='string')throw Error('Select a Cangwu version 1 project.');
   csv=state.csv;name=String(state.name||name).slice(0,160);
  }
  const {rows,issues}=MRData.parse(csv);
  if(issues.length){
   dialog('Check the input table',`<p>${issues.length} issues. Correct these rows and reopen the file. No changes have been applied.</p>${table(['Line','Field','Issue'],issues.slice(0,80).map(i=>`<tr><td>${i.line}</td><td>${h(i.field)}</td><td>${h(i.message)}</td></tr>`).join(''))}`,btn('issues','All issues','export')+btn('open','Choose file','open','primary'),true);
   pending={issues};return;
  }
  if(rows.length>25000)throw Error('Open up to 25,000 rows at a time. Split larger projects by research context.');
  const next={...defaultState(),name,rows,demo:demo||!!state.demo||rows.some(r=>r.source.startsWith('Synthetic demonstration'))};
  const ids=new Set(rows.map(sid));
  if(state.schema){
   if(state.when==='first')next.when='first';
   for(const [keys,prop] of [[dimlist,'filters'],[keylist,'picks']]){
    for(const k of keys){
     const t=state[prop]?.[k];if(!t)continue;
     if(typeof t!=='string'||!rows.some(r=>prop==='filters'?String(r[k])===t:r.axis===k&&endpoint(r)===t))throw Error('Project includes an unknown selection. Check the saved file.');
     next[prop][k]=t;
    }
   }
   if(!Array.isArray(state.held)||state.held.some(k=>!ids.has(k)))throw Error('Invalid held comparisons in this project.');
   next.held=[...new Set(state.held)];
   for(const key of ids)if(typeof state.notes?.[key]==='string')next.notes[key]=state.notes[key].slice(0,3000);
   for(const [a,b,list] of [['x','y',core],['by','across',borders]])if(list.includes(state[a])&&list.includes(state[b])&&state[a]!==state[b]){next[a]=state[a];next[b]=state[b]}
   if(Object.hasOwn(names,state.tab))next.tab=state.tab;
   for(const k of ['poolKey','focus','series'])if(typeof state[k]==='string')next[k]=state[k];
  }
  pending=next;
  if(demo&&!s)return commit();
  const nr=rows.filter(r=>!r.source).length,cor=rows.filter(r=>r.fx.corrected).length;
  dialog('Confirm workspace',`<h3>${h(name)}</h3>${next.demo?tag('Synthetic demonstration','sand'):''}
  <p>${tally(rows.length,'outcome')} · ${tally(group(rows,r=>r.study).size,'study','studies')} · ${tally(ids.size,'comparison')} · ${next.held.length} held out</p>
  <p>${nr} rows without a source · ${cor} continuity corrections</p>
  <p>${h(unique(rows.map(r=>r.setting)).join(' · '))}</p>
  <p>Confirm that these are de-identified aggregate results from independent arms or matched units in a multiple myeloma setting. Check the infection class, macrophage context and endpoint direction in the ledger.</p>
  ${s?'<p><b>This replaces the active workspace.</b> Save a copy first to keep its decisions and annotations.</p>':''}`,
  (s?btn('save','Save current','save'):'')+btn('close','Cancel')+btn('confirm','Open workspace','arrow','primary'));
 }catch(error){fail(error)}
}
function commit(){
 if(!pending?.rows)return;
 const old=s;
 try{
   s=pending;pending=null;page=0;search='';ledgerMode='all';modal.close();render(true);dirty=false;
 }catch(error){s=old;render();fail(error)}
}
async function openFile(f){
 if(!f)return;
 if(f.size>24*1024*1024&&!/\.json$/i.test(f.name))return fail(Error('Select a text table no larger than 24 MB.'));
 try{stage(await f.text(),f.name)}catch(error){fail(error)}
}
function fail(error){dialog('Unable to complete this action',`<p>${h(error.message||String(error))}</p>`,btn('close','Close')+btn('format','Data dictionary','guide'))}
const dlcsv=(name,rows,fields)=>download(name+'.csv','\ufeff'+MRData.csv(rows,fields),'text/csv');
const prefix=()=>s.demo?'Cangwu-Synthetic':'Cangwu';
function dispatch(act,val){
 switch(act){
 case 'open':$('#file').value='';$('#file').click();return;
 case 'close':modal.close();return;
 case 'format':return format();
 case 'guide':return guide();
 case 'template':return dlcsv('Cangwu-Blank',[]);
 case 'example':return dlcsv('Cangwu-Synthetic',MR.synthetic());
 case 'demo':return stage(MRData.csv(MR.synthetic()),'Illustrative comparisons',true);
 case 'paste':return dialog('Paste table','<label>UTF-8 table with column headings<textarea spellcheck="false" id="raw" rows="11" placeholder="Paste cells copied from a spreadsheet"></textarea></label>',btn('close','Cancel')+btn('validate','Validate table','arrow','primary'),true);
 case 'validate':return stage($('#raw').value,'Pasted summaries');
 case 'issues':return dlcsv('Cangwu-Input-issues',pending.issues,['line','field','message']);
 case 'confirm':return commit();
 case 'new':case 'data':return dialog('Workspace',`<h3>${h(s.name)}</h3><p>${s.rows.length} readouts. Save your project to keep the summaries and review decisions together.</p><div class="actions">${btn('open','Open file','open')+btn('paste','Paste table','paste')+btn('template','Blank template','export')+btn('demo','Synthetic study set','plane')}</div>`,btn('clear','Close workspace','close')+btn('save','Save project','save','primary'));
 case 'clear':return dialog('Close this workspace?','<p>Closing clears the current data, notes and selections from this browser tab. Download a project to keep them.</p>',btn('save','Save project','save')+btn('discard','Close workspace','close','held'));
 case 'discard':s=null;v=null;pending=null;dirty=false;modal.close();return render(true);
 case 'save':download(prefix()+'.json',project(s),'application/json');dirty=false;message('Project download requested.');return;
 case 'export':return dialog('Export analysis',`<p>${tally(v.rows.length,'retained readout')} · ${tally(v.fs.length,'comparison day')} · ${tally(v.cs.filter(c=>c.pool).length,'pooled group')}.</p>
 <p>Report only contains retained results in scope and omits review notes. Retained rows uses the analysis scope. For a ledger search, use Matching rows. The ZIP contains a printable report, SVG figures for available selections, effect tables, review decisions and a reopenable project. It includes the complete input, including held comparisons and annotations.</p>
 <div class="actions">${btn('report','Report only','guide')+btn('csv','Retained rows','ledger')}</div>`,btn('bundle','Download ZIP','export','primary'));
 case 'report':return download(prefix()+'-Report.html',report(s,v,true),'text/html');
 case 'matches':return dlcsv(prefix()+'-Ledger-matches',matchingRows());
 case 'csv':return dlcsv(prefix()+'-Retained',v.rows);
 case 'bundle':download(prefix()+'-Analysis.zip',bundle(s,v));modal.close();message('Analysis download requested.');return;
 case 'tab':s.tab=val;render(true);return;
 case 'filter':return scope();
 case 'apply':{
  dirty=true;
  const map=(pre,keys)=>Object.fromEntries(keys.map(k=>[k,$('[data-select="'+pre+k+'"]').value]).filter(([k,t])=>t));
  s.filters=map('d-',dimlist);s.picks=map('e-',keylist);page=0;modal.close();return render(true);
 }
 case 'reset':dirty=true;s.filters={};s.picks={};page=0;modal.close();return render(true);
 case 'unfilter':dirty=true;delete s.filters[val];page=0;return render(true);
 case 'cell':{dirty=true;
  const [a,b]=JSON.parse(val);s.picks=Object.fromEntries(Object.entries(v.picks).filter(([k,t])=>t));s.filters[s.by]=a;s.filters[s.across]=b;s.tab='plane';return render(true);
 }
 case 'pathway':dirty=true;s.filters.pathway=val;s.tab='course';return render(true);
 case 'triad':return triadDetail(val);
 case 'goto':modal.close();s.tab='course';s.focus=val;return render(true);
 case 'day':s.focus=val;return render();
 case 'held':s.tab='ledger';ledgerMode='held';page=0;search='';return render(true);
 case 'inspect':return inspect(val);
 case 'group':s.poolKey=val;s.tab='pool';modal.close();return render(true);
 case 'review':return review(val);
 case 'decision':{
   const note=$('#note').value.trim(),holding=$('#hold').checked;
   if(holding&&!note){$('#note').setCustomValidity('Enter a reason for holding out this comparison.');$('#note').reportValidity();return}
   if(note)s.notes[reviewKey]=note;else delete s.notes[reviewKey];
   s.held=s.held.filter(k=>k!==reviewKey);if(holding)s.held.push(reviewKey);
   dirty=true;modal.close();render();message(holding?'Comparison held out across all days.':'Review saved in this workspace.');return;
 }
 case 'prev':case 'next':page+=act==='next'?1:-1;$('#records').innerHTML=records();$('#records').scrollIntoView({block:'start'});return;
 }
}
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-act],[data-frame]');if(!target)return;
 try{if(target.hasAttribute('data-frame'))dispatch('day',MRView.hit(e,target)||target.dataset.frame);else dispatch(target.dataset.act,target.dataset.val)}
 catch(err){fail(err)}
});
document.addEventListener('input',e=>{
 if(e.target.id==='search'){search=e.target.value;page=0;$('#records').innerHTML=records()}
 if(e.target.id==='note')e.target.setCustomValidity('');
});
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.id==='file')return openFile(t.files[0]);
 const k=t.dataset.select;if(!k||k.includes('-'))return;
 const val=t.value;
 if(k==='ledgerMode'){ledgerMode=val;page=0;$('#records').innerHTML=records();return}
 if(['when','x','y','by','across'].includes(k))dirty=true;
 const complement={x:'y',y:'x',by:'across',across:'by'}[k];
 if(complement&&s[complement]===val)s[complement]=s[k];
 if(k==='series')s.focus='';
 s[k]=val;render();
 const control=$('[data-select="'+k+'"]');if(control)control.focus({preventScroll:true});
});
window.addEventListener('dragover',e=>{e.preventDefault();if(!modal.open)$('.drop')?.classList.add('over')});
window.addEventListener('dragleave',()=>$('.drop')?.classList.remove('over'));
window.addEventListener('drop',e=>{e.preventDefault();$('.drop')?.classList.remove('over');if(!modal.open)openFile(e.dataTransfer.files[0])});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
render();
})();

