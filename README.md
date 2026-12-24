# Medical Puglia — Diario Alimentare AI & Area Clinica Medico 2000

🔥 **DOWNLOAD RAPIDO APK ANDROID:**
👉 [Scarica APK Firmato (`app-release-signed.apk`)](https://github.com/jack90420/Medical-Puglia-2.0/releases/download/v1.0.0/app-release-signed.apk)

---

## Accesso rapido

- **Apri l'app Web:** [medical-puglia-app.vercel.app](https://medical-puglia-app.vercel.app)
- **GitHub Releases & APK:** [GitHub Releases](https://github.com/jack90420/Medical-Puglia-2.0/releases)
- **Build iOS Simulator:** [GitHub Actions Artifacts](https://github.com/jack90420/Medical-Puglia-2.0/actions/workflows/ios-build.yml)

## Nuove Funzionalità Integrate
1. **Avatar Interattivo NutriBot:** Assistente virtuale animato nella schermata principale con consigli al volo.
2. **Area Clinica Medico 2000:** Gestione pazienti assistiti, approvazione richieste, monitoraggio pasti e storico pesate.
3. **Gestione Referti & Google Drive:** Sezione dedicata per collegare cartelle e referti Google Drive leggibili dall'AI.
4. **Configurazione Token & API Keys AI:** Pannello impostazioni protetto con cifratura AES-256-GCM per chiavi OpenRouter/Antigravity.
5. **Storico Giornate:** Riepilogo completo delle giornate passate nel diario alimentare e clinico.

## Sviluppo locale

Requisiti: Node.js 20+ e npm.

1. Copia `.env.example` in `.env.local` e configura:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `APP_ENCRYPTION_KEY`
2. Installa e avvia:

   ```bash
   npm ci
   npm run dev
   ```

3. Esegui i controlli:

   ```bash
   npm run lint
   npx tsc --noEmit
   npm run build
   ```

## Android

Il progetto TWA si trova in [`android/twa`](./android/twa). Per le istruzioni di build locale
consulta [`android/README_ANDROID.md`](./android/README_ANDROID.md). GitHub Actions esegue lint,
type-check, build web e APK debug a ogni push su `main`; l'APK debug è scaricabile come artifact
dalla [workflow Android](https://github.com/jack90420/Medical-Puglia-2.0/actions/workflows/android-apk.yml).

## iOS

Il progetto Capacitor/Xcode è in `ios`. Per sincronizzarlo serve Node.js:

```bash
npx cap sync ios
```

La build Xcode richiede macOS. GitHub Actions carica una build non firmata per iOS Simulator
come artifact nella [workflow iOS](https://github.com/jack90420/Medical-Puglia-2.0/actions/workflows/ios-build.yml).
Per TestFlight o App Store servono un account Apple Developer, certificati e provisioning profile.

## Note di sicurezza

Non inserire segreti o chiavi `service_role` nel repository o nel client. Usa le variabili d'ambiente
locali e i secret di Vercel. Le chiavi pubbliche Supabase (`anon`/publishable) non sostituiscono
policy RLS corrette e vanno configurate per il progetto Supabase associato all'app.
