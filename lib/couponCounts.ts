import { supabase } from '@/lib/supabase';

export async function fetchCouponCounts(storeIds: string[]): Promise<Record<string, number>> {
    if (storeIds.length === 0) return {};
    const { data } = await supabase
        .from('coupons')
        .select('id_loja')
        .in('id_loja', storeIds)
        .gt('data_validade', new Date().toISOString());
    const counts: Record<string, number> = {};
    (data || []).forEach((c: any) => {
        counts[c.id_loja] = (counts[c.id_loja] || 0) + 1;
    });
    return counts;
}
