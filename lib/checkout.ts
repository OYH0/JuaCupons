import * as WebBrowser from 'expo-web-browser';
import { supabase } from '@/lib/supabase';

async function invoke<T>(fn: string, body: unknown): Promise<T> {
    const { data, error } = await supabase.functions.invoke<T>(fn, { body });
    if (error) throw new Error(error.message);
    if (!data) throw new Error('resposta vazia');
    return data;
}

export interface SubscriptionCheckoutResponse {
    checkout_url: string;
    session_id: string;
    valor_centavos: number;
}

export async function startSubscriptionCheckout(plano: 'mensal' | 'anual') {
    const res = await invoke<SubscriptionCheckoutResponse>('create-subscription', { plano });
    await WebBrowser.openBrowserAsync(res.checkout_url, {
        dismissButtonStyle: 'close',
        presentationStyle: WebBrowser.WebBrowserPresentationStyle.FORM_SHEET,
    });
    return res;
}

export interface BannerCheckoutResponse {
    checkout_url: string;
    session_id: string;
    campaign_id: string;
    valor_centavos: number;
    data_fim: string;
}

export interface BannerCheckoutInput {
    id_loja: string;
    id_cupom?: string | null;
    semanas: number;
    data_inicio: string; // ISO
}

export async function startBannerCheckout(input: BannerCheckoutInput) {
    const res = await invoke<BannerCheckoutResponse>('create-banner-checkout', input);
    await WebBrowser.openBrowserAsync(res.checkout_url, {
        dismissButtonStyle: 'close',
        presentationStyle: WebBrowser.WebBrowserPresentationStyle.FORM_SHEET,
    });
    return res;
}
