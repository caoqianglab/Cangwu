// Original, deterministic ink and watercolor plate. Run with node tests/generate-plate.cjs
const {writeFileSync} = require('node:fs');
const {join} = require('node:path');
const out = [];
const emit = s => out.push(s);
let seed = 481338;
const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
const r = (a,b)=> a+rand()*(b-a);
const pick = a=>a[Math.floor(rand()*a.length)];
const {cos,sin,PI,round,hypot}=Math, tau=PI*2, f=n=>round(n*10)/10;
const pt=([x,y])=>f(x)+' '+f(y);
const el=(x,y,a,b,t)=>[x+a*cos(t),y+b*sin(t)];
const rot=(x,y,d)=>'translate('+pt([x,y])+') rotate('+f(d)+')';
const tag=(n,p)=>emit('<'+n+' '+p+'/>');
const G=(a='')=>emit('<g '+a+'>'), end=()=>emit('</g>');
const trans=(x,y,d=0,s=1)=>G('transform="'+rot(x,y,d)+' scale('+Math.round(s*100)/100+')"');
const paint=(f='none',s='none',w=1,o=1)=>'fill="'+f+'"'+(s==='none'?'':' stroke="'+s+'" stroke-width="'+w+'"')+(o==1?'':' opacity="'+o+'"');
const P=(d,...a)=>tag('path','d="'+d+'" '+paint(...a));
const E=(x,y,a,b,...c)=>tag('ellipse','cx="'+f(x)+'" cy="'+f(y)+'" rx="'+f(a)+'" ry="'+f(b)+'" '+paint(...c));
const C=(x,y,a,...c)=>tag('circle','cx="'+f(x)+'" cy="'+f(y)+'" r="'+f(a)+'" '+paint(...c));
const U=(id,...a)=>tag('use','href="#ma'+id+'" '+paint(...a));
const url=id=>'url(#ma'+id+')';
const white='#fffff1', pale='#e8fff3', mint='#9fdec9', pine='#13736e',deep='#00545b',ink='#043840';
const rice='#fff5df',sand='#f4cfa8',rus='#b7502a',mah='#863521',umber='#612014';
function curve(pts,closed=true,tension=.165) {
  const n=pts.length, get=i=>pts[(i+n)%n], control=(p,a,b,s=1)=>pt(p.map((v,j)=>v+(b[j]-a[j])*tension*s));
  let d='M'+pt(pts[0])+'C';
  for(let i=0;i<n-(closed?0:1);i++){
    let a=!closed&&!i ?pts[0]:get(i-1), b=get(i), c=get(i+1), e=!closed&&i==n-2?c:get(i+2);
    d+=control(b,a,c)+' '+control(c,b,e,-1)+' '+pt(c)+' ';
  }
  return d+(closed?'Z':'');
}
function lobe(x,y,a,b,j=.1,n=12,p=rand()*tau) {
  return curve(Array.from({length:n},(_,i)=>{const t=tau*i/n;
    let k=1+j*(sin(3*t+p)*.6+cos(5*t+p)*.35+r(-.32,.32));
    return el(x,y,a*k,b*k,t)}));
}
function arc(x,y,a,b,t1,t2,k=0,p=0) {
  const n=Math.ceil(4*Math.abs(t2-t1));
  return curve(Array.from({length:n+1},(_,i)=>{
    const t=t1+(t2-t1)*i/n;
    const v=k*(cos(3*t+p)+.45*sin(5*t+p));
    return el(x,y,a+v,b+v,t)
  }),false);
}
function dots(pts,color,opacity=1) {
  if(!pts.length) return;
  let d='';
  for(const [x,y,a] of pts) d+='M'+pt([x,y])+'h'+f(a*2)+' ';
  P(d,'none',color,.7,opacity);
}
function stipple(count,fn,color,opacity,width=.78){
  let d='';
  for(let i=0;i<count;i++){
    const t=fn(i); if(!t)continue;
    const [x,y,dx=0.1,dy=0]=t;
    d+='M'+pt([x,y])+'l'+pt([dx,dy]);
  }
  if(d)P(d,'none',color,width,opacity)
}
function groupClip(id){G('clip-path="'+url(id+'Clip')+'"')}
function shape(id,d){emit('<path id="ma'+id+'" d="'+d+'"/><clipPath id="ma'+id+'Clip"><use href="#ma'+id+'"/></clipPath>')}
function grad(id,x,y,r,colors) {
  emit('<radialGradient id="ma'+id+'" cx="'+x+'%" cy="'+y+'%" r="'+r+'%">');
  colors.forEach(([p,c,o=1])=>tag('stop','offset="'+p+'%" stop-color="'+c+'"'+(o==1?'':' stop-opacity="'+o+'"')));
  emit('</radialGradient>')
}
emit('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 480" stroke-linecap="round" stroke-linejoin="round">');
emit('<defs>');
grad('Body',41,37,64,[[0,'#f0f8e5'],[31,'#a6e0ce'],[57,'#46a593'],[74,'#158277'],[87,'#006062'],[100,'#044452']]);
grad('Edge',43,40,62,[[0,'#d8ede0',.05],[44,'#def0e4',.05],[79,'#519f97',.24],[96,'#007572',.65],[100,'#116465',.6]]);
grad('Nucleus',37,26,79,[[0,'#389b92'],[28,'#197c78'],[57,'#046468'],[85,'#03434f'],[100,'#032f41']]);
grad('Vesicle',40,33,66,[[0,'#fbfdf0'],[50,'#e7f4e1'],[79,'#b8e1d2'],[100,'#6ab1a8']]);
grad('Pill',32,22,85,[[0,'#e2efcf'],[35,'#79bdb0'],[76,pine],[100,deep]]);
grad('Grain',26,22,86,[[0,'#84c1ae'],[30,'#368b80'],[78,deep],[100,ink]]);
grad('Plasma',39,38,67,[[0,'#fff9df'],[30,'#f8d2aa'],[62,'#eba774'],[80,'#ce7044'],[93,'#a9492c'],[100,'#86331f']]);
grad('Hof',48,50,50,[[0,'#fffce8'],[40,'#fff7de'],[74,'#ffefcd',.79],[100,'#ffe8c3',0]]);
grad('Clock',35,28,77,[[0,'#e19a66'],[28,'#cc7648'],[61,'#a7492e'],[88,'#812a1c'],[100,'#5b221c']]);
grad('Disc',40,34,64,[[0,'#fcf5e9'],[31,'#f7e7d1'],[51,'#edc399'],[75,'#e0ac8c'],[100,'#bd775c']]);
grad('Wash',50,50,50,[[0,ink,.32],[78,pine,.1],[100,pine,0]]);
// The macrophage membrane, nuclear invagination and the plasma cell membrane
const body=[
[32,247],[31,236],[45,238],[60,240],[85,231],[100,219],[109,205],[103,193],[93,187],[89,175],[93,169],[107,172],[126,177],[139,173],[146,162],[145,143],[137,126],[132,110],[127,105],[129,99],[141,104],[154,121],[170,131],[183,131],[198,122],[204,112],[199,100],[201,90],[211,86],[225,90],[244,104],[259,108],[274,100],[282,83],[285,66],[281,50],[284,46],[296,56],[299,67],[297,83],[301,91],[314,92],[334,77],[349,60],[361,54],[382,52],[397,46],[419,31],[434,31],[422,37],[408,52],[396,58],[375,67],[360,84],[352,105],[351,119],[360,134],[356,159],[362,179],[362,191],[358,203],[364,218],[375,238],[390,249],[409,268],[432,278],[450,283],[463,282],[478,289],[501,288],[516,290],[536,285],[559,276],[551,285],[529,296],[507,302],[494,310],[461,313],[440,315],[422,320],[415,331],[419,340],[445,345],[464,358],[466,369],[455,372],[436,369],[414,369],[396,374],[383,386],[383,401],[392,415],[388,417],[374,407],[368,393],[355,387],[332,385],[310,395],[303,411],[302,439],[295,452],[284,456],[279,451],[281,427],[274,410],[263,405],[242,405],[217,396],[207,398],[188,415],[168,420],[155,415],[154,407],[164,393],[165,384],[158,377],[142,375],[132,378],[106,395],[86,401],[77,399],[80,394],[97,384],[108,371],[110,358],[99,345],[87,342],[69,341],[53,346],[35,347],[30,337],[36,326],[61,316],[80,315],[91,305],[94,292],[86,278],[73,265],[51,259]];
const nucleus=[[160,195],[175,182],[192,176],[218,171],[232,165],[253,163],[270,168],[296,181],[309,201],[307,217],[299,228],[287,232],[270,228],[256,228],[241,236],[240,248],[257,261],[271,274],[271,296],[256,317],[233,325],[215,333],[191,331],[170,320],[152,304],[143,280],[134,259],[135,240],[143,221],[147,207]];
const plasma=[[378,174],[379,151],[387,129],[404,107],[429,89],[457,76],[486,70],[518,68],[544,73],[568,83],[587,99],[604,119],[614,141],[619,165],[617,192],[607,213],[591,235],[568,252],[544,264],[516,271],[483,273],[456,268],[434,259],[412,244],[394,224],[383,202]];
shape('M',curve(body));
shape('N',curve(nucleus));
shape('P',curve(plasma));
shape('C',lobe(547,174,57,58,.031,26,2.1));
emit('</defs>');

// Construction lines and peripheral erythrocytes
trans(342,237,-13);
G('opacity=".52"');
E(0,0,308,190,'none','#91aba4',.78);
G('stroke-dasharray="1 5"');
E(0,0,297,181,'none','#618e88',.87);
end();
for(let i=0;i<180;i++){
  const t=i*tau/180;
  if(i>59&&i<91||i>120&&i<132)continue;
  const a=i%15===0?7.8:i%5===0?4:1.8;
  P('M'+pt(el(0,0,310,192,t))+'L'+pt(el(0,0,310+a,192+a,t)),'none','#809f97',i%15===0?.92:.53);
}
end();end();
function axis(x,y,b=6){
  G('stroke="#79968e" opacity=".75" fill="none" stroke-width=".8"');
  tag('path','d="M'+pt([x-b,y])+'h'+b*2+' M'+pt([x,y-b])+'v'+b*2+'"');end()
}
axis(77,147,5);axis(307,27,4);axis(648,264,6);axis(489,397,4);
function disc(x,y,d,s,sy,op){
  G('opacity="'+op+'" transform="'+rot(x,y,d)+' scale('+s+' '+sy+')"');
  const edge='M-48 -2C-49 -20 -31 -34 -10 -34C12 -35 51 -29 50 -5C51 17 32 35 5 36C-22 36 -47 24 -48 -2Z';
  P(edge,url('Disc'),'#b2674d',1.4);
  P('M-48 -2C-44 26 -11 31 13 27C38 23 48 12 49 -5C51 17 32 35 5 36C-22 36 -47 24 -48 -2','#bc7756','#aa6542',1);
  P('M-45 -11C-34 -39 25 -40 43 -16C21 -31 -21 -34 -45 -11',rice);
  for(let k=0;k<8;k++){
    P(arc(0,-3,47-k*2.8,31-k*2.25,r(-.5,.7),r(2.6,3.7),.7,.5),'none',k%3==0?rice:rus,.7,.64);
  }
  P('M-22 -8C-15 -20 15 -21 23 -7C18 3 -7 9 -22 -4Z','#f6dfc3',mah,.91);
  P('M-24 -5C-14 7 14 6 23 -7C17 13 -16 13 -24 -5',rice);
  P('M-22 -8C-15 -20 16 -21 23 -7C13 -14 -11 -12 -22 -5','#b76b4f');
  end()
}
disc(68,87,27,.81,.77,.32);
disc(562,371,-27,1,.81,.34);
disc(627,314,32,.54,.39,.2);

// Tapered edges and isolated grains at the intercellular boundary
function tendril(d,t='') {
  P(d,pine,deep,.72);
  if(t)P(t,'none',mint,.75)
}

tendril('M375 61C405 48 422 79 452 46Q428 73 396 62Q376 59 367 72Z','M377 63C402 46 421 74 445 53');
tendril('M442 315Q400 333 449 330C464 330 469 326 475 324Q456 337 411 335Q405 307 442 315Z','M422 332Q443 333 460 330');
tendril('M154 380Q128 418 85 422Q130 415 152 370Z','M116 414Q133 405 146 389');
tendril('M505 293C544 292 567 260 575 244C561 268 544 292 513 297Z','M526 289Q549 281 560 267');

// Watercolor washes and radial striations
U('M',url('Body'),deep,1.9);
groupClip('M');
U('M',url('Edge'));
E(233,259,125,110,url('Wash'));
function expanded(pts,cx,cy,rx,ry,k) {
  return pts.map(([x,y],i)=>{
    const t=Math.atan2(y-cy,(x-cx)*ry/rx);
    return [(1-k)*x+k*(cx+rx*cos(t)),(1-k)*y+k*(cy+ry*sin(t))]
  });
}
for(let i=1;i<14;i++){
  const k=i**1.25*.014;
  let pts=expanded(body,235,255,86,90,k);
  for(let lo=0;lo<pts.length-2;){
    const n=round(r(7,20));
    if(i<5||rand()>.26)P(curve(pts.slice(lo,lo+n),false),'none',i%3==1?pale:pine,i<3?1.25:.72,i<3?.58:i<6?.38:.25);
    lo+=n;
  }
}
function shade(pts,c1,c2){
  P(curve(pts),c1,'none',0,.2);
  const h=pts[0], l=pts[pts.length-1];
  P(curve(pts.slice(0,Math.ceil(pts.length/2)),false),'none',c2,1.8,.41);
}
shade([[56,246],[111,226],[131,203],[168,178],[200,170],[153,207],[109,246],[77,250]],pale,white);
shade([[232,119],[272,115],[307,109],[345,86],[322,128],[300,138],[278,130]],white,pale);
shade([[347,196],[357,234],[380,269],[428,291],[458,299],[412,301],[377,285],[348,247]],pale,mint);
shade([[137,353],[154,355],[194,374],[226,381],[171,380],[153,367]],deep,deep);
shade([[253,398],[288,386],[337,367],[356,356],[387,342],[374,371],[333,386],[300,401],[290,433],[279,401]],deep,mint);
function bundle(a,b,n=7,col=deep,light=pale,op=.56){
  for(let i=0;i<n;i++){
    let k=i/(n-1);
    let pts=a.map(([x,y],j)=>[(1-k)*x+k*b[j][0],(1-k)*y+k*b[j][1]]);
    P(curve(pts,false),'none',i%3===0?light:col,i%3===0?1.08:.7,op)
  }
}
bundle([[29,240],[67,250],[112,227],[136,197]],[[37,249],[64,259],[120,254],[140,257]],9);
bundle([[139,118],[158,150],[176,157],[217,131]],[[147,140],[155,166],[181,173],[215,152]],5);
bundle([[205,93],[217,114],[240,119],[268,118]],[[202,95],[225,132],[245,134],[264,143]],5);
bundle([[287,51],[292,94],[281,108],[266,119]],[[294,57],[296,91],[301,109],[312,113]],6);
bundle([[407,45],[352,77],[327,101],[312,129],[310,168]],[[381,66],[355,92],[343,115],[359,159],[335,191]],9);
bundle([[344,198],[366,249],[406,278],[441,290],[472,295],[525,294],[548,282]],[[316,221],[334,264],[383,302],[434,312],[462,310],[521,304],[555,285]],12);
bundle([[471,370],[440,358],[412,357],[378,344],[360,309]],[[465,372],[441,366],[402,368],[368,380],[331,385]],9);
bundle([[392,413],[377,390],[370,383],[348,383]],[[387,417],[360,390],[342,389],[326,397]],4);
bundle([[294,448],[288,410],[275,388],[247,381]],[[298,433],[298,403],[317,379],[343,359]],7);
bundle([[87,401],[120,379],[138,357],[126,319]],[[97,401],[137,373],[167,365],[189,370]],7);
bundle([[41,343],[81,326],[108,329],[143,358]],[[57,330],[92,316],[103,301],[101,279]],5);
bundle([[186,413],[194,402],[188,385],[172,370]],[[156,410],[175,400],[175,383],[148,368]],4);
stipple(2700,()=>[r(53,441),r(92,407),r(-.6,.6),r(-.55,.55)],deep,.45,.93);
stipple(1190,()=>[r(20,506),r(78,431),r(-.4,.9),r(-.5,.8)],white,.5,.87);
for(let i=0;i<100;i++){
  const amt=rand();
  const [x,y]=el(231,260,r(90,217),r(80,151),i*.971);
  if(x<110&&y<166||x>359&&y<254)continue;
  const a=r(.7,2.7);
  C(x,y,a,pick([deep,pine,pale,mint]),'none',0,.7)
}
end();
U('M','none','#01484e',1.45);

// Fine organelles. Repeated forms are stored once as reusable outlines.
emit('<defs>');
for(let variant=0;variant<4;variant++){
  const id=['Water','Dense','Grainy','Ring'][variant];
  G('id="ma'+id+'"');
  let edge=lobe(0,0,10,9.4,.044,10,.7);
  P(edge,variant===1?url('Pill'):variant===2?url('Grain'):url('Vesicle'),deep,.8);
  P('M-8.9 2Q-11 -6 -2 -9C-7 -7 -8 -4 -8.9 2',white);
  P('M-7 4Q-2 10 5 6C10 3 9 -3 8.8 -4M1 9Q9 8 10 1','none',deep,.62,.72);
  if(variant===0){
    P('M-7 -1Q-7 -6 -1 -7Q-5 -4 -7 -1',white,white,.85);
    C(4.5,3.2,1.05,mint,deep,.5);
  }
  if(variant===1){
    P(arc(.2,.5,6.6,6.7,.13,4.8,.4),'none',mint,1.1);
    P(arc(.2,.5,5.3,5.2,-2.5,2.1,.4),'none',ink,.72);
    C(.2,-.3,3.7,deep,ink,.5); C(-.9,-2,1.1,mint)
  }
  if(variant===2){
    C(-3.2,-3.7,1.8,pale);C(0,-5,1,mint);
    P(arc(0,0,6.2,6.2,-.18,2.4),'none',mint,.87);
  }
  if(variant===3){
    for(let i=0;i<10;i++){
      const [x,y]=el(0,0,5.65+1.22*sin(i),5.5+.84*cos(i),i*.628+.12*sin(i));
      C(x,y,r(.7,1.2),i%3?mint:pale,deep,.45);
    }
    C(-1.5,.7,2.1,url('Grain')); C(.8,-1.8,.87,pine);
  }
  end();
}
G('id="maMito"');
const shell='M-20 -3C-19 -11 -11 -10 -4 -8C3 -6 6 -8 14 -7C21 -6 22 4 16 7C8 11 4 6 -4 7C-14 9 -22 6 -20 -3Z';
P(shell,url('Pill'),deep,1.3);
P('M-18 -3C-16 -9 -10 -8 -4 -6C4 -4 7 -7 14 -5C18 -3 19 3 14 5C7 8 3 3 -4 5C-13 7 -19 4 -18 -3',pine,pale,1.25);
P('M-17 1Q-14 -5 -14 0T-11 1C-10 -2 -12 -6 -9 -6S-9 2 -7 2S-7 -4 -5 -4S-4 3 -2 3S-2 -3 0 -3S1 2 3 2S3 -4 5 -4S6 3 8 3S8 -4 11 -4S10 4 13 4Q14 0 17 -1','none',pale,1.06);
P('M-19 -3Q-18 -11 -6 -8M5 -7Q17 -11 19 -4','none',white,1.04);
end();emit('</defs>');
function feature(id,x,y,s,d=0,aspect=1) {
  tag('use','href="#ma'+id+'" transform="'+rot(x,y,d)+' scale('+s+' '+(round(s*aspect*100)/100)+')"')

}
function chains(pts,s=1){
  for(const [x,y,sc,id='Grainy'] of pts)feature(id,x,y,round(s*sc*100)/100,r(-35,35),r(.86,1.03))
}
function membrane(d,b=4,light=pale,dark=deep,o=.87,spots=true) {
  P(d,'none',dark,b,o);
  P(d,'none',light,b*.49,o);
  if(spots) tag('path','d="'+d+'" fill="none" stroke="'+dark+'" stroke-width="1.06" stroke-dasharray=".26 4.7" opacity=".97"')
}
groupClip('M');
// Golgi stack
for(let i=0;i<6;i++){
  const x=258+4.1*i, y=245+i*1.3;
  membrane('M'+pt([x+2*i,y-9-i*.6])+'q-6 4 -1 10t'+pt([5,10+2.2*i]),3.5,i%2?pale:mint,deep,.86,false);
}
for(let i=0;i<7;i++){
  const x=303+5*i;
  membrane('M'+pt([x,257+2*i])+'c9 17 8 29 -1 43s-12 19 -10 29',3.3,pale,pine,.84,i%2===0);
}
for(let i=0;i<6;i++)membrane('M'+pt([174-i*4,183-i*3])+'q-22 9 -31 24t'+pt([-8-i*3,25+i*3]),3.2,pale,pine,.71,i%2===0);
for(let i=0;i<5;i++)membrane('M'+pt([143-2*i,305+5*i])+'q14 24 34 30t'+pt([48+i*5,-1]),3.4,pale,deep,.71,i%2===0);
for(let i=0;i<4;i++)membrane('M'+pt([308+i*4,186-8*i])+'q15 -12 14 -28t'+pt([9-i, -19+i]),3.3,pale,deep,.68,false);
// Mitochondria
feature('Mito',212,148,.88,-17,.87);
feature('Mito',117,275,1.05,72,.85);
feature('Mito',246,347,1.02,-23,.95);
feature('Mito',345,294,1.04,97,.88);
feature('Mito',324,221,.74,64,.91);
feature('Mito',361,339,.89,-34,.93);
// Larger phagosomes and lysosomal vesicles
feature('Water',288,142,1.9,25,.95);
P('M273 141q4 -12 16 -13M297 132q9 8 1 20','none',mint,1.47,.74);
P('M279 148q4 6 14 3','none',pine,.59,.64);
C(286,138,1.45,pale); C(282,143,2.6,mint,pine,.66); C(290,134,1.33,pale,pine,.55);C(294,137,1.23,mint,pine,.62);C(286,148,1.31,pine);

feature('Ring',287,301,1.41,20,.84);
feature('Dense',283,302,.41,20);
feature('Grainy',289,299,.23,20);
feature('Dense',193,360,1.3,-21,.96);
feature('Water',335,192,1.06,-14,.95);
feature('Ring',114,240,1.13,-22,.86);
feature('Water',145,332,1.26,-6,.9);
feature('Water',318,349,1.78,8,.93);
feature('Dense',366,274,1.12,28,.85);
chains([
  [160,151,.42,'Water'],[170,143,.29],[173,157,.61,'Dense'],[184,150,.33],
  [190,161,.45],[131,191,.68,'Ring'],[135,203,.33],[116,204,.51,'Dense'],
  [93,251,.46],[106,252,.24],[93,263,.76,'Water'],[83,244,.26],
  [124,297,.22],[117,309,.88,'Dense'],[106,318,.44],[128,318,.35,'Water'],
  [157,353,.55],[167,360,.75,'Water'],[159,365,.34],[181,378,.41],[196,379,.54,'Ring'],
  [219,369,.62,'Dense'],[235,374,.29],[259,363,.82,'Water'],[245,367,.25],[262,380,.42],
  [272,337,.88,'Dense'],[282,328,.41],[286,354,.61,'Water'],[277,347,.27],
  [304,373,.41],[319,377,.63,'Ring'],[344,353,.41],[341,332,.29],[353,321,.51,'Dense'],
  [388,351,.96,'Water'],[373,363,.47],[407,356,.33],[396,336,.47,'Dense'],[389,318,.74,'Ring'],
  [378,304,.35],[373,293,.43,'Water'],[390,274,.42],[422,299,.43],[431,302,.23,'Water'],
  [348,262,.56,'Water'],[341,252,.32],[345,236,.38,'Ring'],[338,211,.39],
  [309,241,.71,'Dense'],[300,250,.27],[299,258,.83,'Water'],[284,281,.34],[292,279,.49,'Dense'],
  [256,242,.36],[265,255,.3],[279,236,.24],[319,199,.27,'Dense'],[308,172,.53,'Ring'],
  [296,166,.3],[326,128,.44],[339,113,.28],[314,116,.82,'Dense'],[288,112,.35],
  [271,122,.53,'Ring'],[257,137,.67],[251,149,.32],[242,143,.51,'Water'],[232,129,.39,'Dense'],
  [216,113,.54,'Water'],[224,119,.21],[228,155,.23],[204,164,.24],[151,165,.32],
]);
end();

// Nuclear membrane and chromatin
emit('<defs>');
for(let i=0;i<4;i++){
  G('id="maCh'+i+'"');
  const d=lobe(0,0,12,8,.51,15,i+.84);
  P(d,ink,ink,.74,.91);
  P(lobe(-2,-1,9,5,.39,12,i+.4),'#00545a',pine,.6,.88);
  for(let j=0;j<13;j++) {
    const [x,y]=el(0,0,r(0,14),r(0,9),rand()*tau);
    C(x,y,r(.45,2.4),pick([ink,pine,ink,'#0d7071']))
  }
  stipple(24,()=>[r(-11,11),r(-8,8)],mint,.59,.93);
  end()
}
emit('</defs>');
U('N','#00515a',pine,9,.42);
U('N',url('Nucleus'),pale,4.6);
U('N','none',deep,2.6);
groupClip('N');
const middle=[[188,213],[195,208],[204,204],[227,198],[240,197],[251,196],[259,198],[264,198],[275,204],[273,205],[273,205],[266,206],[257,205],[242,203],[213,222],[207,235],[212,260],[217,268],[220,277],[217,281],[212,281],[208,284],[202,283],[195,273],[189,262],[182,246],[181,239],[181,231],[184,226],[187,218]];
for(let i=1;i<13;i++){
  const k=i/13;
  const path=nucleus.map(([x,y],j)=>[(1-k)*x+k*middle[j][0],(1-k)*y+k*middle[j][1]]);
  const tone=i%3===2?ink:mint;
  if(i<=3)P(curve(path),'none',tone,i===1?1.1:.71,.61);
  else for(let lo=0;lo<path.length-1;){
    const n=round(r(4,9));
    P(curve(path.slice(lo,lo+n),false),'none',tone,.68,i%3===2?.43:.3);
    lo+=n+round(r(0,3))
  }
}
for(let i=-105;i<65;i+=2.55){
  const x=208+i;
  P('M'+pt([x,158])+'q-19 24 -13 46t41 75q22 35 13 57','none',ink,.6,.37)
}
for(let [x,y,s,d] of [[160,212,.85,-39],[171,193,.78,-22],[184,191,.58,-13],[214,184,.93,-28],[258,173,.94,14],[280,189,1.2,42],[298,210,.88,64],[272,220,.65,0],[242,213,.84,-28],[231,223,.56,23],[231,250,.92,57],[253,271,.84,36],[259,291,1.17,115],[233,310,.94,-7],[214,320,1,9],[190,312,1.25,22],[162,292,.85,59],[154,265,1.2,97],[149,238,.76,-51],[198,245,.76,-52],[223,268,.74,66],[220,294,.61,37],[180,263,.54,-29],[248,192,.65,-2]])feature('Ch'+Math.floor(r(0,4)),x,y,s,d);
for(let i=0;i<130;i++){
  const x=r(138,308),y=r(171,335),a=r(.7,3.7);
  P(lobe(x,y,a,a*.78,.31,6),pick([pine,deep,ink,mint]),'none',0,.53)
}
stipple(1010,()=>[r(133,307),r(161,332),r(.1,.85),r(-.6,.7)],pale,.56,.78);
stipple(620,()=>[r(136,315),r(165,335),r(.1,.85),r(-.6,.7)],ink,.88,1.08);
function nucleolus(x,y,s){
  trans(x,y,0,s);
  P(lobe(0,0,16,15,.1,19,.8),ink,mint,.84,.76);
  P(lobe(-1,-1,13,12,.14,15,1.3),deep,ink,1.8);
  P(lobe(-2,-2,10,9,.23,15,.3),pine,ink,.66);
  P('M-10 1Q-11 -9 -2 -10T8 -4M-7 3Q-5 9 4 6T9 -1M-1 -6Q-6 -5 -4 -1T1 1T3 -2','none',mint,1,.8);
  stipple(40,()=>[r(-11,12),r(-10,11)],ink,.86,1.6);
  stipple(16,()=>[r(-10,10),r(-9,10)],mint,.9,1.1);
  end()
}
nucleolus(203,221,1.13);
nucleolus(190,278,.56);
end();
U('N','none',ink,1.1);
emit('<use href="#maN" fill="none" stroke="'+pale+'" stroke-width="1.26" opacity=".83" stroke-dasharray=".32 5.2 1.1 4.4 .4 5.4"/>');

// Copper plasma cell and rough endoplasmic reticulum
trans(-7,1);
U('P',url('Plasma'),mah,1.95);
groupClip('P');
for(let i=1;i<9;i++){
  const k=.014*i;
  P(curve(plasma.map(([x,y])=>[x*(1-k)+500*k,y*(1-k)+170*k])),'none',i%3===1?rice:mah,i%3===1?1.15:.7,i<5?.88:.55)
}
stipple(920,()=>[r(378,620),r(66,276),r(.05,.68),r(-.4,.4)],mah,.78,.94);
stipple(590,()=>[r(378,620),r(66,276),r(.05,.7),r(-.4,.4)],rice,.97,.96);
function rough(t0,t1,i,p=0,phase=0){
  const n=Math.ceil((t1-t0)*4.15);
  const map=(k)=>Array.from({length:n+1},(_,j)=>{
    const t=t0+(t1-t0)*j/n;
    const w=1.7*sin(4*t+phase)+1.1*sin(6*t+p)+.7*sin(11*t+.33*i)+k;
    const x=(111-7.1*i+w)*cos(t),y=(89-7.2*i+w)*sin(t);
    return [498+x*.969+y*.243+i*.5,170+y*.969-x*.243+i*.36];
  });
  const d=curve(map(0),false);
  P(d,'none',i%2?mah:rus,5.4,.95);
  P(d,'none',i>4?rice:sand,3.2,.95);
  const t=map(.73);
  P(curve(t,false),'none',i%2?sand:rice,.86,.93);
  for(const k of [2.75,-2.75])tag('path','d="'+curve(map(k),false)+'" fill="none" stroke="'+umber+'" stroke-dasharray=".28 '+f(r(2.85,3.6))+'" stroke-width="1.12"');
  for(let j of [0,n])C(...t[j],1.72,rice,rus,.98);
}
for(let i=0;i<7;i++){
  rough(3.32+.12*sin(1.25*i),5.67-i*.12+.12*sin(1.8*i),i,2,.2);
  rough(.64+.17*i+.12*sin(i*1.7),3.12-.15*i+.067*cos(i),i,.55,1.4);
}
for(let i=0;i<3;i++)rough(5.82+i*.045,6.75-i*.08,i,1,.2);
E(474,174,49,44,url('Hof'));
for(let i=0;i<5;i++){
  const x=445+i*5,y=151+i*2;
  const d='M'+pt([x,y])+'q-19 24 -3 '+(43-3*i)+'q5 9 18 '+(11-i*1.4);
  membrane(d,3.85,rice,rus,.91,false);
}
for(const [x,y,a] of [[406,170,3.8],[394,179,1.9],[418,188,3.1],[412,181,1.4],[424,195,1.9],[428,211,3.2],[441,221,2.1],[452,229,1.2],[465,213,1.6],[479,203,3.2],[481,212,1.4],[451,145,2.8],[469,157,1.2],[475,146,2],[484,146,2.8],[452,135,3.1],[460,138,1],[461,147,1.3],[548,91,4.1],[564,99,1.8],[571,104,2.7],[573,239,2.6],[584,226,3.1],[593,221,1.8]]){
  C(x,y,a,a>3?sand:rus,mah,.97);
  C(x-a*.29,y-a*.26,a*.42,rice);
}
for(let i=0;i<64;i++){
  let [x,y]=el(459,175,r(13,52),r(10,40),i*1.76);
  C(x,y,r(.35,1.28),pick([umber,rus,rus,sand]),'none',0,.6)
}
end();
U('P','none',mah,1.66);

// Eccentric nucleus with clumped peripheral chromatin
U('C',umber,mah,7.5,.72);
U('C',url('Clock'),rice,4.8);
U('C','none',umber,2.4);
groupClip('C');
for(let i=0;i<9;i++){
  P(lobe(547,174,54-i*2.7,55-i*2.7,.035+.003*i,26,2.1),'none',i%3===0?rice:umber,i%3===0?.89:.78,i<4?.76:.46)
}
for(let i=0;i<42;i++){
  let t=i*tau/42;
  let a=r(12,29);
  P('M'+pt(el(543,173,a,a,t))+'Q'+pt(el(546,172,42,42,t+.137))+' '+pt(el(547,174,58,58,t)),'none',i%3?mah:rice,.7,.64)
}
for(let i=0;i<9;i++){
  const t=i*tau/9+r(-.1,.1);
  let [x,y]=el(547,174,r(38,43),r(39,43),t);
  trans(x,y,t*360/tau,r(.8,1.08));
  P(lobe(0,0,11,13,.39,14,i),umber,umber,.82);
  P(lobe(-8,1,10,6,.28,12,i),umber,umber,.82);
  for(let j=0;j<4;j++){
    const a=r(2.8,6.1);
    P(lobe(r(-12,5),r(-6,9),a,a*.83,.29,7),pick([mah,'#4c1c18',umber]))
  }
  stipple(36,()=>[r(-17,10),r(-11,11)],sand,.65,1);
  end()
}
for(let i=0;i<99;i++){
  const a=r(13,56),t=r(0,tau),b=r(.8,3);
  const [x,y]=el(547,174,a,a,t);
  P(lobe(x,y,b,b*.85,.31,6),pick([mah,umber,rus,mah,sand]),'none',0,.72)
}
P(lobe(541,172,16,14,.22,15,2.3),mah,umber,1.05,.74);
P(lobe(540,171,11,12,.17,15,.8),umber,umber,.82);
P(lobe(541,171,8,8,.17,16,1.3),mah,sand,.86);
P('M536 170q3 -7 7 -3t-1 7q-6 1 -4 -2','none',sand,1);
stipple(740,()=>[r(489,605),r(114,236),r(.05,.55),r(-.48,.48)],rice,.68,.75);
stipple(510,()=>[r(489,605),r(114,236),r(.05,.55),r(-.48,.48)],umber,.86,1.01);
end();
U('C','none',umber,1.18);
emit('<use href="#maC" fill="none" stroke="'+sand+'" stroke-width="1.23" stroke-dasharray=".38 4.45 1 5.4"/>');
end();

for(const [x,y,s,c] of [
[369,103,2.12,0],[380,108,1.62,1],[383,94,2.71,0],[392,87,1.5,0],[376,78,.96,1],[398,76,1.37,1],
[363,139,1.3,0],[364,153,2.6,0],[364,160,1,1],[367,181,1.4,1],[365,198,1.27,0],[368,203,2.38,1],
[373,213,1.71,0],[378,225,1.16,0],[389,239,1.08,1],[407,252,1.5,0],[416,261,1.3,1],
[479,281,1.4,1],[500,281,1.18,0],[521,278,2.5,1],[527,279,1.3,0],[539,271,1.45,0],
[548,265,2.68,0],[545,272,.95,1],[555,260,.76,1],[370,125,.8,1],[373,119,1.27,1]
]){
 C(x,y,s,c?rus:pine,'none',0,.93);
 if(s>2)C(x-s*.26,y-s*.37,s*.34,c?sand:mint)
}
for(const [x,y,a] of [[52,191,1],[57,197,1.75],[47,201,.7],[65,220,2.4],[182,109,1.34],[175,91,1.87],[309,44,1],[312,52,1.9],[322,60,.9],[70,289,1.25],[78,279,2.25],[353,404,2.36],[365,423,1.27],[345,429,.92],[126,414,.8],[105,424,2.29],[89,429,1.04],[587,248,1.75],[591,240,.86],[601,244,1.91],[446,325,1.47],[458,339,1.01],[462,322,1.94]]){
 C(x,y,a,mint,deep,.71,.9)
}

emit('</svg>');
const xml=out.join('\n').replace(/ d="([^"]+)"/g,(_,p)=>' d="'+p.replace(/ -/g,'-').replace(/ ([a-zA-Z])/g,'$1').replace(/([^\d])0\./g,'$1.')+'"');
writeFileSync(join(__dirname,'../src/marrow.svg'),xml);


