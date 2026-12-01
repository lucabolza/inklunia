# InkLunia

InkLunia è un laboratorio creativo statico per progettare storie illustrate, fiabe e libri da colorare.

## Pubblicazione

Il sito non richiede build o framework. Apri `index.html` in un browser oppure pubblica la cartella su GitHub Pages.

## Funzioni della demo

- più progetti, con salvataggio automatico nel browser;
- creazione di una storia in sei scene e disegni vettoriali originali dal prompt, direttamente nel browser;
- prompt e ridisegno modificabili per ogni singola pagina;
- tre ispirazioni originali con storie già impostate;
- scaletta di otto scene, modificabile;
- caricamento di illustrazioni per pagina;
- anteprima del libro, stampa in PDF e copia JSON modificabile.

La modalità locale crea una prima bozza testuale e immagini vettoriali guidate dalle parole del prompt. Per attivare la generazione con modelli generativi, il repository include un backend Cloudflare Workers AI (`ai-worker/`): crea storie con Gemma e illustrazioni con FLUX. Il codice del browser non contiene chiavi API.

## Attivare l'AI generativa

1. Crea o usa un account Cloudflare con Workers AI attivo.
2. Dalla cartella `ai-worker`, esegui `npx wrangler login` e poi `npx wrangler deploy`.
3. Copia l'indirizzo `https://inklunia-ai.<sottodominio>.workers.dev` restituito dal deploy.
4. Incolla l'indirizzo in `ai-config.js` al posto della stringa vuota e pubblica il commit su GitHub.

Workers AI include una quota gratuita di 10.000 Neurons al giorno; raggiunta la quota giornaliera, le nuove generazioni vengono rifiutate fino al reset. Controlla la pagina prezzi Cloudflare prima di cambiare piano o modello. Il Worker applica una limitazione alle richieste per IP; il limite è approssimativo e locale alla singola area Cloudflare.

Gli account, la sincronizzazione cloud, gli abbonamenti e i contributi non sono ancora attivi.
