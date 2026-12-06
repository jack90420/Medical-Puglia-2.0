# Guida e File di Configurazione per Android (TWA / APK)

Questo progetto (`Medical Puglia 2.0` - Diario Alimentare AI) è configurato per essere trasformato in un'applicazione Android nativa tramite **Trusted Web Activity (TWA)** puntando all'istanza web live su Vercel (`https://medical-puglia-2.vercel.app`).

## Struttura della cartella `android/`
All'interno di questa cartella trovi:
1. `android-twa-config.json`: Configurazione Bubblewrap / TWA con l'ID pacchetto `com.medicalpuglia.app`, nome app e URL di Vercel.
2. `AndroidManifest.xml`: Snippet dei permessi (`INTERNET`, `ACCESS_NETWORK_STATE`, `RECORD_AUDIO`) e configurazione attività principale.
3. `README_ANDROID.md`: Questa guida dettagliata.

---

## Come generare l'APK con Android Studio / Bubblewrap

### Metodo A: Bubblewrap CLI (Consigliato per generare il progetto Android nativo)
1. Assicurati di avere Node.js e Java JDK installati.
2. Installa Bubblewrap globalmente:
   ```bash
   npm i -g @bubblewrap/cli
   ```
3. Inizializza il progetto TWA usando il file di configurazione:
   ```bash
   bubblewrap init --manifest=https://medical-puglia-2.vercel.app/manifest.json
   ```
4. Compila l'APK firmato:
   ```bash
   bubblewrap build
   ```
   L'APK verrà generato pronto per l'installazione o per il Google Play Store.

### Metodo B: Importazione in Android Studio
1. Apri **Android Studio**.
2. Seleziona **Open an Existing Project** e punta alla cartella del progetto Android generata (o crea un nuovo progetto Basic Activity).
3. Sostituisci il file `AndroidManifest.xml` con lo snippet presente in questa cartella.
4. Configura il file `build.gradle` per caricare l'URL `https://medical-puglia-2.vercel.app` all'interno di un `CustomTabsIntent` o di una WebView TWA.
5. Vai su **Build > Build Bundle(s) / APK(s) > Build APK(s)** per generare l'APK di test.
