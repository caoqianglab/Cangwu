(() => {
'use strict';
const {axes,dir}=MR;
const col={positive:'#12685f',negative:'#a04b2b',uncertain:'#776e60',missing:'#9e958a'};
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(n,d=2)=> !Number.isFinite(n)?'—':Math.abs(n)>999||Math.abs(n)<.005&&n!==0?n.toExponential(1):n.toFixed(d).replace(/^-0\.00$/,'0.00');
function ci(f){
  const values=[f.est,f.lo,f.hi];
  let labels=values.map(n=>fmt(n));
  // Keep narrow intervals distinguishable even if fixed-point rounding hides the endpoints.
  if(values.every(Number.isFinite)){
    for(let d=3;d<=17&&labels.some((t,i)=>i&&t===labels[0]&&values[i]!==f.est);d++){
      labels=values.map(n=>String(Number(n.toPrecision(d))));
    }
  }
  return labels[0]+' ['+labels[1]+', '+labels[2]+']';
}
const metric=m=>m==='g'?'Hedges’ g':m==='MDpaired'?'Paired mean difference':'log odds ratio';
const short=(s,n=17)=>s.length>n?s.slice(0,n-1).replace(/[\ud800-\udbff]$/,'')+'…':s;
const line=(x,y,X,Y,color='#d6cdbf',w=1,extra='')=>`<line x1="${x}" x2="${X}" y1="${y}" y2="${Y}" stroke="${color}" stroke-width="${w}" ${extra}/>`;
const txt=(x,y,s,size=15,anchor='middle',extra='')=>`<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" ${extra}>${h(s)}</text>`;
function svg(w,height,label,body){
  return `<svg xmlns="http://www.w3.org/2000/svg" class="plot" viewBox="0 0 ${w} ${height}" width="${w}" height="${height}" aria-label="${h(label)}" font-family="Times New Roman, serif" fill="#000"><title>${h(label)}</title><rect width="100%" height="100%" fill="#fcfcfa"/>${body}</svg>`;
}
function limit(v){
  if(!v)return 1;
  const raw=v*1.08;
  const step=Math.pow(10,Math.floor(Math.log10(raw)))/2;
  const upper=Math.ceil(raw/step)*step;
  return Number.isFinite(upper)&&upper>0?upper:v;
}
function maxCI(fxs){
  return limit(fxs.reduce((m,f)=>Math.max(m,Math.abs(f.lo),Math.abs(f.hi)),0));
}
function ticks(m){return [-1,-.5,0,.5,1].map(x=>x*m)}
function label(n){
  const t=Number(n.toPrecision(3));
  return String(t).length>7?t.toExponential():String(t);
}
// The transparent target of a later point can cover the center of an earlier one.
// Unproject the pointer once. All plane marks use the same SVG coordinate system.
function hit(event,target){
  if(!event.detail||!target?.hasAttribute('data-x'))return null;
  const svg=target.ownerSVGElement,ctm=svg?.getScreenCTM();
  if(!ctm)return null;
  const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(ctm.inverse());
  const distance=g=>(p.x-Number(g.dataset.x))**2+(p.y-Number(g.dataset.y))**2;
  let best=distance(target),key=null;
  for(const g of svg.querySelectorAll('[data-frame][data-x]')){
    const d=distance(g);
    if(d<best){best=d;key=g.dataset.frame}
  }
  return key;
}
// One tab stop per chart, even in large projects. Arrows follow the original
// reading order, independent of the selected mark being painted last.
function focusMark(next,preventScroll=false){
  if(!next)return;
  const old=next.ownerSVGElement.querySelector('[data-order][tabindex="0"]');
  if(old)old.tabIndex=-1;
  next.tabIndex=0;
  next.focus({preventScroll});
}
if(typeof document!=='undefined')document.addEventListener('keydown',e=>{
  const target=e.target.closest?.('svg.plot [data-frame][data-order]');
  if(!target||e.altKey||e.ctrlKey||e.metaKey)return;
  const svg=target.ownerSVGElement;
  if(e.key==='Enter'||e.key===' '){
    e.preventDefault();
    if(e.repeat)return;
    const order=target.dataset.order;
    target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
    focusMark(document.querySelector('main svg.plot [data-order="'+order+'"]'),true);
    return;
  }
  const step={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key];
  if(!step&&e.key!=='Home'&&e.key!=='End')return;
  e.preventDefault();
  const count=svg.querySelectorAll('[data-order]').length;
  const index=e.key==='Home'?0:e.key==='End'?count-1:(Number(target.dataset.order)+step+count)%count;
  focusMark(svg.querySelector('[data-order="'+index+'"]'));
});
const mark=(key,desc,index,selected,tab)=>`data-frame="${h(key)}" data-order="${index}" role="button" tabindex="${tab?0:-1}" aria-pressed="${selected}" aria-label="${h(desc)}"`;
function plane(pairs,x,y,focus){
  if(!pairs.length)return '';
  const left=88,top=28,W=540,H=340,cx=left+W/2,cy=top+H/2;
  const a=maxCI(pairs.map(p=>p.selected[x].fx)),b=maxCI(pairs.map(p=>p.selected[y].fx));
  const X=v=>cx+v/a*W/2,Y=v=>cy-v/b*H/2;
  let body=`<rect x="${cx}" y="${top}" width="270" height="170" fill="#e4efeb"/><rect x="${left}" y="${cy}" width="270" height="170" fill="#f4e6de"/>`;
  for(const t of ticks(a)){
    body+=line(X(t),top,X(t),top+H,t?'#cfc6b7':'#634531',t?1:1.4)+txt(X(t),top+H+22,label(t));
  }
  for(const t of ticks(b)){
    const text=label(t);
    body+=line(left,Y(t),left+W,Y(t),t?'#cfc6b7':'#634531',t?1:1.4)+txt(left-8,Y(t)+5,text,15,'end',text.length>7?'textLength="47" lengthAdjust="spacingAndGlyphs"':'');
  }
  body+=txt(cx,421,axes[x]+'  ·  '+metric(pairs[0].selected[x].fx.metric),18)+txt(0,0,axes[y]+'  ·  '+metric(pairs[0].selected[y].fx.metric),18,'middle','transform="translate(21 198) rotate(-90)"');
  const f=pairs.find(p=>p.key===focus);
  if(f){
    const series=pairs.filter(p=>p.series===f.series);
    const path=series.map(p=>X(p.selected[x].fx.est)+','+Y(p.selected[y].fx.est)).join(' ');
    if(series.length>1)body+=`<polyline points="${path}" stroke="#61452f" stroke-dasharray="4 4" stroke-width="1.6" fill="none"/>`;
    const u=f.selected[x].fx,v=f.selected[y].fx;
    const q=X(u.est),r=Y(v.est);
    body+=line(X(u.lo),r,X(u.hi),r,'#201c19',1.6)+line(q,Y(v.lo),q,Y(v.hi),'#201c19',1.6);
    for(const z of [u.lo,u.hi])body+=line(X(z),r-5,X(z),r+5,'#201c19',1.6);
    for(const z of [v.lo,v.hi])body+=line(q-5,Y(z),q+5,Y(z),'#201c19',1.6);
  }
  const points=pairs.map((p,i)=>({p,i}));
  if(f)points.push(...points.splice(pairs.indexOf(f),1));
  for(const {p,i} of points){
    const u=p.selected[x].fx,v=p.selected[y].fx,q=X(u.est),r=Y(v.est);
    const other=['myeloma','injury','defense'].find(c=>c!==x&&c!==y),z=dir(p.selected[other]);
    const desc=`${p.r.study} / ${p.r.cohort} · ${p.r.contrast} · day ${p.r.day} · ${axes[x]} ${ci(u)} · ${axes[y]} ${ci(v)} · ${axes[other]} ${z}`;
    body+=`<g ${mark(p.key,desc,i,p===f,p===(f||pairs[0]))} data-x="${q}" data-y="${r}" transform="translate(${q} ${r})"><title>${h(desc)}</title>${p===f?'<circle r="12" fill="none" stroke="#191611" stroke-width="2"/>':''}<circle r="10" fill="transparent"/>${glyph(z,p===f?7:5.5)}</g>`;
  }
  return svg(666,438,'Paired effects. Point shape and color encode the remaining clinical axis. Whiskers show marginal 95% intervals for the selection.',body);
}
function glyph(z,r){
  const style=`fill="${z==='missing'?'#fff':col[z]}" stroke="${z==='missing'?'#534938':'#fff'}" stroke-width="1.1"`;
  if(z==='negative')return `<path d="M0 ${r+1} L${-r} ${-r} H${r}Z" ${style}/>`;
  if(z==='uncertain')return `<path d="M0 ${-r-1} L${r+1} 0 0 ${r+1} ${-r-1} 0Z" ${style}/>`;
  return `<circle r="${r}" ${style}/>`;
}
function course(fs,focus){
  if(!fs.length)return '';
  const x0=236,x1=864,days=fs.map(f=>f.r.day),a=days[0],b=days.at(-1);
  const X=d=>a===b?(x0+x1)/2:x0+(x1-x0)*((d-a)/(b-a));
  let body=txt(16,29,'READOUT',13,'start','letter-spacing="2"')+txt(198,29,'DAY',13,'end','letter-spacing="2"');
  const sel=fs.find(f=>f.key===focus);
  if(sel)body+=`<rect x="${X(sel.r.day)-15}" y="39" width="30" height="485" fill="#eee4d7"/>`;
  let prev=-100;
  for(const [j,f] of fs.entries()){
    const x=X(f.r.day);
    if(j===days.length-1||x-prev>64&&x1-x>64){
      body+=txt(x,29,String(f.r.day).length>8?f.r.day.toExponential(2):String(f.r.day),15);
      prev=x;
    }
    body+=line(x,41,x,523,'#c8bcae',.8,'stroke-dasharray="2 5"');
  }
  const tracks=['innate','adaptive','defense','injury','myeloma'];
  const stop=[sel,...fs].find(f=>f&&tracks.some(k=>f.selected[k]));
  const firstTrack=stop&&tracks.find(k=>stop.selected[k]);
  let order=0;
  for(const [i,k] of tracks.entries()){
    const y=91+i*96,rows=fs.map(f=>f.selected[k]).filter(Boolean);
    const m=maxCI(rows.map(r=>r.fx)),Y=v=>y-v/m*39;
    const units=rows.length?metric(rows[0].fx.metric)+'  ±'+label(m):'No reading';
    body+=line(10,y-48,910,y-48)+txt(16,y-5,axes[k],18,'start','font-weight="bold"')+txt(16,y+17,units,units.length>30?13:14,'start');
    body+=line(x0-15,y,x1+15,y,'#9b8976',.9);
    let last=null;
    for(const f of fs){
      const r=f.selected[k],x=X(f.r.day);
      if(!r){body+=txt(x,y+5,'×',16);last=null;continue}
      const z=r.fx;
      if(last)body+=line(last.x,last.y,x,Y(z.est),'#79604d',1.6);
      last={x,y:Y(z.est)};
      const desc=axes[k]+' • '+r.endpoint+' • Day '+r.day+' • '+ci(z);
      body+=`<g ${mark(f.key,desc,order++,f===sel,f===stop&&k===firstTrack)}><title>${h(desc)}</title>${line(x,Y(z.lo),x,Y(z.hi),col[dir(r)],2)}${line(x-5,Y(z.lo),x+5,Y(z.lo),col[dir(r)],1.5)}${line(x-5,Y(z.hi),x+5,Y(z.hi),col[dir(r)],1.5)}<g transform="translate(${x} ${Y(z.est)})">${glyph(dir(r),5.5)}</g></g>`;
    }
  }
  return svg(920,533,'Reported days on a linear scale. Each track uses its own symmetric scale. Crosses are unmeasured or unresolved readings.',body);
}
function forest(c){
  const rows=c.list.map(r=>({label:r.study+' / '+r.cohort,fx:r.fx}));
  if(c.pool)rows.push({label:'Random effects',fx:c.pool});
  const height=96+rows.length*38,mid=422,m=maxCI(rows.map(r=>r.fx)),X=v=>mid+(v/m)*201;
  let b=txt(16,23,'Study / cohort',16,'start','font-weight="bold"')+txt(mid,23,metric(rows[0].fx.metric),16)+txt(775,23,'Estimate [95% CI]',16,'middle','font-weight="bold"');
  for(const t of ticks(m))b+=line(X(t),34,X(t),height-40,t?'#d7d0c7':'#795237')+txt(X(t),height-15,label(t));
  for(const [i,r] of rows.entries()){
    const f=r.fx,y=56+i*38,z=X(f.est);
    const name=short(r.label,16),value=ci(f);
    const width=Array.from(name).reduce((w,ch)=>w+(/[^\x20-\x7E]|[MW@]/.test(ch)?15:/[A-Z]/.test(ch)?11:8),0);
    const fit=width>190?'textLength="186" lengthAdjust="spacingAndGlyphs"':'';
    b+=`<g><title>${h(r.label+' · '+value)}</title>${txt(16,y+5,name,15,'start',fit)}`;
    if(value.length>32){
      const split=value.indexOf(' ['),bounds=value.slice(split+1);
      b+=txt(775,y-2,value.slice(0,split),14)+txt(775,y+13,bounds,14,'middle',bounds.length>35?'textLength="260" lengthAdjust="spacingAndGlyphs"':'');
    }else b+=txt(775,y+5,value,15);
    if(f===c.pool)b+=`<path d="M ${X(f.lo)} ${y} L ${z} ${y-9} ${X(f.hi)} ${y} ${z} ${y+9}Z" fill="#513829"/>`;
    else b+=line(X(f.lo),y,X(f.hi),y,'#533c2c',1.8)+`<rect x="${z-5}" y="${y-5}" width="10" height="10" fill="${col[dir(r)]}"/>`;
    b+='</g>';
  }
  return svg(920,height,'Matched studies with oriented effects and 95% intervals',b);
}
globalThis.MRView={h,fmt,ci,metric,short,plane,course,forest,hit};
})();
