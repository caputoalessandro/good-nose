# Good Nose

A web app that recommends art across books, comics, films, music, painting, photography and sculpture, with a big paper-cut nose. Installable and works offline.

- Tutto in `index.html`: nessuna libreria, nessun server. Risposte, note e gusti restano nel browser (`localStorage`, chiave `goodnose.v1`).
- Le visite sono contate con GoatCounter, senza cookie. Le risposte non vengono inviate.
- A ogni aggiornamento alzare `VERSION` in `sw.js`.
- Font: Sofia Sans e Sofia Sans Extra Condensed, licenza SIL Open Font License.

- L'interfaccia parte in inglese; l'italiano si sceglie dalla prima pagina o dal taccuino (chiave `goodnose.lang`).

## Modificare l'app
`index.html` è generato: si modificano i file in `src/`, poi:

```bash
node build.mjs
```

Test (il terzo richiede Playwright): `node test/engine.test.cjs`, `node test/contrast.cjs`, `node test/e2e.cjs`.

## Il catalogo
5022 schede. 263 vengono dal catalogo iniziale; le altre 4759 da `src/nuove/<arte>.txt`, una riga per opera.

1. `python3 tools/verifica-fonti.py film` cerca ogni opera su Wikidata: titolo e autore devono coincidere, e segnala le date lontane o assenti. Le corrispondenze indicate a mano stanno in `src/nuove/indicati.json`.
2. `python3 tools/candidati.py film` propone alternative per quelle senza riscontro.
3. `node tools/aggiungi.mjs` controlla le etichette, crea i legami e aggiorna `src/catalogue.json`. Ciò che non ha riscontro resta fuori.

I testi della sezione “Background / Il contesto” stanno in `src/contesto/<arte>.txt` (`id|inglese|italiano`); per le opere senza un testo proprio la scheda usa quello generale di epoca e movimento, in `comuni.txt`. `python3 tools/contesto.py <arte>` elenca le opere che non hanno ancora un testo proprio.

Titoli, autori e anni sono fatti; frasi, etichette, scale e legami "Our reading" sono letture. I legami delle 4759 schede nuove sono calcolati dai tratti in comune (frasi in `tools/legami.json`).
