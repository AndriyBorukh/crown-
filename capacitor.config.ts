import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.chroniclesofthecrown.game',
  appName: 'Хроніки Корони',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
