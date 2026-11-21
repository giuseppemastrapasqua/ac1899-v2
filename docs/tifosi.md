# Il Milan sui social: articoli dei tifosi

- Pagina pubblica: /milan-sui-social. La home mostra i tre articoli approvati più recenti.
- Area autore: /scrivi. Account AC1899 con email verificata e invito personale obbligatori.
- Pannello Rabdo: /admin/tifosi. Inserire email e firma pubblica, creare l’invito e copiarne il link per inviarlo personalmente. Nessuna email automatica viene inviata dalla creazione del link.
- Link monouso, valido sette giorni, vincolato alla mail indicata. Il token è nella parte fragment del link e viene conservato temporaneamente nel browser per completare l’accesso; sul database resta soltanto l’hash. Il link non può essere recuperato: generarne un altro revoca quello precedente ancora aperto.
- L’autore salva bozze, vede l’anteprima e invia a Rabdo. Dopo l’invio il testo non può essere cambiato mentre è in revisione.
- Rabdo legge il testo completo, approva oppure restituisce indicazioni all’autore. Solo l’approvazione pubblica l’articolo.
- Rabdo può revocare l’autorizzazione alla scrittura e ritirare separatamente gli articoli già pubblicati.
- Articoli in maiuscolo nel titolo; testo originale in paragrafi, copertina AC1899 in mancanza di foto. Le immagini esterne devono essere HTTPS e nella disponibilità dell’autore.
- Condivisione, commenti, voti, metadati autore e sitemap solo per contenuti approvati. Inviti, email e note redazionali non sono nella vista pubblica.
- Nessun accesso all’amministrazione per i collaboratori. Scritture dirette alle tabelle vietate; operazioni RPC con identità, ruolo e versione verificati sul database.

Verifica: npx tsc --noEmit; scripts/test-fan-permissions.sql verifica inviti, separazione bozze, approvazione e revoca in una transazione completamente annullata. Il test non invia email e non conserva utenti o articoli di prova.
