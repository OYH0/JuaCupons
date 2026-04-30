import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { LogBox } from 'react-native';
import 'react-native-reanimated';
import { ThemeProvider as DesignThemeProvider } from '@/contexts/ThemeContext';
import { DialogProvider } from '@/components/design';
import { useFonts as useBricolage, BricolageGrotesque_700Bold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { JetBrainsMono_500Medium, JetBrainsMono_600SemiBold } from '@expo-google-fonts/jetbrains-mono';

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
  const pathname = usePathname();
  const rootNavigationState = useRootNavigationState();
  const isNavigationReady = rootNavigationState?.key != null;

  const [fontsLoaded] = useBricolage({
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    JetBrainsMono_500Medium,
    JetBrainsMono_600SemiBold,
  });

  useEffect(() => {
    // Failsafe: esconde a splash caso o checkUser trave.
    const timer = setTimeout(() => {
      SplashScreen.hideAsync();
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isNavigationReady) return;

    // Só redireciona quando o usuário chega na raiz (splash/index).
    // Rotas específicas como /loja/[id] ou /login não devem ser sequestradas.
    const isAtRoot = !pathname || pathname === '/' || pathname === '/index';

    const checkUser = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) {
          console.error('Session error:', error);
          await supabase.auth.signOut();
          if (isAtRoot) router.replace('/(tabs)');
          return;
        }

        // Valida a sessão contra o servidor: getSession() só lê do AsyncStorage
        // e não detecta refresh_token inválido após reset do Supabase local.
        // Sem isso, o app fica com token assinado por um JWT_SECRET que não
        // existe mais e toda request vira "JWT expired" até limpar o app.
        if (session) {
          const { error: userError } = await supabase.auth.getUser();
          if (userError) {
            console.warn('Sessão inválida, limpando:', userError.message);
            await supabase.auth.signOut();
            if (isAtRoot) router.replace('/(tabs)');
            return;
          }
        }

        if (!isAtRoot) return;

        if (!session) {
          router.replace('/(tabs)');
          return;
        }

        const { data } = await supabase
          .from('profiles')
          .select('tipo_usuario')
          .eq('id', session.user.id)
          .maybeSingle();

        if (data?.tipo_usuario === 'lojista') {
          router.replace('/(lojista)');
        } else {
          router.replace('/(tabs)');
        }
      } catch (err) {
        console.error('Routing error:', err);
      } finally {
        SplashScreen.hideAsync();
      }
    };

    checkUser();

    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        try {
          router.replace('/(tabs)');
        } catch (e) {}
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    }
  }, [isNavigationReady]);

  if (!fontsLoaded) return null;

  return (
    <DesignThemeProvider>
      <DialogProvider>
        <NavigationThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <Stack screenOptions={{ headerShown: false }} initialRouteName="(tabs)">
            <Stack.Screen name="index" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="(lojista)" />
            <Stack.Screen name="loja/[id]" options={{ animation: 'fade_from_bottom' }} />
            <Stack.Screen name="resgate/[id]" options={{ presentation: 'modal' }} />
            <Stack.Screen name="onboarding" />
            <Stack.Screen name="tema" options={{ presentation: 'modal' }} />
            <Stack.Screen name="login" />
            <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
          </Stack>
          <StatusBar style="light" translucent backgroundColor="transparent" />
        </NavigationThemeProvider>
      </DialogProvider>
    </DesignThemeProvider>
  );
}
