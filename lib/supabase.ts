import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import * as Device from 'expo-device';

function resolveSupabaseUrl(): string {
    const envUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
    if (envUrl) return envUrl;

    if (__DEV__) {
        // Dispositivo físico: usa o IP da máquina detectado pelo Expo
        if (Device.isDevice) {
            const debuggerHost =
                Constants.expoConfig?.hostUri ??
                (Constants.manifest2 as any)?.extra?.expoGo?.debuggerHost;
            if (debuggerHost) {
                const ip = debuggerHost.split(':')[0];
                return `http://${ip}:54321`;
            }
        }
        // Emulador Android: 10.0.2.2 aponta para o localhost do host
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

// Reescreve o host de qualquer URL pública de Storage para o host do cliente atual.
// Necessário em dev: emulador usa 10.0.2.2, celular físico usa IP LAN — a URL salva
// pode ter sido gerada em outro contexto. Em prod (URL externa fixa) é no-op.
export function resolveStorageUrl(url: string | null | undefined): string | undefined {
    if (!url) return undefined;
    const match = url.match(/^https?:\/\/[^/]+(\/storage\/v1\/object\/(?:public|sign|authenticated)\/.+)$/);
    if (!match) return url;
    return `${supabaseUrl}${match[1]}`;
}
