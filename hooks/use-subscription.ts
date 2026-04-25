import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export type SubscriptionPlan = 'mensal' | 'anual';
export type SubscriptionStatus =
    | 'active'
    | 'trialing'
    | 'past_due'
    | 'canceled'
    | 'incomplete'
    | 'incomplete_expired'
    | 'unpaid'
    | 'paused';

export interface SubscriptionRow {
    id: string;
    id_usuario: string;
    plano: SubscriptionPlan;
    status: SubscriptionStatus;
    current_period_end: string | null;
    cancel_at_period_end: boolean;
    payment_method: string | null;
}

export function isActive(sub: SubscriptionRow | null | undefined): boolean {
    if (!sub) return false;
    if (sub.status !== 'active' && sub.status !== 'trialing') return false;
    if (sub.current_period_end && new Date(sub.current_period_end).getTime() <= Date.now()) {
        return false;
    }
    return true;
}

export function useSubscription() {
    const [subscription, setSubscription] = useState<SubscriptionRow | null>(null);
    const [loading, setLoading] = useState(true);
    const [userId, setUserId] = useState<string | null>(null);

    const fetchSub = useCallback(async (uid: string) => {
        const { data } = await supabase
            .from('subscriptions')
            .select('id, id_usuario, plano, status, current_period_end, cancel_at_period_end, payment_method')
            .eq('id_usuario', uid)
            .maybeSingle();
        setSubscription((data as SubscriptionRow | null) ?? null);
        setLoading(false);
    }, []);

    useEffect(() => {
        let cancelled = false;
        supabase.auth.getSession().then(({ data }) => {
            if (cancelled) return;
            const uid = data.session?.user?.id ?? null;
            setUserId(uid);
            if (uid) fetchSub(uid);
            else setLoading(false);
        });
        const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
            const uid = session?.user?.id ?? null;
            setUserId(uid);
            if (uid) fetchSub(uid);
            else {
                setSubscription(null);
                setLoading(false);
            }
        });
        return () => {
            cancelled = true;
            sub.subscription.unsubscribe();
        };
    }, [fetchSub]);

    useEffect(() => {
        if (!userId) return;
        const channel = supabase
            .channel(`subscription-${userId}`)
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'subscriptions', filter: `id_usuario=eq.${userId}` },
                () => fetchSub(userId),
            )
            .subscribe();
        return () => {
            supabase.removeChannel(channel);
        };
    }, [userId, fetchSub]);

    return {
        subscription,
        loading,
        isActive: isActive(subscription),
        reload: () => userId && fetchSub(userId),
    };
}
