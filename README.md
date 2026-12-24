# Editor LaTeX

Editor LaTeX nel browser: scrivi il codice, generi il PDF, vedi gli errori in italiano e usi un assistente AI.

Apri: https://brizius11.github.io/editor-latex/


- `docs/`: la pagina pubblicata. `app.js` interfaccia, `texlog.js` lettura degli errori, `engine.js` + `worker.js` compilazione, `tex/` motore e pacchetti.
- `build/`: script di preparazione e prove. `TEXWORK` indica la cartella di lavoro con TeX Live estratto.
  - `mkfmt.js` ricrea il formato pdfLaTeX, `pack.py` ricrea `docs/tex`, `test-log.js` e `test-ui.js` sono le prove.

Motore: TeXlyre BusyTeX 1.4.1 (AGPL-3.0), https://github.com/TeXlyre/texlyre-busytex

## Fuori da Claude

`docs/` è un sito statico: si può ospitare ovunque (HTTPS). Fuori da Claude l'assistente usa un servizio con API in stile OpenAI (`ai.js`): ogni persona inserisce la propria chiave, che resta nel suo browser. Non mettere mai una chiave nei file del sito.

## Licenze

Codice dell’app: AGPL-3.0 (`LICENSE`). Componenti e pacchetti inclusi hanno le proprie licenze: vedi `docs/licenze.html` e `docs/licenze/`, rigenerabili con `build/licenze.py`.
