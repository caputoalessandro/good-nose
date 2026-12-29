# Good Nose

A web app that recommends art across books, comics, films, music, painting, photography and sculpture, with a big paper-cut nose. Installable and works offline.

- Tutto in `index.html`: nessuna libreria, nessun server. Risposte, note e gusti restano nel browser (`localStorage`, chiave `goodnose.v1`).
- Le visite sono contate con GoatCounter, senza cookie. Le risposte non vengono inviate.
- A ogni aggiornamento alzare `VERSION` in `sw.js`.
- Font: Sofia Sans e Sofia Sans Extra Condensed, licenza SIL Open Font License.

## Modificare l'app
`index.html` è generato: si modificano i file in `src/`, poi:

```bash
node build.mjs
```

Test (il terzo richiede Playwright): `node test/engine.test.cjs`, `node test/contrast.cjs`, `node test/e2e.cjs`.
