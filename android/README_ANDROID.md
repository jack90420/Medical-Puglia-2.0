# App Android (Trusted Web Activity)

L'app Android apre la PWA di produzione su `https://medical-puglia-app.vercel.app`.
Il progetto Bubblewrap si trova in `android/twa`; il package è `com.medicalpuglia.app`.

## Build locale

Servono Node.js 20+, JDK 17, Android SDK command-line tools, platform-tools e Android platform
36. Accettare le licenze SDK; Gradle scarica gli strumenti di build necessari.

Da `android/twa`, impostare `JAVA_HOME` e `ANDROID_HOME` sul JDK e sull'Android SDK locali, poi:

```powershell
.\gradlew.bat assembleDebug
```

L'APK debug viene creato in `android/twa/app/build/outputs/apk/debug/app-debug.apk`.

Per creare un APK release firmato, conservare il keystore indicato in `twa-manifest.json` e
impostare localmente `BUBBLEWRAP_KEYSTORE_PASSWORD` e `BUBBLEWRAP_KEY_PASSWORD`:

```powershell
npx --yes @bubblewrap/cli build --manifest=twa-manifest.json
```

Bubblewrap crea `app-release-signed.apk` in `android/twa`. Non committare né condividere il
keystore o le relative password. Conservare una copia sicura: gli aggiornamenti futuri devono
usare la stessa chiave.

## Download da GitHub

- Il workflow **Test and build Android APK** carica un APK debug installabile come artifact per
  30 giorni. Aprire la relativa esecuzione in **Actions** e scaricare `medical-puglia-debug-apk`.
- Gli APK release firmati sono allegati alle **GitHub Releases** e sono quelli consigliati per
  l'installazione normale.

## Verifica Trusted Web Activity

`public/.well-known/assetlinks.json` deve contenere il fingerprint SHA-256 del certificato release.
Il middleware lascia accessibile questo percorso senza autenticazione. Se cambia la chiave di
firma, aggiornare il fingerprint, distribuire il sito e ricostruire l'app.
