import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

function resolveSupabaseUrl(): string {
    const envUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
    if (envUrl) return envUrl;

    if (__DEV__) {
        const debuggerHost =
            Constants.expoConfig?.hostUri ??
            (Constants.manifest2 as any)?.extra?.expoGo?.debuggerHost;
        if (debuggerHost) {
            const ip = debuggerHost.split(':')[0];
            return `http://${ip}:54321`;
        }
        return 'http://10.0.2.2:54321';
    }

    throw new Error(
        'EXPO_PUBLIC_SUPABASE_URL não está definida. Configure seu .env antes de rodar o app.'
    );
}

const supabaseUrl = resolveSupabaseUrl();
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseAnonKey) {
    throw new Error(
        'EXPO_PUBLIC_SUPABASE_ANON_KEY não está definida. Configure seu .env (veja .env.example).'
    );
}

if (__DEV__) {
    console.log('[Supabase] Conectando em:', supabaseUrl);
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
});
