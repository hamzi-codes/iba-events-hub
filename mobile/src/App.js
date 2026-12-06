import React, { useCallback } from 'react';
import { Platform, View } from 'react-native';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { Poppins_600SemiBold, Poppins_700Bold } from '@expo-google-fonts/poppins';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AlertsProvider } from './context/AlertsContext';
import { AuthProvider } from './context/AuthContext';
import RootNavigator from './navigation/RootNavigator';
import { palette, theme } from './theme/theme';

const navigationTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: palette.background, primary: palette.primary },
};

// Keep the splash screen up until the fonts are ready, so text never flashes in the wrong font.
SplashScreen.preventAutoHideAsync().catch(() => {});

// On a computer screen the web version is kept to a phone-sized column in the middle of the page.
const webFrame = { width: '100%', maxWidth: 480, marginLeft: 'auto', marginRight: 'auto', overflow: 'hidden' };

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  const onLayout = useCallback(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded, fontError]);

  // If the fonts fail to load the app still opens, with the phone's default font.
  if (!fontsLoaded && !fontError) return null;

  return (
    <View style={[{ flex: 1 }, Platform.OS === 'web' && webFrame]} onLayout={onLayout}>
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <AuthProvider>
          <AlertsProvider>
            <NavigationContainer theme={navigationTheme}>
              <RootNavigator />
            </NavigationContainer>
          </AlertsProvider>
        </AuthProvider>
        <StatusBar style="dark" />
      </PaperProvider>
    </SafeAreaProvider>
    </View>
  );
}
