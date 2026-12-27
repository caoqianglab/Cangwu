const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
(async()=>{
 process.chdir(path.join(__dirname,'..'));
 fs.mkdirSync('Preview',{recursive:true});
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1440,height:920}});
 p.on('pageerror',e=>console.error(e));p.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(0,200))});
 await p.goto(pathToFileURL(path.resolve('Cangwu.html')).href);
 const shot=async k=>{await p.screenshot({path:'Preview/'+k+'.png'});console.log(k,await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.scrollHeight,document.querySelector('dialog')?.open]))};
 await shot('Workspace');await p.click('[data-act=demo]',{timeout:4000});await shot('Response');
 for(const v of ['course','matrix','pool','ledger']){await p.click('#dock [data-val="'+v+'"]');await shot(v)}
 await p.setViewportSize({width:390,height:844});await p.click('#dock [data-val=plane]');await shot('Phone');
 await p.reload();await shot('Mobile');
 await p.setViewportSize({width:1366,height:768});await shot('Laptop');
 }finally{await b.close()}
})();
