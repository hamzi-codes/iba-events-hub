// Expo config. The API address is NOT here: it comes from EXPO_PUBLIC_API_URL (see src/config.js).

// Filled in from the Expo project (npx eas-cli init). Needed for the Android build and for over-the-air updates.
const EAS_PROJECT_ID = 'fe6dfa94-ca61-46ef-8c6e-3dbb59bbe28f';

module.exports = {
  expo: {
    name: 'IBA Events Hub',
    slug: 'iba-events-hub',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'light',
    scheme: 'ibaeventshub',
    plugins: [
      ['expo-splash-screen', { image: './assets/splash-icon.png', imageWidth: 200, backgroundColor: '#0E2A63' }],
    ],
    ios: {
      supportsTablet: false,
      bundleIdentifier: 'pk.edu.iba.eventshub',
    },
    android: {
      package: 'pk.edu.iba.eventshub',
      adaptiveIcon: {
        backgroundColor: '#0E2A63',
        foregroundImage: './assets/android-icon-foreground.png',
        backgroundImage: './assets/android-icon-background.png',
        monochromeImage: './assets/android-icon-monochrome.png',
      },
    },
    web: {
      bundler: 'metro',
      output: 'single',
      favicon: './assets/favicon.png',
      name: 'IBA Events Hub',
      shortName: 'Events Hub',
      themeColor: '#0E2A63',
      backgroundColor: '#F5F8FD',
    },
    // Same app version = same native build, so merges to main can reach installed phones as an over-the-air update.
    runtimeVersion: { policy: 'appVersion' },
    ...(EAS_PROJECT_ID
      ? {
          extra: { eas: { projectId: EAS_PROJECT_ID } },
          updates: { url: `https://u.expo.dev/${EAS_PROJECT_ID}` },
        }
      : {}),
  },
};
