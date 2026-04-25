// @ts-nocheck — Edge Runtime Deno
import { getStripe } from '../_shared/stripe.ts';
import { getServiceClient } from '../_shared/supabase.ts';

Deno.serve(async (req) => {
    if (req.method !== 'POST') return new Response('method not allowed', { status: 405 });

    const signature = req.headers.get('stripe-signature');
    const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
    if (!signature || !webhookSecret) return new Response('missing signature', { status: 400 });

    const stripe = getStripe();
    const supabase = getServiceClient();

    let event;
    try {
        const payload = await req.text();
        event = await stripe.webhooks.constructEventAsync(payload, signature, webhookSecret);
    } catch (err) {
        return new Response(`signature error: ${(err as Error).message}`, { status: 400 });
    }

    try {
        switch (event.type) {
            case 'checkout.session.completed': {
                const session = event.data.object;
                if (session.mode === 'subscription') {
                    const userId = session.metadata?.supabase_user_id;
                    const plano = session.metadata?.plano;
                    const subscriptionId = session.subscription as string;
                    if (userId && subscriptionId) {
                        const sub = await stripe.subscriptions.retrieve(subscriptionId);
                        await supabase.from('subscriptions').upsert({
                            id_usuario: userId,
                            stripe_subscription_id: subscriptionId,
                            stripe_price_id: sub.items.data[0]?.price.id ?? null,
                            plano: plano ?? 'mensal',
                            status: mapStripeStatus(sub.status),
                            current_period_end: sub.current_period_end
                                ? new Date(sub.current_period_end * 1000).toISOString()
                                : null,
                            cancel_at_period_end: sub.cancel_at_period_end ?? false,
                            payment_method: 'card',
                        }, { onConflict: 'id_usuario' });
                    }
                }
                if (session.mode === 'payment') {
                    // Banner campaign
                    const paymentIntentId = session.payment_intent as string;
                    const metadata = session.metadata ?? {};
                    const { id_loja, semanas, data_inicio, data_fim } = metadata;
                    if (id_loja && paymentIntentId) {
                        await supabase
                            .from('banner_campaigns')
                            .update({
                                status: 'ativa',
                                stripe_payment_intent_id: paymentIntentId,
                            })
                            .match({
                                id_loja,
                                semanas: Number(semanas),
                                data_inicio,
                                data_fim,
                                status: 'pendente',
                            });
                    }
                }
                break;
            }

            case 'customer.subscription.updated':
            case 'customer.subscription.deleted': {
                const sub = event.data.object;
                const userId = sub.metadata?.supabase_user_id;
                if (userId) {
                    await supabase.from('subscriptions').update({
                        status: mapStripeStatus(sub.status),
                        current_period_end: sub.current_period_end
                            ? new Date(sub.current_period_end * 1000).toISOString()
                            : null,
                        cancel_at_period_end: sub.cancel_at_period_end ?? false,
                    }).eq('id_usuario', userId);
                }
                break;
            }

            case 'invoice.payment_failed': {
                const invoice = event.data.object;
                const subId = invoice.subscription as string | null;
                if (subId) {
                    await supabase.from('subscriptions')
                        .update({ status: 'past_due' })
                        .eq('stripe_subscription_id', subId);
                }
                break;
            }

            case 'payment_intent.payment_failed': {
                const pi = event.data.object;
                await supabase.from('banner_campaigns')
                    .update({ status: 'cancelada' })
                    .eq('stripe_payment_intent_id', pi.id);
                break;
            }

            default:
                // ignorado
                break;
        }
        return new Response('ok', { status: 200 });
    } catch (err) {
        console.error('webhook handler error', err);
        return new Response(`handler error: ${(err as Error).message}`, { status: 500 });
    }
});

function mapStripeStatus(status: string) {
    const allowed = ['active', 'trialing', 'past_due', 'canceled', 'incomplete', 'incomplete_expired', 'unpaid', 'paused'];
    return allowed.includes(status) ? status : 'incomplete';
}
