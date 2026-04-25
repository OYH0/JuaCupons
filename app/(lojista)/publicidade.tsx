import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Alert, StyleSheet, ScrollView, Image } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter, useFocusEffect } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { LinearGradient } from 'expo-linear-gradient';
import AnimatedHeaderLayout from '../../components/AnimatedHeaderLayout';
import { supabase, resolveStorageUrl } from '@/lib/supabase';
import { startBannerCheckout } from '@/lib/checkout';

const PRICE_PER_WEEK_CENTS = 100 * 100;

interface Coupon {
    id: string;
    titulo: string;
    banner_url: string | null;
    data_validade: string;
}

interface Campaign {
    id: string;
    id_cupom: string | null;
    data_inicio: string;
    data_fim: string;
    semanas: number;
    valor_pago_centavos: number;
    status: 'pendente' | 'ativa' | 'encerrada' | 'cancelada';
}

const WEEK_OPTIONS = [1, 2, 4, 8, 12];

export default function PublicidadeScreen() {
    const router = useRouter();
    const [storeId, setStoreId] = useState<string | null>(null);
    const [coupons, setCoupons] = useState<Coupon[]>([]);
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);
    const [selectedCouponId, setSelectedCouponId] = useState<string | null>(null);
    const [selectedWeeks, setSelectedWeeks] = useState<number>(1);

    const load = useCallback(async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            const user = session?.user;
            if (!user) { router.replace('/login' as any); return; }

            const { data: storeRow } = await supabase
                .from('stores')
                .select('id')
                .eq('id_lojista', user.id)
                .maybeSingle();
            if (!storeRow) { setLoading(false); return; }
            setStoreId(storeRow.id);

            const nowIso = new Date().toISOString();
            const [{ data: couponsRows }, { data: campaignsRows }] = await Promise.all([
                supabase
                    .from('coupons')
                    .select('id, titulo, banner_url, data_validade')
                    .eq('id_loja', storeRow.id)
                    .gt('data_validade', nowIso)
                    .order('data_validade', { ascending: true }),
                supabase
                    .from('banner_campaigns')
                    .select('id, id_cupom, data_inicio, data_fim, semanas, valor_pago_centavos, status')
                    .eq('id_loja', storeRow.id)
                    .order('data_inicio', { ascending: false })
                    .limit(20),
            ]);

            setCoupons((couponsRows ?? []) as Coupon[]);
            setCampaigns((campaignsRows ?? []) as Campaign[]);
            if ((couponsRows ?? []).length > 0 && !selectedCouponId) {
                setSelectedCouponId(couponsRows![0].id);
            }
        } finally {
            setLoading(false);
        }
    }, [router, selectedCouponId]);

    useEffect(() => { load(); }, [load]);
    useFocusEffect(useCallback(() => { load(); }, [load]));

    useEffect(() => {
        if (!storeId) return;
        const channel = supabase
            .channel(`banner-campaigns-${storeId}`)
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'banner_campaigns', filter: `id_loja=eq.${storeId}` },
                () => load(),
            )
            .subscribe();
        return () => { supabase.removeChannel(channel); };
    }, [storeId, load]);

    const handlePurchase = async () => {
        if (!storeId || !selectedCouponId) {
            Alert.alert('Atenção', 'Selecione um cupom para divulgar.');
            return;
        }
        try {
            setProcessing(true);
            await startBannerCheckout({
                id_loja: storeId,
                id_cupom: selectedCouponId,
                semanas: selectedWeeks,
                data_inicio: new Date().toISOString(),
            });
            Alert.alert(
                'Pagamento iniciado',
                'Depois da confirmação do pagamento seu banner entrará no ar automaticamente.',
            );
        } catch (err: any) {
            Alert.alert('Erro', err?.message ?? 'Não foi possível iniciar o pagamento.');
        } finally {
            setProcessing(false);
        }
    };

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', backgroundColor: '#f8fafc' }}>
                <ActivityIndicator size="large" color="#0d9488" />
            </View>
        );
    }

    const totalCents = selectedWeeks * PRICE_PER_WEEK_CENTS;
    const activeCampaigns = campaigns.filter(c => c.status === 'ativa');

    return (
        <AnimatedHeaderLayout title="Publicidade" showHeader>
            <StatusBar style="light" />
            <ScrollView contentContainerStyle={s.content}>
                <View style={s.heroCard}>
                    <LinearGradient colors={['#0d9488', '#0f766e']} style={s.heroIcon}>
                        <FontAwesome name="bullhorn" size={26} color="#fff" />
                    </LinearGradient>
                    <Text style={s.heroTitle}>Destaque sua oferta no carrossel</Text>
                    <Text style={s.heroSub}>
                        Banners aparecem na tela inicial do app. R$ 100,00 por semana — pague com PIX ou cartão.
                    </Text>
                </View>

                {activeCampaigns.length > 0 && (
                    <View style={s.section}>
                        <Text style={s.sectionTitle}>Campanhas ativas</Text>
                        {activeCampaigns.map((c) => {
                            const coupon = coupons.find(cp => cp.id === c.id_cupom);
                            return (
                                <View key={c.id} style={s.activeCard}>
                                    <View style={s.activeBadge}>
                                        <Text style={s.activeBadgeText}>NO AR</Text>
                                    </View>
                                    <Text style={s.activeTitle}>{coupon?.titulo ?? 'Cupom'}</Text>
                                    <Text style={s.activeMeta}>
                                        {c.semanas} semana(s) • até {new Date(c.data_fim).toLocaleDateString('pt-BR')}
                                    </Text>
                                </View>
                            );
                        })}
                    </View>
                )}

                <View style={s.section}>
                    <Text style={s.sectionTitle}>Escolha o cupom</Text>
                    {coupons.length === 0 ? (
                        <View style={s.emptyBox}>
                            <FontAwesome name="ticket" size={32} color="#cbd5e1" />
                            <Text style={s.emptyText}>Crie um cupom ativo antes de contratar publicidade.</Text>
                            <TouchableOpacity
                                style={s.createCouponBtn}
                                onPress={() => router.push('/(lojista)/criar-cupom' as any)}
                            >
                                <Text style={s.createCouponBtnText}>Criar Cupom</Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        coupons.map(c => (
                            <TouchableOpacity
                                key={c.id}
                                style={[s.couponItem, selectedCouponId === c.id && s.couponItemSelected]}
                                onPress={() => setSelectedCouponId(c.id)}
                                activeOpacity={0.85}
                            >
                                <View style={s.couponThumb}>
                                    {c.banner_url ? (
                                        <Image source={{ uri: resolveStorageUrl(c.banner_url) }} style={s.couponThumbImg} />
                                    ) : (
                                        <FontAwesome name="image" size={18} color="#0d9488" />
                                    )}
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={s.couponItemTitle} numberOfLines={1}>{c.titulo}</Text>
                                    <Text style={s.couponItemMeta}>
                                        válido até {new Date(c.data_validade).toLocaleDateString('pt-BR')}
                                    </Text>
                                </View>
                                <View style={[s.radio, selectedCouponId === c.id && s.radioSelected]}>
                                    {selectedCouponId === c.id && <View style={s.radioDot} />}
                                </View>
                            </TouchableOpacity>
                        ))
                    )}
                </View>

                {coupons.length > 0 && (
                    <>
                        <View style={s.section}>
                            <Text style={s.sectionTitle}>Duração</Text>
                            <View style={s.weeksGrid}>
                                {WEEK_OPTIONS.map(n => (
                                    <TouchableOpacity
                                        key={n}
                                        style={[s.weekChip, selectedWeeks === n && s.weekChipSelected]}
                                        onPress={() => setSelectedWeeks(n)}
                                        activeOpacity={0.85}
                                    >
                                        <Text style={[s.weekChipText, selectedWeeks === n && s.weekChipTextSelected]}>
                                            {n} sem
                                        </Text>
                                        <Text style={[s.weekChipPrice, selectedWeeks === n && s.weekChipPriceSelected]}>
                                            R$ {(n * 100).toFixed(2).replace('.', ',')}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        <View style={s.summaryCard}>
                            <View style={s.summaryRow}>
                                <Text style={s.summaryLabel}>Duração</Text>
                                <Text style={s.summaryValue}>{selectedWeeks} semana(s)</Text>
                            </View>
                            <View style={s.summaryRow}>
                                <Text style={s.summaryLabel}>Valor por semana</Text>
                                <Text style={s.summaryValue}>R$ 100,00</Text>
                            </View>
                            <View style={[s.summaryRow, s.summaryRowTotal]}>
                                <Text style={s.summaryLabelTotal}>Total</Text>
                                <Text style={s.summaryValueTotal}>
                                    R$ {(totalCents / 100).toFixed(2).replace('.', ',')}
                                </Text>
                            </View>
                        </View>

                        <TouchableOpacity
                            style={[s.payBtn, processing && { opacity: 0.7 }]}
                            onPress={handlePurchase}
                            disabled={processing}
                            activeOpacity={0.85}
                        >
                            <LinearGradient
                                colors={['#0d9488', '#0f766e']}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 0 }}
                                style={s.payGradient}
                            >
                                {processing ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <>
                                        <FontAwesome name="credit-card" size={16} color="#fff" style={{ marginRight: 10 }} />
                                        <Text style={s.payText}>Pagar com PIX ou cartão</Text>
                                    </>
                                )}
                            </LinearGradient>
                        </TouchableOpacity>
                        <Text style={s.fineprint}>
                            Pagamento processado pela Stripe. O banner entra no ar após confirmação.
                        </Text>
                    </>
                )}
            </ScrollView>
        </AnimatedHeaderLayout>
    );
}

const s = StyleSheet.create({
    content: { padding: 20, paddingBottom: 60 },
    heroCard: { alignItems: 'center', marginBottom: 20 },
    heroIcon: {
        width: 64, height: 64, borderRadius: 20,
        justifyContent: 'center', alignItems: 'center', marginBottom: 14,
    },
    heroTitle: { fontSize: 20, fontWeight: '900', color: '#0f172a', textAlign: 'center' },
    heroSub: { fontSize: 13, color: '#64748b', textAlign: 'center', marginTop: 6, lineHeight: 19, paddingHorizontal: 10 },

    section: { marginTop: 16, marginBottom: 8 },
    sectionTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a', marginBottom: 10, letterSpacing: 0.2 },

    activeCard: {
        backgroundColor: '#f0fdfa', borderRadius: 16, padding: 14, marginBottom: 10,
        borderWidth: 1, borderColor: '#ccfbf1',
    },
    activeBadge: {
        alignSelf: 'flex-start', backgroundColor: '#0d9488', paddingHorizontal: 8, paddingVertical: 3,
        borderRadius: 8, marginBottom: 6,
    },
    activeBadgeText: { color: '#fff', fontSize: 10, fontWeight: '900', letterSpacing: 0.5 },
    activeTitle: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
    activeMeta: { fontSize: 12, color: '#0d9488', fontWeight: '700', marginTop: 4 },

    couponItem: {
        backgroundColor: '#fff', borderRadius: 16, padding: 12, marginBottom: 10,
        flexDirection: 'row', alignItems: 'center', gap: 12,
        borderWidth: 2, borderColor: '#e2e8f0',
    },
    couponItemSelected: { borderColor: '#0d9488', backgroundColor: '#f0fdfa' },
    couponThumb: {
        width: 44, height: 44, borderRadius: 12, backgroundColor: '#f0fdfa',
        justifyContent: 'center', alignItems: 'center', overflow: 'hidden',
    },
    couponThumbImg: { width: '100%', height: '100%', resizeMode: 'cover' },
    couponItemTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a' },
    couponItemMeta: { fontSize: 12, color: '#64748b', marginTop: 2 },
    radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#cbd5e1', justifyContent: 'center', alignItems: 'center' },
    radioSelected: { borderColor: '#0d9488' },
    radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#0d9488' },

    emptyBox: {
        backgroundColor: '#fff', borderRadius: 16, padding: 24, alignItems: 'center',
        borderWidth: 1, borderColor: '#f1f5f9',
    },
    emptyText: { marginTop: 10, color: '#64748b', textAlign: 'center', fontWeight: '600' },
    createCouponBtn: {
        marginTop: 14, backgroundColor: '#0d9488', paddingHorizontal: 22, paddingVertical: 10,
        borderRadius: 12,
    },
    createCouponBtnText: { color: '#fff', fontWeight: '800' },

    weeksGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    weekChip: {
        flexGrow: 1, minWidth: '30%', paddingVertical: 12, paddingHorizontal: 14,
        borderRadius: 14, backgroundColor: '#fff', borderWidth: 2, borderColor: '#e2e8f0',
        alignItems: 'center',
    },
    weekChipSelected: { borderColor: '#0d9488', backgroundColor: '#f0fdfa' },
    weekChipText: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
    weekChipTextSelected: { color: '#0d9488' },
    weekChipPrice: { fontSize: 11, fontWeight: '700', color: '#64748b', marginTop: 2 },
    weekChipPriceSelected: { color: '#0f766e' },

    summaryCard: {
        backgroundColor: '#fff', borderRadius: 18, padding: 16, marginTop: 18, marginBottom: 12,
        borderWidth: 1, borderColor: '#f1f5f9',
    },
    summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
    summaryRowTotal: {
        borderTopWidth: 1, borderTopColor: '#f1f5f9', marginTop: 6, paddingTop: 12,
    },
    summaryLabel: { color: '#64748b', fontSize: 13, fontWeight: '600' },
    summaryValue: { color: '#0f172a', fontSize: 14, fontWeight: '700' },
    summaryLabelTotal: { color: '#0f172a', fontSize: 15, fontWeight: '800' },
    summaryValueTotal: { color: '#0d9488', fontSize: 20, fontWeight: '900' },

    payBtn: { borderRadius: 18, overflow: 'hidden', elevation: 4 },
    payGradient: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingVertical: 16,
    },
    payText: { color: '#fff', fontWeight: '900', fontSize: 15, letterSpacing: 0.3 },
    fineprint: { color: '#94a3b8', fontSize: 11, textAlign: 'center', marginTop: 10, lineHeight: 16 },
});
