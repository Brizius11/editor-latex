# Genera docs/licenze.html e docs/fonts/fonts.css: componenti usati, licenze ed elenco dei pacchetti LaTeX inclusi.
import gzip,json,os,html
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../docs')
idx=json.loads(gzip.open(D+'/tex/index.bin').read()); pk=set()
for d in idx['dirs']:
    p=d.split('/')
    if len(p)>2 and p[0]=='tex': pk.add(p[2])
    elif len(p)>3 and p[0]=='fonts': pk.add(p[3] if p[1] not in('map','enc') else p[-1])
pk=sorted(x for x in pk if x and x not in('public','base','config','misc','updmap'))
R=[('Editor LaTeX (questa app)','AGPL-3.0','https://github.com/Brizius11/editor-latex','agpl-3.0'),
('TeXlyre BusyTeX 1.4.1 (motore, include pdfTeX, BibTeX, Biber, makeindex)','AGPL-3.0; i programmi inclusi hanno le proprie licenze','https://github.com/TeXlyre/texlyre-busytex','agpl-3.0'),
('Pacchetti e font di TeX Live','Licenze diverse, elenco sotto','https://tug.org/texlive/','texlive'),
('CodeMirror 5.65.16','MIT','https://github.com/codemirror/codemirror5','codemirror'),('PDF.js 3.11.174','Apache-2.0','https://github.com/mozilla/pdf.js','pdfjs'),
('fflate 0.8.2','MIT','https://github.com/101arrowz/fflate','fflate'),('Inter','SIL OFL 1.1','https://github.com/rsms/inter','font-inter'),
('JetBrains Mono','SIL OFL 1.1','https://github.com/JetBrains/JetBrainsMono','font-jetbrains-mono'),('Spectral','SIL OFL 1.1','https://github.com/productiontype/Spectral','font-spectral')]
e=html.escape
rows=''.join(f'<tr><td><a href="{u}">{e(n)}</a><td>{e(l)}<td><a href="licenze/{f}.txt">Testo</a>' for n,l,u,f in R)
open(D+'/licenze.html','w').write(f'''<!DOCTYPE html>
<html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Licenze – Editor LaTeX</title>
<style>:root{{color-scheme:light dark}}body{{font:16px/1.5 system-ui,sans-serif;max-width:900px;margin:0 auto;padding:24px 16px}}table{{border-collapse:collapse;width:100%}}td,th{{text-align:left;padding:8px;border-bottom:1px solid #8886;vertical-align:top;overflow-wrap:anywhere}}td:last-child,th:last-child{{white-space:nowrap;overflow-wrap:normal}}.p{{columns:11em;padding:0;list-style:none;font-size:14px;overflow-wrap:anywhere}}</style>
<h1>Licenze</h1><p>Il codice di questa app è libero: <a href="https://github.com/Brizius11/editor-latex">sorgente su GitHub</a>, licenza AGPL-3.0, senza garanzia.</p>
<table><tr><th>Componente<th>Licenza<th>Testo{rows}</table>
<h2>Pacchetti LaTeX</h2><p>I pacchetti vengono da TeX Live, che raccoglie software liberamente ridistribuibile. Ognuno appartiene ai suoi autori e ha la propria licenza (spesso LPPL), indicata nei file e su <a href="https://ctan.org">CTAN</a>. Condizioni: <a href="licenze/texlive.txt">TeX Live</a>, <a href="licenze/texlive-ctan.txt">nota CTAN</a>, <a href="licenze/texlive-debian.txt">licenze raccolte da Debian</a>. Marchi e loghi contenuti nei pacchetti restano dei rispettivi titolari.</p>
<p>{len(pk)} cartelle di pacchetti e font incluse:</p><ul class="p">{''.join('<li>'+e(x) for x in pk)}</ul></html>
''')
U={'latin':'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD','latin-ext':'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'}
open(D+'/fonts/fonts.css','w').write(''.join(f"@font-face{{font-family:'{n}';font-weight:{w};font-display:swap;src:url({f}-{s}-{w}-normal.woff2) format('woff2');unicode-range:{U[s]}}}\n" for n,f,w in [('Inter','inter',400),('Inter','inter',500),('Inter','inter',600),('JetBrains Mono','jetbrains-mono',400),('Spectral','spectral',500)] for s in ('latin-ext','latin')))
print(len(pk),'pacchetti')
