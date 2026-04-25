// @ts-nocheck — Edge Runtime Deno
import { corsHeaders } from '../_shared/cors.ts';
import { computeBannerTotal, getStripe } from '../_shared/stripe.ts';
import { getServiceClient, getUserFromAuth } from '../_shared/supabase.ts';

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

    try {
        const user = await getUserFromAuth(req);
        const body = await req.json().catch(() => ({}));
        const { id_loja, id_cupom, semanas, data_inicio } = body as {
            id_loja?: string;
            id_cupom?: string | null;
            semanas?: number;
            data_inicio?: string;
        };
        if (!id_loja || !semanas || !data_inicio) {
            return jsonError('id_loja, semanas e data_inicio são obrigatórios', 400);
        }

        const supabase = getServiceClient();

        // 1) Valida que o usuário é dono da loja
        const { data: store, error: storeErr } = await supabase
            .from('stores')
            .select('id, id_lojista, nome')
            .eq('id', id_loja)
            .maybeSingle();
        if (storeErr) throw storeErr;
        if (!store || store.id_lojista !== user.id) {
            return jsonError('loja não pertence ao usuário', 403);
        }

        // 2) Se tiver cupom, valida que é da loja
        if (id_cupom) {
            const { data: coupon } = await supabase
                .from('coupons')
                .select('id, id_loja')
                .eq('id', id_cupom)
                .maybeSingle();
            if (!coupon || coupon.id_loja !== id_loja) {
                return jsonError('cupom inválido para a loja', 400);
            }
        }

        const inicio = new Date(data_inicio);
        if (Number.isNaN(inicio.getTime())) {
            return jsonError('data_inicio inválida', 400);
        }
        const fim = new Date(inicio);
        fim.setDate(fim.getDate() + semanas * 7);

        const totalCentavos = computeBannerTotal(semanas);
        const stripe = getStripe();

        const successUrl = Deno.env.get('APP_SUCCESS_URL') ?? 'juacupons://checkout/success';
        const cancelUrl = Deno.env.get('APP_CANCEL_URL') ?? 'juacupons://checkout/cancel';

        // 3) Cria Checkout Session one-off com cartão + PIX
        const session = await stripe.checkout.sessions.create({
            mode: 'payment',
            payment_method_types: ['card', 'pix'],
            line_items: [{
                quantity: 1,
                price_data: {
                    currency: 'brl',
                    unit_amount: totalCentavos,
                    product_data: {
                        name: `Banner JuaCupons - ${semanas} semana(s)`,
                        description: `Loja: ${store.nome}`,
                    },
                },
            }],
            success_url: `${successUrl}?type=banner`,
            cancel_url: `${cancelUrl}?type=banner`,
            locale: 'pt-BR',
            metadata: {
                supabase_user_id: user.id,
                id_loja,
                id_cupom: id_cupom ?? '',
                semanas: String(semanas),
                data_inicio: inicio.toISOString(),
                data_fim: fim.toISOString(),
            },
            payment_intent_data: {
                metadata: {
                    supabase_user_id: user.id,
                    id_loja,
                    id_cupom: id_cupom ?? '',
                },
            },
        });

        // 4) Registra campanha pendente — webhook ativa ao pagar
        const { data: inserted, error: insertErr } = await supabase
            .from('banner_campaigns')
            .insert({
                id_loja,
                id_cupom: id_cupom ?? null,
                data_inicio: inicio.toISOString(),
                data_fim: fim.toISOString(),
                semanas,
                valor_pago_centavos: totalCentavos,
                stripe_payment_intent_id: null,
                status: 'pendente',
            })
            .select('id')
            .single();
        if (insertErr) throw insertErr;

        return new Response(
            JSON.stringify({
                checkout_url: session.url,
                session_id: session.id,
                campaign_id: inserted.id,
                valor_centavos: totalCentavos,
                data_fim: fim.toISOString(),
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
