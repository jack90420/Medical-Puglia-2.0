# Regole di Progetto - Medical Puglia 2.0

- **Controllo Versione (GitHub)**: È obbligatorio utilizzare sempre GitHub per tracciare il codice, effettuare commit e gestire i branch. Non utilizzare mai Netlify o altri provider di hosting non autorizzati (usare **Vercel** per il deployment).
- **Deployment, Monitoraggio Continuo dei Log e Verifica Live su Vercel**: 
  1. Ogni modifica deve essere testata visivamente in locale (tramite browser/Playwright).
  2. Il codice deve essere spinto su GitHub (`git push origin main`).
  3. **Monitoraggio costante dei Log di Vercel**: Bisogna SEMPRE monitorare attivamente i log e lo stato dei deploy su Vercel (`npx vercel ls`, `npx vercel inspect`) in tempo reale dopo ogni push, senza fermarsi o dare per pronto finché i log non confermano una build completata con successo ("Ready").
  4. **Verifica Live Obbligatoria**: Verificare l'effettivo URL live aprendolo via browser per accertarsi che il sito sia online, funzionante e senza errori 404 (gestendo eventuali errori di deployment in completa autonomia).
- **Test Funzionali End-to-End Obbligatori per ogni Rilascio**:
  Prima di considerare qualsiasi modifica o rilascio completato, è **obbligatorio** eseguire e verificare sul database e sull'app live (`https://medical-puglia-app.vercel.app`) i seguenti test strutturati:
  1. **Test Inserimento Pasti**: Simulare o inserire un pasto nel diario giornaliero (`diario_giornaliero`) e verificare tramite query sul database che il record sia correttamente presente e associato al profilo utente.
  2. **Test Inserimento Pesate**: Registrare una nuova pesata e verificare l'effettiva persistenza nella tabella `pesate`.
  3. **Test Caricamento Referti**: Caricare un referto/documento clinico e verificare che sia presente nella tabella `referti` e accessibile via Storage.
  4. **Test Diagnosi / Prescrizione Medica**: Effettuare l'accesso come medico, compilare la scheda clinica e la terapia per il paziente nella tabella `note_cliniche`, ed effettuare il riscontro loggandosi come paziente per verificare che la diagnosi/terapia sia perfettamente visibile nella sua dashboard.
- **Stack Tecnologico**: Next.js (App Router), TypeScript, Tailwind CSS, Supabase, OpenRouter AI.
- **Convenzioni**: Mantenere il codice pulito, tipizzato e testato con TypeScript (`npx tsc --noEmit`).
