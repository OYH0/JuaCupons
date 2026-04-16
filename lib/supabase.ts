import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

// Detecta automaticamente o IP local do notebook a partir do Expo DevServer.
// Assim, não importa em qual rede Wi-Fi você esteja — o IP é sempre correto.
function getLocalSupabaseUrl(): string {
  const debuggerHost = Constants.expoConfig?.hostUri ?? Constants.manifest2?.extra?.expoGo?.debuggerHost;
  if (debuggerHost) {
    // debuggerHost vem no formato "192.168.x.x:8081", pegamos só o IP
    const ip = debuggerHost.split(':')[0];
    return `http://${ip}:54321`;
  }
  // Fallback para emulador Android ou caso não detecte
  return 'http://10.0.2.2:54321';
}

const supabaseUrl = getLocalSupabaseUrl();
console.log('[Supabase] Conectando em:', supabaseUrl);

// Chave anônima local fornecida pelo `npx supabase start`
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
});
