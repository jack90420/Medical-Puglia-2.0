import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.medicalpuglia.app',
  appName: 'NutriMed AI',
  webDir: 'ios-shell/www',
  server: {
    url: 'https://medical-puglia-5zwzidk7u-acalora98-9425.vercel.app',
    cleartext: false,
    allowNavigation: ['medical-puglia-app.vercel.app'],
  },
  ios: {
    contentInset: 'never',
    backgroundColor: '#0f172a',
  },
}

export default config
