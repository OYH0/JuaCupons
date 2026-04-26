import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useFocusEffect } from 'expo-router';

export type RomeiroTier = 'Bronze' | 'Prata' | 'Ouro' | 'Diamante';

export interface TierInfo {
    name: RomeiroTier;
    /** Limiar em cupons resgatados pra alcançar este tier. */
    threshold: number;
    /** Próximo tier (null se já no topo). */
    next: RomeiroTier | null;
    nextThreshold: number | null;
    /** Quantos cupons faltam pro próximo tier. */
    toNext: number;
    /** 0..1 — progresso dentro da faixa atual. */
    progress: number;
}

const TIERS: { name: RomeiroTier; threshold: number }[] = [
    { name: 'Bronze', threshold: 0 },
    { name: 'Prata', threshold: 10 },
    { name: 'Ouro', threshold: 30 },
    { name: 'Diamante', threshold: 100 },
];

export function getTier(redeemedCount: number): TierInfo {
    let current = TIERS[0];
    let next: typeof TIERS[number] | null = TIERS[1] ?? null;
    for (let i = 0; i < TIERS.length; i++) {
        if (redeemedCount >= TIERS[i].threshold) {
            current = TIERS[i];
            next = TIERS[i + 1] ?? null;
        }
    }
    const span = next ? next.threshold - current.threshold : 1;
    const into = Math.max(0, redeemedCount - current.threshold);
    return {
        name: current.name,
        threshold: current.threshold,
        next: next?.name ?? null,
        nextThreshold: next?.threshold ?? null,
        toNext: next ? Math.max(0, next.threshold - redeemedCount) : 0,
        progress: next ? Math.min(1, into / span) : 1,
    };
}

export interface UseUserStatsResult {
    totalSaved: number;
    redeemedCount: number;
    favoritesCount: number;
    tier: TierInfo;
    loading: boolean;
    reload: () => void;
}

export function useUserStats(userId: string | null | undefined): UseUserStatsResult {
    const [totalSaved, setTotalSaved] = useState(0);
    const [redeemedCount, setRedeemedCount] = useState(0);
    const [favoritesCount, setFavoritesCount] = useState(0);
    const [loading, setLoading] = useState(false);

    const fetchStats = useCallback(async (uid: string) => {
        setLoading(true);
        try {
            const [savingsRes, favsRes] = await Promise.all([
                supabase
                    .from('user_coupons')
                    .select('coupons (valor_original, desconto_percentual)')
                    .eq('id_usuario', uid)
                    .eq('status', 'resgatado'),
                supabase
                    .from('store_favorites')
                    .select('id_loja', { count: 'exact', head: true })
                    .eq('id_usuario', uid),
            ]);
            const total = (savingsRes.data ?? []).reduce((acc: number, r: any) => {
                const c = r.coupons;
                if (!c?.valor_original || !c?.desconto_percentual) return acc;
                return acc + (Number(c.valor_original) * Number(c.desconto_percentual)) / 100;
            }, 0);
            setTotalSaved(total);
            setRedeemedCount(savingsRes.data?.length ?? 0);
            setFavoritesCount(favsRes.count ?? 0);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!userId) {
            setTotalSaved(0); setRedeemedCount(0); setFavoritesCount(0);
            return;
        }
        fetchStats(userId);
        const channel = supabase.channel(`user-stats-${userId}`)
            .on('postgres_changes',
                { event: '*', schema: 'public', table: 'user_coupons', filter: `id_usuario=eq.${userId}` },
                () => fetchStats(userId))
            .on('postgres_changes',
                { event: '*', schema: 'public', table: 'store_favorites', filter: `id_usuario=eq.${userId}` },
                () => fetchStats(userId))
            .subscribe();
        return () => { supabase.removeChannel(channel); };
    }, [userId, fetchStats]);

    useFocusEffect(useCallback(() => {
        if (userId) fetchStats(userId);
    }, [userId, fetchStats]));

    return {
        totalSaved,
        redeemedCount,
        favoritesCount,
        tier: getTier(redeemedCount),
        loading,
        reload: () => userId && fetchStats(userId),
    };
}
