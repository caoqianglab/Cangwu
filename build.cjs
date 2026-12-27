const fs=require('node:fs'),path=require('node:path');
process.chdir(__dirname);
function read(name){return fs.readFileSync(path.join('src',name),'utf8').replace(/^\uFEFF/,'')}
const js=['stats','data','model','charts','output','app'].map(n=>read(n+'.js')).join('\n;\n');
const doc=read('index.html').replace('/*STYLE*/',()=>read('style.css')).replace('<!--PLATE-->',()=>read('marrow.svg').replace(/<\?xml.*?\?>/,'')).replace('/*JS*/',()=>js.replace(/<\/script/gi,'<\\/script'));
new Function(js);
fs.writeFileSync('Cangwu.html',doc);
require('./src/stats.js');require('./src/data.js');require('./src/model.js');
fs.mkdirSync('Data',{recursive:true});
fs.writeFileSync('Data/Blank template.csv','\ufeff'+MRData.csv([]));
const demo=MRData.csv(MR.synthetic());
const check=MRData.parse(demo);
if(check.issues.length)throw Error(JSON.stringify(check.issues.slice(0,2)));
fs.writeFileSync('Data/Synthetic example.csv','\ufeff'+demo);
console.log('Cangwu.html • '+Buffer.byteLength(doc)+' bytes • synthetic QA fixture '+check.rows.length+' rows');
