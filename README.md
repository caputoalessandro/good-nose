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

`build.mjs` scrive il catalogo in forma compatta (`src/pack.js`: ogni frase, etichetta e autore una volta sola) e si ferma se la rilettura non è identica a `src/catalogue.json`. L'avvio è diviso: prima un titolo, poi il programma col catalogo, per ultimi i testi di contesto (`ctx-en`, `ctx-it`, si legge solo la lingua scelta). L'indice di ricerca si prepara alla prima ricerca.

Test (il terzo richiede Playwright): `node test/engine.test.cjs`, `node test/contrast.cjs`, `node test/e2e.cjs`.

## Come sceglie
Ogni opera ha in media 13 etichette (metodo, temi, tono, sensazione, movimento, genere…) e 6 scale. Per quadri, foto e sculture la scala del ritmo si chiama «Dinamismo» e i motivi di rifiuto cambiano di conseguenza (`visual` in `src/labels.json`). Il gusto è la somma delle etichette delle opere amate, e il motore (`src/engine.js`) misura quanto ogni opera gli somiglia.

- **Etichette**: contano di più quelle rare, la prima di ogni famiglia, e quelle usate con coerenza (`clarity` in `src/labels.json`, calcolata: se le opere con quell'etichetta non si somigliano nel resto, pesa meno).
- **Calamite**: `hub` dice quanto un'opera somiglia un po' a tutto; chi ha un valore alto parte svantaggiato.
- **Pari merito**: fra le opere della fascia alta si sorteggia, con più probabilità a chi è più in alto; quelle mostrate di recente non tornano, quelle viste tempo fa vengono dopo.
- **Genere e periodo**: nella pagina iniziale, scelta un'arte, si possono scegliere anche uno o più generi e uno o più periodi (`narrow` in `src/engine.js`). Fra i generi scelti ne basta uno, lo stesso per i periodi. Si propongono solo combinazioni che esistono, con il numero di opere, e valgono per consiglio, coppie e domande.
- **Fuoco**: ogni consiglio parte da una delle opere amate, a rotazione, non dalla media di tutte. Se un'alternativa vicina è fra quelle che compaiono di rado, ha un posto riservato.
- **Consigliami qualcosa di simile**: sulla pagina del consiglio, sorteggia fra le 30 opere della stessa arte con più etichette in comune, saltando quelle già viste; chi esce di rado ha cinque volte le probabilità. Ogni opera sta nel gruppo di almeno un'altra, quindi nessuna è irraggiungibile (lo controlla un test). Dopo «non fa per me», «non ora» o «così così» il tasto accanto alla risposta è invece «Un altro consiglio», che esce dal gruppo.
- **Legami**: prima i richiami veri, cioè le opere citate per nome nel contesto di un'altra (`tools/richiami.py`; le coppie dubbie controllate a mano stanno in `tools/richiami_si.txt`), poi quelli calcolati. Ogni opera ne riceve almeno uno, salvo pochissime eccezioni.
- **Vedere, ascoltare, leggere**: `tools/dove.py` prende da Wikidata immagini su Commons, video YouTube, album Spotify e testi di Project Gutenberg (`src/dove.json`); per le altre l'app apre una ricerca.

`clarity`, `hub` e legami li ricalcola `tools/aggiungi.mjs` a ogni aggiunta.

## Esplora
`src/explore.js`, quattro ingressi nel catalogo oltre alla ricerca.

- **Cartina** (`src/map.json`, disegnata da `tools/mappa.mjs` con i confini di Natural Earth, pubblico dominio): le zone sono quelle dell'etichetta “Luogo”. In arancione quelle di cui la persona conosce già un'opera. L'elenco delle zone fa le stesse cose della cartina, per chi usa tastiera o lettore di schermo.
- **Linea del tempo**: le opere di un decennio (di un secolo prima del 1800), filtrabili per zona e arte; salta i periodi vuoti.
- **Da qui a lì**: `E.path` in `src/engine.js` cerca da una a tre tappe fra due opere, scegliendo la strada in cui anche il passaggio più debole regge.
- **Stanze** (`src/rooms.json`): mostre di otto opere scelte a mano; quella in evidenza cambia ogni settimana.
- **Opera del giorno** (pagina iniziale, `dayWork` in `src/app.js`): cambia a mezzanotte, è la stessa per tutti e non si ripete finché non è passato l'intero catalogo.

- **Identikit** (taccuino, `E.portrait` in `src/engine.js`): da tre opere piaciute o attraenti in su, un ritratto a parole e tre grafici (arti, epoche, carattere rispetto alla media del catalogo). Tutto si calcola sul dispositivo; un tratto si nomina solo se torna in almeno due opere, e quelli tolti dalla persona non compaiono.

## Il catalogo
10235 schede. 263 vengono dal catalogo iniziale; le altre 9972 da `src/nuove/<arte>.txt`, una riga per opera.

1. `python3 tools/verifica-fonti.py film` cerca ogni opera su Wikidata: titolo e autore devono coincidere, e segnala le date lontane o assenti. Le corrispondenze indicate a mano stanno in `src/nuove/indicati.json`.
2. `python3 tools/candidati.py film` propone alternative per quelle senza riscontro.
3. `node tools/aggiungi.mjs` controlla le etichette, crea i legami e aggiorna `src/catalogue.json`. Ciò che non ha riscontro resta fuori.

I testi della sezione “Background / Il contesto” stanno in `src/contesto/<arte>.txt` (`id|inglese|italiano`); per le opere senza un testo proprio la scheda usa quello generale di epoca e movimento, in `comuni.txt`. `python3 tools/contesto.py <arte>` elenca le opere che non hanno ancora un testo proprio.

Titoli, autori e anni sono fatti; frasi, etichette, scale e legami "Our reading" sono letture. I legami delle 9972 schede nuove sono calcolati dai tratti in comune (frasi in `tools/legami.json`).

La popolarità (sesta cifra delle scale) è misurata, non stimata: visite alle pagine Wikipedia (QRank) e numero di lingue in cui l'opera ha una voce, confrontate con tutto il catalogo e con la stessa arte. Le etichette di movimento valgono solo per il loro periodo: "New Hollywood" fino ai primi anni Ottanta, "Hollywood classica" dal sonoro al 1964, "Accademica" solo per pittura e scultura; chi non sta in nessun movimento è "Fuori dai movimenti".
