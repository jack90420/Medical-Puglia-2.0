# NutriMed AI — Diario Alimentare & Area Clinica

🔥 **DOWNLOAD RAPIDO APK ANDROID:**
👉 [Scarica APK Firmato (`app-release-signed.apk`)](https://github.com/jack90420/Medical-Puglia-2.0/releases/download/v1.1.0/app-release-signed.apk)

---

## 🚀 Panoramica e Accesso Rapido

- **App Web in Produzione:** [medical-puglia-ak4tsoh8k-acalora98-9425.vercel.app](https://medical-puglia-ak4tsoh8k-acalora98-9425.vercel.app)
- **Repository GitHub:** [github.com/jack90420/Medical-Puglia-2.0](https://github.com/jack90420/Medical-Puglia-2.0)

---

## ✨ Funzionalità e Moduli Implementati

### 1. Ricerca Alimenti Mondiale (OpenFoodFacts)
- Integrato il database globale **OpenFoodFacts** tramite l'endpoint `/api/food-search`.
- Permette di cercare qualsiasi prodotto alimentare al mondo in tempo reale, visualizzando calorie e macronutrienti (Proteine, Carboidrati, Grassi) per 100g e aggiungendoli istantaneamente al proprio diario.

### 2. Integrazione Google Drive (OAuth 2.0) & Cloud Sync
- **Autenticazione Google OAuth reale:** Tramite il pulsante "Accedi con Google" nella sezione Referti, l'utente autorizza l'app.
- **Creazione automatica Cartella Cloud:** L'app crea automaticamente la cartella dedicata `"NutriMed_Referti_Medici"` nel Google Drive dell'utente per archiviare in sicurezza tutti i referti e le analisi cliniche.

### 3. Configurazione Token & AI Avanzata (Antigravity)
- Pannello impostazioni protetto con cifratura **AES-256-GCM** sul server per memorizzare in modo sicuro le chiavi API Antigravity / OpenRouter.
- Pulsante **"Genera Riepilogo AI & Azioni Consigliate"** nella sezione Referti per analizzare tutti i documenti clinici e produrre un report medico strutturato e permanente.

### 4. Area Clinica Medico 2000
- **Dashboard per Medici:** Gestione dei pazienti assistiti, approvazione/rifiuto delle richieste di collegamento, monitoraggio dei pasti giornalieri, andamento del peso e dei referti clinici dei pazienti.
- **Associazione Paziente-Medico:** I pazienti possono inviare una richiesta inserendo l'ID o l'email del proprio medico.

### 5. Mascot Interattiva "NutriBot"
- Assistente virtuale animato e parlante integrato sia nella schermata di benvenuto che direttamente nel diario per offrire consigli nutrizionali al volo.

### 6. Recupero Automatico Database (`a.calora.98@gmail.com`)
- Funzione di auto-linking PL/pgSQL che riconosce e associa automaticamente tutti i record storici (pasti, pesate, referti) all'utente loggato, evitando la perdita di dati.

---

## 🛠️ Sviluppo Locale e Build

Requisiti: Node.js 20+ e npm.

1. Clona il repository e installa le dipendenze:
   ```bash
   npm ci
   ```
2. Configura le variabili d'ambiente in `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   APP_ENCRYPTION_KEY=...
   GOOGLE_CLIENT_ID=...
   GOOGLE_CLIENT_SECRET=...
   ```
3. Avvia in locale:
   ```bash
   npm run dev
   ```
4. Esegui i controlli di tipo e build:
   ```bash
   npx tsc --noEmit
   npm run build
   ```
