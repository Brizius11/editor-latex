// La pagina unisce questo file a fflate, engine, busytex e biber in un unico worker.
// Worker di compilazione: riceve i file del progetto, restituisce PDF e log.
'use strict';
let base, eng, pending = new Map(), seq = 0, biberKit = null;
const say = (type, o = {}, tr) => postMessage({ type, ...o }, tr || []);
const gunzip = u8 => u8[0] === 31 && u8[1] === 139 ? fflate.gunzipSync(u8) : u8;
// Chiede un file alla pagina (strada di riserva quando il worker non può scaricare da solo)
const ask = name => new Promise((ok, no) => { const id = ++seq; pending.set(id, { ok, no }); say('need', { id, name }); });

let syncOk = true;
function readPack(name) {
  if (!syncOk) return null;
  try {
    const x = new XMLHttpRequest(); x.open('GET', base + 'tex/' + name, false); x.responseType = 'arraybuffer'; x.send();
    if (x.status && x.status !== 200 || !x.response || !x.response.byteLength) throw new Error('HTTP ' + x.status);
    say('step', { text: 'Scarico i pacchetti LaTeX richiesti…' });
    return gunzip(new Uint8Array(x.response));
  } catch { syncOk = false; return null; }
}

async function runBiber(bcf, files) {
  if (!biberKit) {
    say('step', { text: 'Scarico biber per la bibliografia…' });
    const [wasm, data] = await Promise.all(['biber-wasm.bin', 'biber-data.bin'].map(ask));
    biberKit = { wasm: await WebAssembly.compile(gunzip(wasm)), data: gunzip(data) };
  }
  let log = '';
  const realFetch = self.fetch;
  self.fetch = async () => new Response(biberKit.data);
  try {
    const M = await biber({
      noInitialRun: true, locateFile: p => p,
      instantiateWasm(imp, ok) { WebAssembly.instantiate(biberKit.wasm, imp).then(i => ok(i, biberKit.wasm)); return {}; },
      print: t => log += t + '\n', printErr: t => log += t + '\n',
    });
    const W = '/home/web_user/biber', FS = M.FS; FS.chdir(W);
    FS.writeFile(W + '/main.bcf', bcf);
    for (const f of files) if (/\.bib$/.test(f.path)) {
      const p = f.path.split('/'); let c = W;
      for (const d of p.slice(0, -1)) { c += '/' + d; if (!FS.analyzePath(c).exists) FS.mkdir(c); }
      FS.writeFile(W + '/' + f.path, f.contents);
    }
    try { M.callMain(['/opt/perl-wasm/bin/biber', '--output-format=bbl', '--outfile=main.bbl', '--nolog', 'main.bcf']); }
    catch (e) { if (typeof e.status !== 'number') log += '\nERROR - ' + e; }
    return { log, bbl: FS.analyzePath(W + '/main.bbl').exists ? FS.readFile(W + '/main.bbl') : null };
  } finally { self.fetch = realFetch; }
}

async function compile({ job, files }) {
  const t = Date.now();
  for (; ;) {
    try {
      const r = await eng.compile(files, { step: text => say('step', { text }), biber: runBiber });
      return say('done', { job, ...r, ms: Date.now() - t }, [r.pdf, r.sync].filter(Boolean).map(b => b.buffer));
    } catch (e) {
      if (!(e instanceof NeedPack)) throw e;
      say('step', { text: 'Scarico i pacchetti LaTeX richiesti…' });
      eng.addPack(e.pack, gunzip(await ask(eng.index.packs[e.pack][0])));
    }
  }
}

onmessage = async ({ data: m }) => {
  try {
    if (m.type === 'file') {
      const p = pending.get(m.id); pending.delete(m.id);
      m.error ? p.no(new Error(m.error)) : p.ok(new Uint8Array(m.data));
    } else if (m.type === 'init') {
      base = m.base; const F = m.files;
      const wasm = await WebAssembly.compile(gunzip(new Uint8Array(F['busytex-wasm.bin'])));
      const index = JSON.parse(new TextDecoder().decode(gunzip(new Uint8Array(F['index.bin']))));
      eng = new TexEngine({ factory: busytex, wasm, index, readPack });
      eng.addPack(0, gunzip(new Uint8Array(F['core.bin'])));
      await eng.init();
      const names = new Set();
      for (const [d, fs] of Object.entries(index.dirs)) if (d.startsWith('tex/')) for (const f of fs) if (/\.(sty|cls)$/.test(f[0])) names.add(f[0]);
      say('ready', { packages: [...names] });
    } else if (m.type === 'compile') await compile(m);
  } catch (e) { say('crash', { job: m.job, text: String(e && e.message || e) }); }
};
