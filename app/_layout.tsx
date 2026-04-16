import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { LogBox } from 'react-native';
import 'react-native-reanimated';
import '../global.css';

LogBox.ignoreLogs(['AuthApiError: Invalid Refresh Token: Refresh Token Not Found', 'AuthApiError: Invalid Refresh Token']);

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useRootNavigationState } from 'expo-router';

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const rootNavigationState = useRootNavigationState();
  const isNavigationReady = rootNavigationState?.key != null;

  useEffect(() => {
    // Failsafe timer to hide the splash screen no matter what, 
    // to prevent the app from getting stuck here indefinitely.
    const timer = setTimeout(() => {
      SplashScreen.hideAsync();
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isNavigationReady) return;

    const checkUser = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) {
          console.error('Session error:', error);
          // Se o token for inválido/expirado, deslogar limpa do AsyncStorage
          await supabase.auth.signOut();
          router.replace('/(tabs)');
          return;
        }

        if (!session) {
           router.replace('/(tabs)');
        } else {
          const { data, error: profileError } = await supabase.from('profiles').select('tipo_usuario').eq('id', session.user.id).single();
          if (profileError || !data) {
            router.replace('/(tabs)');
          } else if (data?.tipo_usuario === 'lojista') {
            router.replace('/(lojista)');
          } else {
            router.replace('/(tabs)');
          }
        }
      } catch (err) {
        console.error('Routing error:', err);
      } finally {
        SplashScreen.hideAsync();
      }
    };

    checkUser();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      // Once signed out, redirect to normal tabs
      if (event === 'SIGNED_OUT' && isNavigationReady) {
        try {
          router.replace('/(tabs)');
        } catch(e) {}
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    }
  }, [isNavigationReady]);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }} initialRouteName="(tabs)">
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(lojista)" />
        <Stack.Screen name="loja/[id]" options={{ animation: 'fade_from_bottom' }} />
        <Stack.Screen name="login" />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
      </Stack>
      <StatusBar style="light" translucent backgroundColor="transparent" />
    </ThemeProvider>
  );
}
