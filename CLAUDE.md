# Regole di Progetto - Medical Puglia 2.0

- **Controllo Versione (GitHub)**: È obbligatorio utilizzare sempre GitHub per tracciare il codice, effettuare commit e gestire i branch. Non utilizzare mai Netlify o altri provider di hosting non autorizzati (usare **Vercel** per il deployment).
- **Deployment, Controllo Log e Verifica Live su Vercel**: 
  1. Ogni modifica deve essere testata visivamente in locale (tramite browser/Playwright).
  2. Il codice deve essere spinto su GitHub (`git push origin main`).
  3. **Controllo Log Vercel obbligatorio**: Prima di considerare un task completato o dire che tutto è pronto, bisogna controllare lo stato e i log dei deploy su Vercel (`npx vercel ls`, `npx vercel inspect`) per assicurarsi che non ci siano errori di build ("Resource provisioning failed" o simili).
  4. **Verifica Live Obbligatoria**: Verificare l'effettivo URL live aprendolo via browser per accertarsi che il sito sia online, funzionante e senza errori 404 (gestendo eventuali errori di deployment in completa autonomia).
- **Stack Tecnologico**: Next.js (App Router), TypeScript, Tailwind CSS, Supabase, OpenRouter AI.
- **Convenzioni**: Mantenere il codice pulito, tipizzato e testato con TypeScript (`npx tsc --noEmit`).
