const PRE = `\\documentclass[a4paper,11pt]{article}
\\usepackage[T1]{fontenc}
\\usepackage[italian]{babel}
\\usepackage{lmodern,microtype}
\\usepackage{amsmath,amssymb}
\\usepackage{graphicx,booktabs}
\\usepackage[margin=2.5cm]{geometry}
\\usepackage{hyperref}
`;
const TEMPLATES = {
  'Articolo': { 'main.tex': PRE + `
\\title{Titolo del documento}
\\author{Nome Cognome}
\\date{\\today}

\\begin{document}
\\maketitle

\\section{Introduzione}
Scrivi qui il testo. Le formule in riga vanno tra dollari: $E = mc^2$.

\\section{Un’equazione}
La serie di Taylor di $f$ in un intorno di $x_0$ è
\\begin{equation}
  \\label{eq:taylor}
  f(x) = \\sum_{n=0}^{\\infty} \\frac{f^{(n)}(x_0)}{n!}\\,(x - x_0)^n .
\\end{equation}
L’equazione~\\eqref{eq:taylor} vale dove la serie converge a $f$.

\\section{Un elenco e una tabella}
\\begin{itemize}
  \\item Premi \\textbf{Genera PDF} oppure Ctrl+Invio.
  \\item Gli errori compaiono sotto il codice, con la riga da correggere.
  \\item L’assistente AI propone le modifiche: le applichi tu.
\\end{itemize}

\\begin{table}[h]
  \\centering
  \\caption{Dati di esempio}
  \\begin{tabular}{lcc}
    \\toprule
    Prova & Tempo (s) & Lunghezza (m) \\\\
    \\midrule
    A & 1.42 & 0.50 \\\\
    B & 2.01 & 1.00 \\\\
    \\bottomrule
  \\end{tabular}
\\end{table}

\\end{document}
` },
  'Relazione di laboratorio': { 'main.tex': PRE.replace('\\usepackage{hyperref}', '\\usepackage{siunitx,pgfplots}\n\\pgfplotsset{compat=1.18}\n\\sisetup{separate-uncertainty=true}\n\\usepackage{hyperref}') + `
\\title{Relazione di laboratorio\\\\\\large Titolo dell’esperienza}
\\author{Nome Cognome}
\\date{\\today}

\\begin{document}
\\maketitle

\\section{Obiettivo}
Descrivi che cosa si misura e perché.

\\section{Strumenti e metodo}
\\begin{itemize}
  \\item Strumento, sensibilità \\qty{0.01}{\\second}
\\end{itemize}

\\section{Dati}
\\begin{table}[h]
  \\centering
  \\caption{Misure (valori di esempio)}
  \\begin{tabular}{S[table-format=1.2]S[table-format=1.2(1)]}
    \\toprule
    {$x$ (\\unit{\\metre})} & {$t$ (\\unit{\\second})} \\\\
    \\midrule
    0.50 & 1.42 \\pm 0.01 \\\\
    1.00 & 2.01 \\pm 0.01 \\\\
    \\bottomrule
  \\end{tabular}
\\end{table}

\\begin{figure}[h]
  \\centering
  \\begin{tikzpicture}
    \\begin{axis}[xlabel={$x$ (m)}, ylabel={$t$ (s)}, grid=major]
      \\addplot[only marks] coordinates {(0.5,1.42) (1.0,2.01)};
    \\end{axis}
  \\end{tikzpicture}
  \\caption{Andamento delle misure}
\\end{figure}

\\section{Analisi e conclusioni}
Commenta i risultati e gli errori.

\\end{document}
` },
  'Tesi': { 'main.tex': `\\documentclass[a4paper,12pt,oneside]{book}
\\usepackage[T1]{fontenc}
\\usepackage[italian]{babel}
\\usepackage{lmodern,microtype,csquotes}
\\usepackage{amsmath,amssymb,graphicx,booktabs}
\\usepackage[margin=3cm]{geometry}
\\usepackage[backend=biber,style=numeric]{biblatex}
\\addbibresource{bibliografia.bib}
\\usepackage{hyperref}

\\begin{document}
\\frontmatter
\\begin{titlepage}
  \\centering
  {\\Large Nome dell’Ateneo\\par}
  \\vfill
  {\\huge\\bfseries Titolo della tesi\\par}
  \\vfill
  {\\large Candidato: Nome Cognome\\par Relatore: Nome Cognome\\par}
  \\vspace{2cm}
  Anno accademico
\\end{titlepage}
\\tableofcontents

\\mainmatter
\\input{capitolo1}

\\backmatter
\\printbibliography
\\end{document}
`, 'capitolo1.tex': `\\chapter{Introduzione}
\\label{cap:introduzione}
Scrivi qui il primo capitolo. Una citazione di esempio: \\cite{knuth1984}.

\\section{Contesto}
Testo.
`, 'bibliografia.bib': `@book{knuth1984,
  author    = {Knuth, Donald E.},
  title     = {The {\\TeX}book},
  publisher = {Addison-Wesley},
  year      = {1984}
}
` },
  'Presentazione (Beamer)': { 'main.tex': `\\documentclass[aspectratio=169]{beamer}
\\usepackage[T1]{fontenc}
\\usepackage[italian]{babel}
\\usetheme{Madrid}

\\title{Titolo della presentazione}
\\author{Nome Cognome}
\\date{\\today}

\\begin{document}

\\begin{frame}
  \\titlepage
\\end{frame}

\\begin{frame}{Prima diapositiva}
  \\begin{itemize}
    \\item Primo punto
    \\item<2-> Secondo punto, compare dopo
  \\end{itemize}
  \\begin{block}{Da ricordare}
    $a^2 + b^2 = c^2$
  \\end{block}
\\end{frame}

\\end{document}
` },
  'Documento vuoto': { 'main.tex': `\\documentclass{article}
\\usepackage[T1]{fontenc}
\\usepackage[italian]{babel}

\\begin{document}

\\end{document}
` },
};

// Gli stessi modelli in inglese: si traducono solo i testi, il codice resta uguale
const EN = [['Titolo del documento', 'Document title'], ['Nome Cognome', 'Name Surname'], ['Introduzione', 'Introduction'], ['Scrivi qui il testo. Le formule in riga vanno tra dollari:', 'Write your text here. Inline formulas go between dollar signs:'],
  ['Un’equazione', 'An equation'], ['La serie di Taylor di $f$ in un intorno di $x_0$ è', 'The Taylor series of $f$ around $x_0$ is'], ['L’equazione~\\eqref{eq:taylor} vale dove la serie converge a $f$.', 'Equation~\\eqref{eq:taylor} holds wherever the series converges to $f$.'],
  ['Un elenco e una tabella', 'A list and a table'], ['Premi \\textbf{Genera PDF} oppure Ctrl+Invio.', 'Press \\textbf{Genera PDF} or Ctrl+Enter.'], ['Gli errori compaiono sotto il codice, con la riga da correggere.', 'Errors appear below the code, with the line to fix.'], ['L’assistente AI propone le modifiche: le applichi tu.', 'The AI assistant suggests changes: you apply them.'],
  ['Dati di esempio', 'Sample data'], ['Prova & Tempo (s) & Lunghezza (m)', 'Trial & Time (s) & Length (m)'], ['Relazione di laboratorio\\\\\\large Titolo dell’esperienza', 'Laboratory report\\\\\\large Experiment title'], ['Obiettivo', 'Objective'], ['Descrivi che cosa si misura e perché.', 'Describe what is measured and why.'],
  ['Strumenti e metodo', 'Equipment and method'], ['Strumento, sensibilità', 'Instrument, resolution'], ['{Dati}', '{Data}'], ['Misure (valori di esempio)', 'Measurements (sample values)'], ['Andamento delle misure', 'Trend of the measurements'], ['Analisi e conclusioni', 'Analysis and conclusions'], ['Commenta i risultati e gli errori.', 'Discuss the results and the uncertainties.'],
  ['Nome dell’Ateneo', 'University name'], ['Titolo della tesi', 'Thesis title'], ['Candidato:', 'Candidate:'], ['Relatore:', 'Supervisor:'], ['Anno accademico', 'Academic year'], ['bibliografia.bib', 'bibliography.bib'], ['capitolo1', 'chapter1'], ['cap:introduzione', 'ch:introduction'], ['Scrivi qui il primo capitolo. Una citazione di esempio:', 'Write your first chapter here. A sample citation:'], ['{Contesto}\nTesto.', '{Background}\nText.'],
  ['Titolo della presentazione', 'Presentation title'], ['Prima diapositiva', 'First slide'], ['Primo punto', 'First point'], ['Secondo punto, compare dopo', 'Second point, appears later'], ['Da ricordare', 'Remember']];
const templateFiles = (name, lang) => {
  const tr = t => lang === 'italian' ? t : EN.reduce((x, [a, b]) => x.replaceAll(a, b), t).replace('[italian]{babel}', `[${lang}]{babel}`);
  return Object.fromEntries(Object.entries(TEMPLATES[name]).map(([f, t]) => [tr(f), tr(t)]));
};
