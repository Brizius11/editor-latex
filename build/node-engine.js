// Carica il motore in Node: da una cartella (dist) o dai pacchi pubblicati (site/tex).
const fs = require('fs'), path = require('path'), zlib = require('zlib'), vm = require('vm');
const S = process.env.TEXWORK;
vm.runInThisContext(fs.readFileSync(__dirname + '/../docs/engine.js', 'utf8'));
exports.load = async (fromDist) => {
  globalThis.require = require; globalThis.__filename = __filename; globalThis.__dirname = __dirname;
  const factory = vm.runInThisContext(fs.readFileSync(S + '/bt/a/busytex/busytex.js', 'utf8') + '\n;busytex');
  const wasm = new WebAssembly.Module(fs.readFileSync(S + '/bt/a/busytex/busytex.wasm'));
  let index, readPack;
  if (fromDist) {
    const D = S + '/dist'; index = { packs: [], dirs: {} };
    const walk = d => { for (const e of fs.readdirSync(D + '/' + d, { withFileTypes: true })) {
      const r = d ? d + '/' + e.name : e.name;
      if (e.isDirectory()) walk(r); else { const l = fs.statSync(D + '/' + r).size; (index.dirs[d] ||= []).push([e.name, index.packs.push([r]) - 1, 0, l]); } } };
    walk(''); readPack = n => new Uint8Array(fs.readFileSync(D + '/' + n));
  } else {
    const T = __dirname + '/../docs/tex/';
    index = JSON.parse(zlib.gunzipSync(fs.readFileSync(T + 'index.bin')));
    exports.loaded = []; readPack = n => { exports.loaded.push(n); return new Uint8Array(zlib.gunzipSync(fs.readFileSync(T + n))); };
  }
  const e = new TexEngine({ factory, wasm, index, readPack });
  await e.init(); return e;
};
