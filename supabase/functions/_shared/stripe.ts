// @ts-ignore — resolvido em runtime Deno/Edge
import Stripe from 'https://esm.sh/stripe@17.5.0?target=deno';

export function getStripe(): Stripe {
    const key = Deno.env.get('STRIPE_SECRET_KEY');
    if (!key) throw new Error('STRIPE_SECRET_KEY não definida');
    return new Stripe(key, {
        apiVersion: '2024-12-18.acacia',
        httpClient: Stripe.createFetchHttpClient(),
    });
}

export const MENSAL_VALOR_CENTAVOS = 700;         // R$ 7,00
export const ANUAL_VALOR_CENTAVOS = 7 * 12 * 100; // R$ 84,00
export const BANNER_SEMANA_CENTAVOS = 100 * 100;  // R$ 100,00

export function computeBannerTotal(semanas: number): number {
    if (!Number.isInteger(semanas) || semanas < 1) {
        throw new Error('semanas precisa ser inteiro positivo');
    }
    // Pricing linear por enquanto. Troca para tiers aqui se quiser progressão.
    return semanas * BANNER_SEMANA_CENTAVOS;
}
