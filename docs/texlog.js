// Legge il log di TeX e restituisce problemi con riga, spiegazione in italiano e consiglio.
(function (root) {
  const R = [
    [/^Undefined control sequence/, (m, x) => [`Comando sconosciuto${x.cmd ? ': ' + x.cmd : ''}`, CMD[x.cmd] ? `Serve il pacchetto ${CMD[x.cmd]}: aggiungi \\usepackage{${CMD[x.cmd]}} nel preambolo.` : 'Controlla che sia scritto bene, oppure carica il pacchetto che lo definisce.']],
    [/Missing \$ inserted/, () => ['Manca un simbolo $', 'Una formula non è chiusa, oppure un simbolo matematico (_ ^ \\alpha…) è fuori da $…$. Spesso l’errore è una riga più su.']],
    [/Missing \} inserted/, () => ['Manca una parentesi graffa }', 'Conta le graffe aperte prima di questo punto.']],
    [/Missing \{ inserted/, () => ['Manca una parentesi graffa {', 'Un comando si aspetta un argomento tra graffe.']],
    [/Missing \\(endgroup|right|begingroup).* inserted/, m => m[1] === 'right' ? ['Manca \\right', 'Ogni \\left vuole il suo \\right nella stessa formula.'] : ['Gruppo o formula non chiusi', 'Di solito è una conseguenza dell’errore precedente: correggi prima quello.']],
    [/Missing delimiter/, () => ['Manca un delimitatore', 'Dopo \\left o \\right serve una parentesi, oppure un punto.']],
    [/Missing number/, () => ['Manca un numero', 'Qui TeX si aspetta un numero o una misura.']],
    [/Illegal unit of measure/, () => ['Unità di misura non valida', 'Le misure vogliono un’unità: 2cm, 10pt, 0.5\\textwidth.']],
    [/Extra \}, or forgotten (\$|\\endgroup|\\right)/, () => ['C’è una } di troppo', 'Oppure manca la chiusura di una formula prima di questa graffa.']],
    [/Too many \}'s/, () => ['C’è una } di troppo', 'Togli la graffa in più.']],
    [/Extra \\(endgroup|right|else|fi)/, m => [`\\${m[1]} di troppo`, 'Spesso è una conseguenza dell’errore precedente.']],
    [/Extra alignment tab/, () => ['Troppe colonne nella riga', 'Ci sono più & di quante colonne hai dichiarato, o manca \\\\ a fine riga.']],
    [/Misplaced alignment tab character &/, () => ['& fuori da una tabella', 'Per scrivere il carattere & usa \\&.']],
    [/Misplaced \\noalign/, () => ['Linea orizzontale fuori posto', '\\hline e \\midrule vanno subito dopo \\\\.']],
    [/Runaway argument|File ended while scanning use of (.*?)\.?$/, m => ['Argomento mai chiuso' + (m[1] ? ` in ${m[1].trim()}` : ''), 'Manca una } e TeX ha letto fino alla fine del file.']],
    [/Paragraph ended before (.*?) ?was complete/, m => [`Riga vuota dentro ${m[1]}`, 'Manca una } oppure c’è una riga vuota nell’argomento.']],
    [/Double (super|sub)script/, m => [`Due ${m[1] === 'super' ? 'esponenti' : 'pedici'} di fila`, 'Raggruppa con le graffe: x^{a^b} oppure {x^a}^b.']],
    [/Environment (.+?) undefined/, m => [`Ambiente sconosciuto: ${m[1]}`, ENV[m[1]] ? `Serve il pacchetto ${ENV[m[1]]}: aggiungi \\usepackage{${ENV[m[1]]}} nel preambolo.` : 'Controlla il nome, oppure carica il pacchetto che lo definisce.']],
    [/\\begin\{(.+?)\}(?: on input line (\d+))? ended by \\end\{(.+?)\}/, m => [`\\begin{${m[1]}} è chiuso da \\end{${m[3]}}`, `Manca \\end{${m[1]}}${m[2] ? ` per l’ambiente aperto alla riga ${m[2]}` : ''}, o i nomi non coincidono.`]],
    [/File [`'"](.+?)['`"] not found/, m => miss(m[1])],
    [/Unable to load picture|Cannot determine size of graphic/, () => ['Immagine non leggibile', 'Usa PNG, JPG o PDF.']],
    [/Lonely \\item|Something's wrong--perhaps a missing \\item/, m => /Lonely/.test(m[0]) ? ['\\item fuori da un elenco', 'Mettilo dentro itemize o enumerate.'] : ['Elenco senza \\item', 'Ogni voce dell’elenco inizia con \\item.']],
    [/Missing \\begin\{document\}/, () => ['Testo prima di \\begin{document}', 'Nel preambolo vanno solo comandi: sposta il testo dopo \\begin{document}.']],
    [/There's no line here to end/, () => ['\\\\ senza una riga da chiudere', 'Togli \\\\ : per separare i paragrafi basta una riga vuota.']],
    [/Command (\\\S+) already defined|Command (\\\S+)\s+already defined/, m => [`${m[1] || m[2]} esiste già`, 'Usa \\renewcommand oppure un altro nome. Se viene da un pacchetto, due pacchetti sono in conflitto.']],
    [/Option clash for package (.+?)\./, m => [`Opzioni in conflitto per ${m[1]}`, 'Il pacchetto è caricato due volte con opzioni diverse: tienine una sola.']],
    [/Unknown option [`'](.+?)' for package [`'](.+?)'/, m => [`Opzione sconosciuta ${m[1]} per ${m[2]}`, 'Togli o correggi l’opzione.']],
    [/Unicode character (.+?)(?: \(U\+(\w+)\))/, m => [`Carattere non supportato: ${m[1]}`, 'Sostituiscilo con il comando LaTeX corrispondente (per esempio α → $\\alpha$).']],
    [/Can be used only in preamble/, () => ['Comando ammesso solo nel preambolo', 'Spostalo prima di \\begin{document}.']],
    [/\\caption outside float/, () => ['\\caption fuori da figure o table', 'Metti la didascalia dentro l’ambiente figure o table.']],
    [/\\verb ended by end of line|\\verb illegal/, () => ['\\verb usato male', 'Chiudilo sulla stessa riga e non usarlo dentro altri comandi.']],
    [/Not in outer par mode/, () => ['Figura o nota in un posto non ammesso', 'Le figure mobili non possono stare dentro box o minipage.']],
    [/Bad math environment delimiter/, () => ['Formula già aperta o già chiusa', 'Non mettere $ dentro equation o \\[ \\].']],
    [/Display math should end with \$\$/, () => ['Formula in evidenza chiusa male', 'Hai aperto con $$: chiudi con $$.']],
    [/(allowed only in math mode)/, () => ['Comando valido solo in matematica', 'Racchiudilo tra $…$.']],
    [/Undefined color [`'](.+?)'/, m => [`Colore sconosciuto: ${m[1]}`, 'Definiscilo con \\definecolor o usa un nome di xcolor.']],
    [/Package tikz Error: Giving up on this path/, () => ['Disegno TikZ non valido', 'Spesso manca il ; alla fine del comando.']],
    [/No shape named [`'](.+?)' is known/, m => [`Nodo TikZ sconosciuto: ${m[1]}`, 'Definisci il nodo prima di usarlo.']],
    [/No room for a new/, () => ['Troppi registri usati', 'Prova a togliere qualche pacchetto.']],
    [/You can't use `(.+?)' in (.+)/, m => [`${m[1]} non è ammesso qui`, 'Controlla che non sia rimasto un comando fuori posto.']],
    [/Dimension too large/, () => ['Misura troppo grande', 'Riduci la scala o i valori del grafico.']],
    [/TeX capacity exceeded/, () => ['Memoria di TeX esaurita', 'Di solito è una macro che richiama sé stessa all’infinito.']],
    [/no output PDF file produced/, () => null], [/^Emergency stop/, () => null],
  ];
  const CMD = {}, ENV = {};
  const add = (o, s) => s.split(';').forEach(l => { const [p, c] = l.split(':'); c.trim().split(' ').forEach(n => o[n] = p.trim()); });
  add(CMD, 'graphicx: \\includegraphics \\resizebox \\rotatebox \\scalebox;hyperref: \\href \\autoref \\hypersetup;url: \\url;amsmath: \\text \\eqref \\dfrac \\tfrac \\binom \\DeclareMathOperator \\numberwithin \\intertext \\boxed;amssymb: \\mathbb \\mathfrak \\R \\nexists \\varnothing \\leqslant \\geqslant \\therefore;booktabs: \\toprule \\midrule \\bottomrule \\cmidrule;xcolor: \\textcolor \\color \\definecolor \\colorbox;siunitx: \\SI \\si \\qty \\unit \\num \\ang;multirow: \\multirow;bm: \\bm;cleveref: \\cref \\Cref;caption: \\captionsetup \\captionof;subcaption: \\subcaption \\subcaptionbox;tikz: \\tikz \\usetikzlibrary \\tikzset;pgfplots: \\pgfplotsset;geometry: \\geometry;listings: \\lstset \\lstinputlisting \\lstinline;mhchem: \\ce;physics: \\dv \\pdv \\qty \\abs \\norm;todonotes: \\todo;soul: \\hl;cancel: \\cancel;csquotes: \\enquote;biblatex: \\addbibresource \\printbibliography \\textcite \\parencite;natbib: \\citep \\citet;makeidx: \\printindex;setspace: \\onehalfspacing \\doublespacing;babel: \\selectlanguage \\foreignlanguage;fancyhdr: \\fancyhf \\fancyhead \\fancyfoot;titlesec: \\titleformat;lipsum: \\lipsum');
  add(ENV, 'amsmath: align align* gather gather* multline multline* split cases pmatrix bmatrix vmatrix matrix equation* aligned;amsthm: proof;listings: lstlisting;tikz: tikzpicture;pgfplots: axis;tabularx: tabularx;longtable: longtable;subcaption: subfigure subtable;multicol: multicols;algorithm2e: algorithm;algpseudocode: algorithmic;circuitikz: circuitikz;tikz-cd: tikzcd;wrapfig: wrapfigure;comment: comment;tcolorbox: tcolorbox;threeparttable: threeparttable');
  const miss = f => /\.(sty|cls)$/.test(f) ? [`${/cls$/.test(f) ? 'Classe' : 'Pacchetto'} non disponibile: ${f.replace(/\.\w+$/, '')}`, 'Controlla il nome. Se è giusto, questo editor non lo include: carica il file .sty nella scheda File, oppure usa un’alternativa.']
    : /\.(png|jpe?g|pdf|eps)$/i.test(f) || !/\./.test(f) ? [`File non trovato: ${f}`, 'Carica il file nella scheda File e controlla che il nome sia identico.'] : [`File non trovato: ${f}`, 'Aggiungilo nella scheda File.'];

  function parse(log, { files = {}, missing = [], extra = [] } = {}) {
    const out = [], seen = new Set(), L = log.split(/\r?\n/), main = files['main.tex'] || '';
    const push = p => { const k = [p.level, p.file, p.line, p.title].join('|'); if (!seen.has(k)) { seen.add(k); out.push(p); } };
    const usepkg = n => { const i = main.split('\n').findIndex(l => new RegExp('\\\\(usepackage|RequirePackage|documentclass)[^%]*\\b' + n.replace(/[^\w-]/g, '.') + '\\b').test(l)); return i < 0 ? null : i + 1; };
    const stack = []; const cur = () => { for (let i = stack.length; i--;) if (stack[i] && stack[i].startsWith('./')) return stack[i].slice(2); return 'main.tex'; };
    const user = f => (f = f.replace(/^\.\//, ''), files[f] != null ? f : files[f + '.tex'] != null ? f + '.tex' : f);
    for (const m of missing) { const [title, hint] = miss(m.file); const ln = usepkg(m.file.replace(/\.\w+$/, '')) || m.line; push({ level: 'error', file: user(m.src), line: ln, title, hint, raw: `File '${m.file}' not found` }); }
    for (let i = 0; i < L.length; i++) {
      const l = L[i];
      let m = /^(\.?\/?[^:\s][^:]*?\.\w+):(\d+): (.*)$/.exec(l), bang = !m && /^! (.*)$/.exec(l);
      if (m || bang) {
        let msg = (m ? m[3] : bang[1]).trim(), file = m ? m[1] : null, line = m ? +m[2] : null;
        let j = i + 1, ctx = [], lno = null, cmd = null;
        for (; j < Math.min(L.length, i + 24); j++) {
          const c = /^l\.(\d+) ?(.*)$/.exec(L[j]); if (c) { lno = +c[1]; ctx.push(c[2]); if (!line) line = lno; break; }
          if (/^(\.?\/?[^:\s][^:]*?\.\w+):(\d+): |^! /.test(L[j])) break;
        }
        if (/^Undefined control/.test(msg)) {
          for (let k = i + 1; k <= j && k < L.length; k++) { const c = /(\\(?:[A-Za-z@]+\*?|.))\s*$/.exec(L[k]); if (c) { cmd = c[1]; break; } }
        }
        // i messaggi LaTeX lunghi proseguono sulla riga dopo con "(nome)"
        for (let k = i + 1; k < L.length && /^\([\w-]+\)\s{3,}/.test(L[k]); k++) msg += ' ' + L[k].replace(/^\([\w-]+\)\s+/, '');
        const clean = msg.replace(/^(LaTeX|Package [\w-]+|Class [\w-]+) Error: /, '');
        if (/File .* not found/.test(msg) && missing.some(x => msg.includes(x.file))) continue;
        if (/Emergency stop|==> Fatal/.test(msg)) { if (!out.some(p => p.level === 'error')) push({ level: 'error', file: file ? user(file) : 'main.tex', line, title: 'TeX si è fermato', hint: 'Controlla che ci sia \\end{document} e che graffe e ambienti siano chiusi.', raw: msg }); continue; }
        let t = null; for (const [re, f] of R) { const x = re.exec(msg) || re.exec(clean); if (x) { t = f(x, { cmd }); break; } }
        if (t === null && /Emergency|Fatal/.test(msg)) continue;
        const inPkg = file && !file.startsWith('./') && files[user(file)] == null;
        let title = t ? t[0] : clean, hint = t ? t[1] : '';
        if (inPkg) { const n = file.split('/').pop(); hint = `Segnalato dal file ${n} di LaTeX. ` + hint; line = usepkg(n.replace(/\.\w+$/, '')); file = 'main.tex'; }
        if (!line && /File ended while/.test(msg)) { // la riga è dove inizia l'argomento rimasto aperto
          const k = L.findIndex(x => /^Runaway argument/.test(x)), frag = k < 0 ? '' : (L[k + 1] || '').replace(/^\{/, '').split(/ ?\\par\b/)[0].replace(/\s*\\ETC\.$/, '').slice(0, 18).trim();
          const at = frag ? main.split('\n').findIndex(x => x.includes(frag)) : -1; if (at >= 0) line = at + 1;
        }
        // TeX si accorge del $ mancante solo alla riga vuota che chiude il paragrafo: si indica l'ultima riga scritta
        const own = file && files[user(file)]; if (own && line && /Missing \$ inserted/.test(msg)) { const S = own.split('\n'); while (line > 1 && !(S[line - 1] || '').trim()) line--; }
        if (!line && /\.cls' not found/.test(msg)) line = 1;
        if (/^\\begin\{document\}/.test(title)) { const e = /ended by \\end\{(.+?)\}/.exec(msg); if (e) { title = `\\end{${e[1]}} senza il suo \\begin{${e[1]}}`; hint = 'L’ambiente non è mai stato aperto, oppure un errore precedente ha impedito di aprirlo.'; } }
        push({ level: 'error', file: file ? user(file) : cur(), line, title, hint, raw: [msg, ...(cmd ? [cmd] : ctx.filter(Boolean))].join(' — ') });
        continue;
      }
      if ((m = /^(LaTeX|Package ([\w-]+)|Class ([\w-]+))(?: \w+)? Warning: (.*)$/.exec(l))) {
        let msg = m[4]; const who = m[2] || m[3];
        while (i + 1 < L.length && /^\([\w-]+\)\s{3,}/.test(L[i + 1])) msg += ' ' + L[++i].replace(/^\([\w-]+\)\s+/, '');
        const ln = +(/on input line (\d+)/.exec(msg) || [])[1] || null;
        if (/Shell escape feature is not enabled|^File .* not found|There were undefined|Rerun|rerun|Label\(s\) may|Token not allowed|Font shape|size substitutions|No file .*\.(aux|bbl|toc)|Empty bibliography|Unused global option/.test(msg)) continue;
        let r;
        if ((r = /Reference [`'](.+?)'/.exec(msg))) push({ level: 'warn', file: cur(), line: ln, title: `Riferimento non definito: ${r[1]}`, hint: `Manca \\label{${r[1]}} oppure il nome è diverso. Nel PDF compare ??.`, raw: msg });
        else if ((r = /Citation [`'](.+?)'/.exec(msg))) push({ level: 'warn', file: cur(), line: ln, title: `Citazione non trovata: ${r[1]}`, hint: 'Controlla la chiave nel file .bib o in thebibliography.', raw: msg });
        else if ((r = /Label [`'](.+?)' multiply defined/.exec(msg))) push({ level: 'warn', file: cur(), line: ln, title: `Etichetta ripetuta: ${r[1]}`, hint: 'Ogni \\label deve avere un nome diverso.', raw: msg });
        else push({ level: 'warn', file: cur(), line: ln || (who ? usepkg(who) : null), title: (who ? who + ': ' : '') + msg.replace(/ on input line \d+\.?/, ''), hint: '', raw: msg });
        continue;
      }
      if ((m = /^(Over|Under)full \\([hv])box \((?:([\d.]+)pt too \w+|badness (\d+))\).*?(?:at lines (\d+)--(\d+)|detected at line (\d+))?$/.exec(l))) {
        if (m[1] === 'Over' && +m[3] > 1) push({ level: 'info', file: cur(), line: +(m[5] || m[7]) || null, title: m[2] === 'h' ? `Riga che sporge di ${Math.round(+m[3])} pt dal margine` : `Pagina troppo piena di ${Math.round(+m[3])} pt`, hint: m[2] === 'h' ? 'Riformula, spezza la formula o riduci la tabella.' : '', raw: l });
        i++; continue;
      }
      if (/^(LaTeX Font|Package|File:|Document Class)/.test(l)) continue;
      for (const t of l.matchAll(/\(((?:\.\/|\/)[^\s()]*)?|\)/g)) t[0] === ')' ? stack.pop() : stack.push(t[1] || '');
    }
    for (const x of extra) for (const l of x.log.split('\n')) {
      let m;
      if (x.tool === 'biber' && (m = /(ERROR|WARN) - (.*)/.exec(l))) push({ level: m[1] === 'ERROR' ? 'error' : 'warn', file: null, line: null, title: 'Bibliografia: ' + m[2], hint: '', raw: l });
      if (x.tool === 'bibtex' && (m = /I couldn't open (database|style) file (\S+)/.exec(l))) push({ level: 'error', file: null, line: null, title: `File della bibliografia non trovato: ${m[2]}`, hint: 'Caricalo o crealo nella scheda File.', raw: l });
      else if (x.tool === 'bibtex' && (m = /^(.*)---line (\d+) of file (.+)$/.exec(l))) push({ level: 'error', file: user(m[3].trim()), line: +m[2], title: 'Bibliografia: ' + m[1], hint: 'Controlla virgole e graffe nella voce.', raw: l });
      else if (x.tool === 'bibtex' && (m = /^Warning--(.*)/.exec(l)) && !/didn't find a database entry/.test(l)) push({ level: 'warn', file: null, line: null, title: 'Bibliografia: ' + m[1], hint: '', raw: l });
    }
    const o = { error: 0, warn: 1, info: 2 };
    return out.map((p, i) => [p, i]).sort((a, b) => o[a[0].level] - o[b[0].level] || a[1] - b[1]).map(x => x[0]);
  }
  root.parseTexLog = parse; root.TEX_CMDS = Object.keys(CMD);
})(typeof self !== 'undefined' ? self : globalThis);
