// @ts-nocheck — Edge Runtime Deno
import { corsHeaders } from '../_shared/cors.ts';
import { getStripe, MENSAL_VALOR_CENTAVOS, ANUAL_VALOR_CENTAVOS } from '../_shared/stripe.ts';
import { getServiceClient, getUserFromAuth } from '../_shared/supabase.ts';

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

    try {
        const user = await getUserFromAuth(req);
        const body = await req.json().catch(() => ({}));
        const plano: 'mensal' | 'anual' = body.plano;
        if (plano !== 'mensal' && plano !== 'anual') {
            return jsonError('plano inválido (mensal | anual)', 400);
        }

        const stripe = getStripe();
        const supabase = getServiceClient();

        // 1) Garante Customer no Stripe
        const { data: profile, error: profileErr } = await supabase
            .from('profiles')
            .select('id, nome, stripe_customer_id')
            .eq('id', user.id)
            .maybeSingle();
        if (profileErr) throw profileErr;

        let customerId = profile?.stripe_customer_id;
        if (!customerId) {
            const customer = await stripe.customers.create({
                email: user.email ?? undefined,
                name: profile?.nome ?? undefined,
                metadata: { supabase_user_id: user.id },
            });
            customerId = customer.id;
            await supabase
                .from('profiles')
                .update({ stripe_customer_id: customerId })
                .eq('id', user.id);
        }

        // 2) Busca price IDs configurados
        const priceId = plano === 'mensal'
            ? Deno.env.get('STRIPE_PRICE_MENSAL')
            : Deno.env.get('STRIPE_PRICE_ANUAL');
        if (!priceId) return jsonError('STRIPE_PRICE_* não configurado', 500);

        // 3) Checkout Session em modo subscription (cartão apenas por ora — PIX em subscription não é suportado pela Stripe)
        const successUrl = Deno.env.get('APP_SUCCESS_URL') ?? 'juacupons://checkout/success';
        const cancelUrl = Deno.env.get('APP_CANCEL_URL') ?? 'juacupons://checkout/cancel';

        const session = await stripe.checkout.sessions.create({
            customer: customerId,
            mode: 'subscription',
            payment_method_types: ['card'],
            line_items: [{ price: priceId, quantity: 1 }],
            success_url: `${successUrl}?type=subscription`,
            cancel_url: `${cancelUrl}?type=subscription`,
            locale: 'pt-BR',
            metadata: { supabase_user_id: user.id, plano },
            subscription_data: { metadata: { supabase_user_id: user.id, plano } },
        });

        // 4) Registra subscription como incomplete — webhook ativa depois
        await supabase
            .from('subscriptions')
            .upsert({
                id_usuario: user.id,
                plano,
                status: 'incomplete',
                stripe_price_id: priceId,
                payment_method: 'card',
            }, { onConflict: 'id_usuario' });

        return new Response(
            JSON.stringify({
                checkout_url: session.url,
                session_id: session.id,
                valor_centavos: plano === 'mensal' ? MENSAL_VALOR_CENTAVOS : ANUAL_VALOR_CENTAVOS,
            }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        );
    } catch (err) {
        return jsonError((err as Error).message ?? 'erro desconhecido', 400);
    }
});

function jsonError(message: string, status: number) {
    return new Response(JSON.stringify({ error: message }), {
        status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
}
