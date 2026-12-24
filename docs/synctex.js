// Legge il file SyncTeX di TeX e collega le righe del codice ai punti del PDF, nei due sensi.
(function (root) {
  const K = 72 / 72.27 / 65536; // da sp a punti PDF, origine in alto a sinistra
  function parse(text, files) {
    const tags = {}, pages = [], user = new Set(Object.keys(files)); let page = null, stack = [], lastV = 0;
    for (const l of text.split('\n')) {
      const c = l[0]; let m;
      if (c === 'I' && (m = /^Input:(\d+):(.*)$/.exec(l))) { const f = m[2].replace(/^\/work\//, '').replace(/^(\.\/)+/, ''); if (user.has(f)) tags[m[1]] = f; }
      else if (c === '{') { page = { boxes: [], n: +l.slice(1) }; pages[page.n] = page; stack = []; lastV = 0; }
      else if (c === '}') page = null;
      else if (!page) continue;
      else if (c === ')' || c === ']') stack.pop();
      else if ((m = /^([\[(hvxkgr$])(\d+),(\d+)(?:,-?\d+)?:(-?\d+),(=|-?\d+)(?::(-?\d+)(?:,(-?\d+),(-?\d+))?)?/.exec(l))) {
        const v = m[5] === '=' ? lastV : +m[5]; lastV = v; const x = +m[4] * K, y = v * K, file = tags[m[2]], line = +m[3];
        if (c === '(' || c === '[') {
          const w = +m[6] * K, b = { x: w < 0 ? x + w : x, w: Math.abs(w), top: y - m[7] * K, bot: y + m[8] * K, h: c === '(', file, line, kids: [], page: page.n };
          page.boxes.push(b); stack.push(b);
        } else {
          let p = stack.length - 1; while (p >= 0 && !(stack[p].h && stack[p].w > 0)) p--;
          if (p >= 0 && file) stack[p].kids.push({ x, w: /[hvr]/.test(c) ? Math.max(0, m[6] * K) : 0, file, line });
        }
      }
    }
    for (const p of pages) if (p) p.rows = p.boxes.filter(b => b.h && b.w > 0 && b.bot > b.top && b.kids.length);
    return { pages };
  }
  // punto del PDF -> {file, line}
  function toSource(s, n, x, y) {
    const rows = s.pages[n]?.rows; if (!rows?.length) return null;
    const dist = b => { const dx = Math.max(b.x - x, 0, x - b.x - b.w), dy = Math.max(b.top - 1 - y, 0, y - b.bot - 1); return dx + dy * 3; };
    let best = null, d = 1e9; for (const b of rows) { const e = dist(b); if (e < d - .01 || Math.abs(e - d) <= .01 && b.w * (b.bot - b.top) < best.w * (best.bot - best.top)) { d = e; best = b; } }
    if (!best || d > 150) return null;
    let k = best.kids[0], kd = 1e9; for (const q of best.kids) { const e = Math.max(q.x - x, 0, x - q.x - q.w); if (e < kd) { kd = e; k = q; } }
    return { file: k.file, line: k.line };
  }
  // righe del codice -> [{page, x, top, w, h}]
  function toPdf(s, file, from, to = from) {
    // Lo spazio che chiude un capoverso porta il numero della riga successiva: si considera solo se non c'è altro
    const hit = (r, a, b, all) => r.kids.some(k => k.file === file && k.line >= a && k.line <= b && (all || k.x < r.x + r.w - 1));
    const find = (a, b, all) => { const out = []; for (const p of s.pages) if (p) for (const r of p.rows) if (hit(r, a, b, all)) out.push(r); return out; };
    let r = find(from, to); if (!r.length) r = find(from, to, true);
    if (!r.length) { const L = new Set(); for (const p of s.pages) if (p) for (const b of p.rows) for (const k of b.kids) if (k.file === file) L.add(k.line); let n = null; for (const l of L) { const d = l >= from ? l - from : (from - l) * 1.5; if (d <= 12 && (n === null || d < n[1])) n = [l, d]; } if (!n) return []; r = find(n[0], n[0], true); }
    // si tengono le righe intere, non le scatole contenute in altre già scelte
    r = r.filter(a => !r.some(b => b !== a && b.page === a.page && b.x <= a.x + .1 && b.x + b.w >= a.x + a.w - .1 && b.top <= a.top + .1 && b.bot >= a.bot - .1 && (b.w * (b.bot - b.top) > a.w * (a.bot - a.top) + .01 || r.indexOf(b) < r.indexOf(a))));
    // pezzi della stessa riga (pallino e testo, celle vicine) diventano un solo riquadro
    const out = [];
    for (const b of r) {
      const q = out.find(o => o.page === b.page && Math.min(o.bot, b.bot) - Math.max(o.top, b.top) > .5 * Math.min(o.bot - o.top, b.bot - b.top) && b.x < o.x + o.w + 12 && o.x < b.x + b.w + 12);
      if (q) { const x = Math.min(q.x, b.x), e = Math.max(q.x + q.w, b.x + b.w); q.x = x; q.w = e - x; q.top = Math.min(q.top, b.top); q.bot = Math.max(q.bot, b.bot); } else out.push({ page: b.page, x: b.x, w: b.w, top: b.top, bot: b.bot });
    }
    return out.map(o => ({ ...o, h: o.bot - o.top }));
  }
  // Riga equivalente dopo che il testo è stato modificato rispetto all'ultima compilazione
  function mapLine(a, b, line) {
    if (a === b) return line; const A = a.split('\n'), B = b.split('\n'), i = line - 1; let s = 0, e = 0;
    while (s < A.length && s < B.length && A[s] === B[s]) s++; if (i < s) return line;
    while (e < A.length - s && e < B.length - s && A[A.length - 1 - e] === B[B.length - 1 - e]) e++;
    if (i >= A.length - e) return line + B.length - A.length;
    let best = null; if ((A[i] || '').trim()) for (let j = s; j < B.length - e; j++) if (B[j] === A[i] && (best === null || Math.abs(j - i) < Math.abs(best - i))) best = j;
    return Math.max(1, Math.min(B.length, best === null ? Math.min(line, Math.max(s + 1, B.length - e)) : best + 1));
  }
  root.Sync = { parse, toSource, toPdf, mapLine };
})(typeof self !== 'undefined' ? self : globalThis);
