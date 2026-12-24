// Motore pdfLaTeX (busytex, TeX Live in WebAssembly). Usato dal worker del browser e dai test Node.
// I file di TeX Live sono raccolti in "pacchi": un pacco si scarica solo quando TeX apre uno dei suoi file.
(function (root) {
  const DIST = '/texlive/texmf-dist', WORK = '/work', HEAD = 2 ** 26;
  class NeedPack extends Error { constructor(p) { super('pacco mancante: ' + p); this.pack = p; } }

  class TexEngine {
    // readPack(nome): Uint8Array già decompresso, oppure null se non è ancora disponibile
    constructor({ factory, wasm, index, readPack, onLine }) {
      Object.assign(this, { factory, wasm, index, readPack, onLine });
      this.packs = new Map(); this.opened = new Set();
    }
    async init() {
      const me = this;
      this.out = [];
      const M = {
        thisProgram: '/bin/busytex', noInitialRun: true,
        preRun: [() => Object.assign(M.ENV, {
          TEXMFCNF: DIST + '/web2c', TEXMFLOG: '/tmp/texmf.log', TEXLIVE_REMOTE_ENDPOINT: '',
        })],
        instantiateWasm(imports, ok) {
          WebAssembly.instantiate(me.wasm, imports).then(i => ok(i, me.wasm)).catch(e => me.fail && me.fail(e));
          return {};
        },
        print: t => { me.out.push(t); me.onLine && me.onLine(t); },
        printErr: t => { me.out.push(t); },
        setStatus() { }, monitorRunDependencies() { },
      };
      const failed = new Promise((_, no) => { me.fail = no; });
      this.M = await Promise.race([this.factory(M), failed]);
      const FS = this.FS = this.M.FS;
      this.mkdirs('/bin'); FS.writeFile('/bin/busytex', ''); FS.chmod('/bin/busytex', 0o755);
      this.mountIndex();
      const open = FS.open;
      FS.open = function (path, flags, mode) {
        const s = open.call(FS, path, flags, mode);
        if (s && s.node && s.node.lazy) { try { me.fill(s.node); } catch (e) { FS.close(s); throw e; } }
        return s;
      };
      this.head = this.M.HEAPU8.slice(0, HEAD);
      const h = this.M.HEAPU8;
      this.clean = true;
      for (let i = HEAD; i < h.length; i += 4096) if (h[i]) { this.clean = false; break; }
    }
    mkdirs(p) { let c = ''; for (const s of p.split('/').filter(Boolean)) { c += '/' + s; if (!this.FS.analyzePath(c).exists) this.FS.mkdir(c); } }
    mountIndex() {
      const FS = this.FS, ls = ['% ls-R -- filename database for kpathsea; do not change this line.'];
      for (const [dir, files] of Object.entries(this.index.dirs)) {
        const full = DIST + (dir ? '/' + dir : '');
        this.mkdirs(full);
        const parent = FS.lookupPath(full).node;
        ls.push('', './' + dir + ':');
        for (const [name, pack, off, len] of files) {
          const n = FS.createFile(parent, name, {}, true, true);
          n.lazy = [pack, off, len]; n.rel = dir + '/' + name;
          ls.push(name);
        }
      }
      FS.writeFile(DIST + '/ls-R', ls.join('\n') + '\n');
      this.mkdirs(WORK);
    }
    fill(node) {
      const [p, off, len] = node.lazy;
      this.opened.add(node.rel);
      let data = this.packs.get(p);
      if (!data) {
        data = this.readPack(this.index.packs[p][0]);
        if (!data) throw new NeedPack(p);
        this.packs.set(p, data);
      }
      node.contents = data.subarray(off, off + len); node.usedBytes = len; node.lazy = null;
    }
    addPack(p, data) { this.packs.set(p, data); }

    call(args) {
      const { M, FS } = this;
      this.out = [];
      const before = new Set(FS.streams.filter(Boolean).map(s => s.fd));
      let code = 1, err = null;
      try { code = M.callMain(args); M._flush_streams && M._flush_streams(); }
      catch (e) { if (e && typeof e.status === 'number') code = e.status; else err = e; }
      for (const s of FS.streams) if (s && !before.has(s.fd)) try { FS.close(s); } catch { }
      M.HEAPU8.fill(0); M.HEAPU8.set(this.head);
      if (err) throw err;
      return { code, out: this.out.join('\n') };
    }
    read(p, bin) { const f = WORK + '/' + p; return this.FS.analyzePath(f).exists ? this.FS.readFile(f, bin ? undefined : { encoding: 'binary' }) : null; }
    text(p) { const b = this.read(p); return b ? new TextDecoder().decode(b) : ''; }
    rm(dir, top) {
      const FS = this.FS;
      for (const n of FS.readdir(dir)) {
        if (n === '.' || n === '..') continue;
        const f = dir + '/' + n;
        if (FS.isDir(FS.stat(f).mode)) this.rm(f); else FS.unlink(f);
      }
      if (!top) FS.rmdir(dir);
    }
    reset(files, keepAux) {
      const FS = this.FS; FS.chdir('/');
      const keep = {};
      if (keepAux) for (const e of ['aux', 'toc', 'out', 'bbl', 'lof', 'lot', 'nav', 'snm']) { const b = this.read('main.' + e); if (b) keep['main.' + e] = b; }
      this.rm(WORK, true);
      for (const f of files) {
        const full = WORK + '/' + f.path;
        this.mkdirs(full.slice(0, full.lastIndexOf('/')));
        FS.writeFile(full, f.contents);
      }
      for (const [k, v] of Object.entries(keep)) FS.writeFile(WORK + '/' + k, v);
      FS.chdir(WORK);
    }
    tex() {
      return this.call(['pdflatex', '--no-shell-escape', '--interaction=nonstopmode', '--file-line-error', '--synctex=1',
        '--output-format=pdf', '--fmt', DIST + '/web2c/pdflatex.fmt', 'main.tex']);
    }
    // Compila main.tex: tante passate quante servono, più bibliografia e indice analitico.
    async compile(files, { step = () => { }, biber = null } = {}) {
      this.reset(files, false);
      const extra = [], missing = [];
      // Un file assente ferma TeX al primo errore: lo si sostituisce con uno vuoto per trovare anche gli altri.
      const pass = n => {
        step('Passata ' + n + ' di pdfLaTeX');
        for (; ;) {
          const r = this.tex(), log = this.text('main.log');
          const m = /Emergency stop/.test(log) && [...log.matchAll(/LaTeX Error: File [`'"]([^'`"]+)' not found/g)].pop();
          if (!m || missing.length > 12 || /\.cls$/.test(m[1]) || /\.\.|^\//.test(m[1]) || missing.some(x => x.file === m[1])) return r;
          const at = /^\.\/(\S+?):(\d+): Emergency stop/m.exec(log);
          missing.push({ file: m[1], src: at ? at[1] : 'main.tex', line: at ? +at[2] : null });
          const full = WORK + '/' + m[1]; this.mkdirs(full.slice(0, full.lastIndexOf('/')));
          this.FS.writeFile(full, '\\endinput\n');
        }
      };
      let r = pass(1), n = 1, more = false;
      const aux = this.text('main.aux');
      if (this.FS.analyzePath(WORK + '/main.bcf').exists) {
        const bcf = this.text('main.bcf');
        if (/<bcf:citekey|<bcf:section/.test(bcf) && biber) {
          step('Bibliografia con biber');
          const b = await biber(bcf, files);
          if (b.bbl) this.FS.writeFile(WORK + '/main.bbl', b.bbl);
          extra.push({ tool: 'biber', log: b.log }); more = true;
        } else if (/\\bibdata/.test(aux)) { extra.push(this.bibtex(step)); more = true; }
      } else if (/\\bibdata/.test(aux)) { extra.push(this.bibtex(step)); more = true; }
      if (this.text('main.idx').trim()) { step('Indice analitico'); extra.push({ tool: 'makeindex', log: this.call(['makeindex', 'main.idx']).out }); more = true; }
      const again = () => /Rerun to get|Rerun LaTeX|Label\(s\) may have changed|\(re\)run|rerunfilecheck Warning|No file main\.(toc|lof|lot|nav)/.test(this.text('main.log'));
      while (n < 5 && this.FS.analyzePath(WORK + '/main.pdf').exists && (more || again())) { more = more && n < 2; r = pass(++n); }
      const pdf = this.read('main.pdf', true);
      const sync = this.read('main.synctex.gz', true);
      return { pdf: pdf && pdf.length ? pdf.slice() : null, sync: sync && sync.length ? sync.slice() : null, log: this.text('main.log') || r.out, code: r.code, extra, missing, passes: n };
    }
    bibtex(step) { step('Bibliografia con BibTeX'); return { tool: 'bibtex', log: this.call(['bibtex8', '--8bit', 'main.aux']).out }; }
  }
  root.TexEngine = TexEngine; root.NeedPack = NeedPack;
})(typeof self !== 'undefined' ? self : globalThis);
