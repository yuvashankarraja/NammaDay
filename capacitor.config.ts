import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.nammaday.app',
  appName: 'NammaDay',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#0A0D12',
    buildOptions: {
      releaseType: 'APK',
    },
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_nammaday',
      iconColor: '#10B981',
    },
  },
};

export default config;
