const fs=require('fs');const N=require('./node-engine');
(async()=>{const e=await N.load(process.argv[2]==='dist');const names=process.argv[3]?process.argv[3].split(','):fs.readdirSync(__dirname+'/samples').filter(f=>f.endsWith('.tex')&&f!='errori.tex').map(f=>f.slice(0,-4));
const bib='@book{knuth,author={Donald Knuth},title={The TeXbook},year={1984},publisher={AW}}';const op={};
for(const n of names){const t=Date.now();e.opened=new Set();if(N.loaded)N.loaded.length=0;
const r=await e.compile([{path:'main.tex',contents:fs.readFileSync(__dirname+'/samples/'+n+'.tex')},{path:'rif.bib',contents:bib}]);
op[n]=[...e.opened];fs.writeFileSync(process.env.TEXWORK+'/out-'+n+'.log',r.log);if(r.pdf)fs.writeFileSync(process.env.TEXWORK+'/out-'+n+'.pdf',r.pdf);
console.log('==',n,'pdf',r.pdf?.length,'code',r.code,'pass',r.passes,Date.now()-t+'ms','pacchi',N.loaded?.length, r.extra.map(x=>x.tool+': '+x.log.slice(0,100).replace(/\n/g,' ')).join());
if(r.missing.length)console.log(JSON.stringify(r.missing));console.log((r.log.match(/^(\S+:\d+: .*|! .*|.*not loadable.*|Package babel Warning: No hyph.*)/gm)||[]).slice(0,12).join('\n'));}
if(process.argv[2]==='dist')fs.writeFileSync(process.env.TEXWORK+'/opened.json',JSON.stringify(op));process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
