const fs = require('fs');
(async () => {
  const e = await require('./node-engine').load(true);
  console.log('heap pulito', e.clean, e.M.HEAPU8.length / 1e6);
  e.reset([]);
  const r = e.call(['pdftex', '-ini', '-etex', '-jobname=pdflatex', '-progname=pdflatex', '-translate-file=cp227.tcx', '-interaction=nonstopmode', '*pdflatex.ini']);
  console.log(r.code, r.out.slice(-1500));
  const log = e.text('pdflatex.log'); console.log([...log.matchAll(/.*(l@\w+ ?=.*|hyphenation trie.*|not found.*)/g)].map(m => m[0]).slice(0, 60).join('\n'));
  const f = e.read('pdflatex.fmt', true); if (f) { fs.writeFileSync(process.env.TEXWORK + '/dist/web2c/pdflatex.fmt', f); console.log('fmt', f.length); }
})().catch(e => { console.error(e); process.exit(1) });
