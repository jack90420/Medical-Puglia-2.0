# Mappa del Progetto — HappyDoctor (Medical Puglia 2.0)

Benvenuto! Questa mappa è stata creata per consentire a qualsiasi agente o sviluppatore di orientarsi istantaneamente nel repository senza sprecare token o tempo nell'esplorazione.

---

## 🏗️ Architettura & Stack Tecnologico
- **Framework**: Next.js 15 (App Router)
- **Linguaggio**: TypeScript
- **Styling**: Tailwind CSS & Lucide React
- **Database & Auth**: Supabase (PostgreSQL, RLS, Storage Buckets per Referti)
- **Integrazione AI**: OpenRouter / Antigravity (Modelli Claude 5 / Opus 5.6 / Sonnet 5.6)
- **Deployment**: Vercel (Produzione live su `https://medical-puglia-app.vercel.app`)
- **App Mobile**: Android TWA (Trusted Web Activity) configurata in `android/twa/`

---

## 📂 Struttura delle Cartelle Principali

```text
├── app/
│   ├── api/
│   │   ├── chat/route.ts        # Route handler per l'interazione con l'AI e tool calling
│   │   ├── health/route.ts      # Health check per verifica connessione Supabase e tabelle
│   │   └── keys/route.ts        # Gestione e cifratura AES-256-GCM delle chiavi utente
│   ├── auth/                    # Callback OAuth e autenticazione Supabase
│   ├── components/
│   │   ├── ChatTab.tsx          # Tab di interazione con la Chat AI nutrizionale
│   │   ├── ImpostazioniTab.tsx  # Configurazione chiavi API / OAuth Antigravity & OpenRouter
│   │   ├── MedicoDashboard.tsx  # Area Clinica Medico 2000 (Gestione assistiti e prescrizioni)
│   │   ├── RefertiTab.tsx       # Gestione e upload referti medici (Supabase Storage)
│   │   └── NutriBotMascot.tsx   # Mascot animata con icona robot in camice
│   ├── diario/
│   │   └── page.tsx             # Dashboard principale utente (Diario, Pesi con grafici Recharts, Stats)
│   ├── login/                   # Pagina di accesso Supabase Auth
│   ├── registrati/              # Pagina di registrazione (Paziente o Medico)
│   └── utils/
│       ├── encryption.ts        # Funzioni di cifratura/decifratura AES-256-GCM
│       └── supabase/            # Client Supabase SSR, Server e Middleware
├── supabase/
│   └── migrations/              # Script SQL delle tabelle (profili, diario_giornaliero, pesate, referti, note_cliniche)
├── android/
│   └── twa/                     # Configurazione TWA Android (HappyDoctor)
└── CLAUDE.md                    # Regole di progetto, deployment e test E2E obbligatori
```

---

## 🔑 Punti Chiave per il Prossimo Agente
1. **Database & RLS**: Le tabelle principali sono `profili`, `diario_giornaliero`, `pesate`, `referti` e `note_cliniche`. Tutte protette da Row Level Security (RLS) basata su `auth.uid()`.
2. **Test E2E Obbligatori**: Prima di ogni rilascio su Vercel, verificare obbligatoriamente i test strutturati descritti in `CLAUDE.md` (Pasti, Pesate, Referti, Diagnosi Medica).
3. **Branding Mobile (HappyDoctor)**: L'app Android è configurata come **HappyDoctor** con icona e assistente robot in camice (`NutriBotMascot.tsx`).
