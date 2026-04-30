import React, { useCallback, useEffect, useState } from 'react';
import {
    View, Text, Pressable, ActivityIndicator, ScrollView, Image,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase, resolveStorageUrl } from '@/lib/supabase';
import { startBannerCheckout } from '@/lib/checkout';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { Ic, Chevron, useDialog } from '@/components/design';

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
    const insets = useSafeAreaInsets();
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    const dialog = useDialog();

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
            dialog.show('Atenção', 'Selecione um cupom para divulgar.');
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
            dialog.show(
                'Pagamento iniciado',
                'Depois da confirmação do pagamento seu banner entrará no ar automaticamente.',
            );
        } catch (err: any) {
            dialog.show('Erro', err?.message ?? 'Não foi possível iniciar o pagamento.');
        } finally {
            setProcessing(false);
        }
    };

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', backgroundColor: palette.bg }}>
                <ActivityIndicator size="large" color={accent} />
            </View>
        );
    }

    const totalCents = selectedWeeks * PRICE_PER_WEEK_CENTS;
    const activeCampaigns = campaigns.filter(c => c.status === 'ativa');

    const sectionTitle = {
        fontSize: 11, fontFamily: fonts.uiBold, color: accent,
        letterSpacing: 0.4, textTransform: 'uppercase' as const, marginBottom: 12,
    };

    return (
        <View style={{ flex: 1, backgroundColor: palette.bg }}>
            <StatusBar style={dark ? 'light' : 'dark'} />

            <View style={{
                paddingTop: insets.top, backgroundColor: palette.bg,
                borderBottomWidth: 1, borderBottomColor: palette.line + '33',
            }}>
                <View style={{
                    flexDirection: 'row', alignItems: 'center',
                    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16, gap: 12,
                }}>
                    <Pressable
                        onPress={() => router.back()}
                        style={({ pressed }) => ({
                            width: 40, height: 40, borderRadius: 12,
                            backgroundColor: palette.card,
                            borderWidth: 1, borderColor: palette.line,
                            alignItems: 'center', justifyContent: 'center',
                            opacity: pressed ? 0.7 : 1,
                        })}
                    >
                        <Chevron size={18} color={palette.ink} dir="left" />
                    </Pressable>
                    <Text style={{
                        fontFamily: fonts.display, fontSize: 24, color: palette.ink,
                        letterSpacing: -0.6, flex: 1,
                    }}>Publicidade</Text>
                </View>
            </View>

            <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 60 }}>
                {/* Hero */}
                <View style={{ alignItems: 'center', marginTop: 16, marginBottom: 24 }}>
                    <LinearGradient
                        colors={[accent, accent + 'cc']}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                        style={{
                            width: 64, height: 64, borderRadius: 20,
                            justifyContent: 'center', alignItems: 'center', marginBottom: 14,
                            shadowColor: accent, shadowOpacity: 0.3,
                            shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6,
                        }}
                    >
                        <Ic.Megaphone size={28} color="#fff" />
                    </LinearGradient>
                    <Text style={{
                        fontSize: 22, fontFamily: fonts.display, color: palette.ink,
                        textAlign: 'center', letterSpacing: -0.4,
                    }}>Destaque sua oferta no carrossel</Text>
                    <Text style={{
                        fontSize: 13, color: palette.inkMuted, textAlign: 'center',
                        marginTop: 8, lineHeight: 19, paddingHorizontal: 8, fontFamily: fonts.ui,
                    }}>
                        Banners aparecem na tela inicial do app. R$ 100,00 por semana — pague com PIX ou cartão.
                    </Text>
                </View>

                {activeCampaigns.length > 0 && (
                    <View style={{ marginBottom: 16 }}>
                        <Text style={sectionTitle}>Campanhas ativas</Text>
                        {activeCampaigns.map((c) => {
                            const coupon = coupons.find(cp => cp.id === c.id_cupom);
                            return (
                                <View key={c.id} style={{
                                    backgroundColor: tokens.emerald + '15',
                                    borderRadius: 16, padding: 14, marginBottom: 10,
                                    borderWidth: 1, borderColor: tokens.emerald + '44',
                                }}>
                                    <View style={{
                                        alignSelf: 'flex-start',
                                        backgroundColor: tokens.emerald,
                                        paddingHorizontal: 8, paddingVertical: 3,
                                        borderRadius: 8, marginBottom: 6,
                                    }}>
                                        <Text style={{
                                            color: '#fff', fontSize: 10, fontFamily: fonts.uiBold,
                                            letterSpacing: 0.5,
                                        }}>NO AR</Text>
                                    </View>
                                    <Text style={{
                                        fontSize: 15, fontFamily: fonts.uiBold, color: palette.ink,
                                    }}>{coupon?.titulo ?? 'Cupom'}</Text>
                                    <Text style={{
                                        fontSize: 12, color: tokens.emeraldDeep,
                                        fontFamily: fonts.uiSemiBold, marginTop: 4,
                                    }}>
                                        {c.semanas} semana(s) · até {new Date(c.data_fim).toLocaleDateString('pt-BR')}
                                    </Text>
                                </View>
                            );
                        })}
                    </View>
                )}

                <Text style={sectionTitle}>Escolha o cupom</Text>
                {coupons.length === 0 ? (
                    <View style={{
                        backgroundColor: palette.card, borderRadius: 16, padding: 24,
                        alignItems: 'center', borderWidth: 1, borderColor: palette.line,
                    }}>
                        <Ic.Ticket size={32} color={palette.inkMuted} />
                        <Text style={{
                            marginTop: 10, color: palette.inkMuted, textAlign: 'center',
                            fontFamily: fonts.uiSemiBold,
                        }}>Crie um cupom ativo antes de contratar publicidade.</Text>
                        <Pressable
                            onPress={() => router.push('/(lojista)/criar-cupom' as any)}
                            style={({ pressed }) => ({
                                marginTop: 14, backgroundColor: accent,
                                paddingHorizontal: 22, paddingVertical: 10, borderRadius: 12,
                                opacity: pressed ? 0.85 : 1,
                            })}
                        >
                            <Text style={{
                                color: '#fff', fontFamily: fonts.uiBold,
                            }}>Criar cupom</Text>
                        </Pressable>
                    </View>
                ) : (
                    coupons.map(c => {
                        const isSelected = selectedCouponId === c.id;
                        return (
                            <Pressable
                                key={c.id}
                                onPress={() => setSelectedCouponId(c.id)}
                                style={({ pressed }) => ({
                                    backgroundColor: isSelected
                                        ? (dark ? accent + '22' : accent + '0F')
                                        : palette.card,
                                    borderRadius: 16, padding: 12, marginBottom: 10,
                                    flexDirection: 'row', alignItems: 'center', gap: 12,
                                    borderWidth: 2,
                                    borderColor: isSelected ? accent : palette.line,
                                    opacity: pressed ? 0.85 : 1,
                                })}
                            >
                                <View style={{
                                    width: 44, height: 44, borderRadius: 12,
                                    backgroundColor: accent + '15',
                                    justifyContent: 'center', alignItems: 'center', overflow: 'hidden',
                                }}>
                                    {c.banner_url ? (
                                        <Image source={{ uri: resolveStorageUrl(c.banner_url) }} style={{ width: '100%', height: '100%', resizeMode: 'cover' }} />
                                    ) : (
                                        <Ic.Ticket size={18} color={accent} />
                                    )}
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={{
                                        fontSize: 14, fontFamily: fonts.uiBold, color: palette.ink,
                                    }} numberOfLines={1}>{c.titulo}</Text>
                                    <Text style={{
                                        fontSize: 12, color: palette.inkMuted, marginTop: 2,
                                        fontFamily: fonts.ui,
                                    }}>
                                        válido até {new Date(c.data_validade).toLocaleDateString('pt-BR')}
                                    </Text>
                                </View>
                                <View style={{
                                    width: 22, height: 22, borderRadius: 11,
                                    borderWidth: 2, borderColor: isSelected ? accent : palette.line,
                                    justifyContent: 'center', alignItems: 'center',
                                }}>
                                    {isSelected && (
                                        <View style={{
                                            width: 12, height: 12, borderRadius: 6, backgroundColor: accent,
                                        }} />
                                    )}
                                </View>
                            </Pressable>
                        );
                    })
                )}

                {coupons.length > 0 && (
                    <>
                        <Text style={[sectionTitle, { marginTop: 16 }]}>Duração</Text>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 }}>
                            {WEEK_OPTIONS.map(n => {
                                const isSelected = selectedWeeks === n;
                                return (
                                    <Pressable
                                        key={n}
                                        onPress={() => setSelectedWeeks(n)}
                                        style={({ pressed }) => ({
                                            flexGrow: 1, minWidth: '30%',
                                            paddingVertical: 12, paddingHorizontal: 14,
                                            borderRadius: 14,
                                            backgroundColor: isSelected
                                                ? (dark ? accent + '22' : accent + '0F')
                                                : palette.card,
                                            borderWidth: 2,
                                            borderColor: isSelected ? accent : palette.line,
                                            alignItems: 'center',
                                            opacity: pressed ? 0.85 : 1,
                                        })}
                                    >
                                        <Text style={{
                                            fontSize: 15, fontFamily: fonts.displayBold,
                                            color: isSelected ? accent : palette.ink,
                                            letterSpacing: -0.3,
                                        }}>{n} sem</Text>
                                        <Text style={{
                                            fontSize: 11, fontFamily: fonts.uiSemiBold,
                                            color: isSelected ? accent : palette.inkMuted,
                                            marginTop: 2,
                                        }}>R$ {(n * 100).toFixed(2).replace('.', ',')}</Text>
                                    </Pressable>
                                );
                            })}
                        </View>

                        <View style={{
                            backgroundColor: palette.card, borderRadius: 18, padding: 16,
                            marginTop: 18, marginBottom: 12,
                            borderWidth: 1, borderColor: palette.line,
                        }}>
                            <SummaryRow label="Duração" value={`${selectedWeeks} semana(s)`} />
                            <SummaryRow label="Valor por semana" value="R$ 100,00" />
                            <View style={{
                                flexDirection: 'row', justifyContent: 'space-between',
                                paddingTop: 12, marginTop: 6,
                                borderTopWidth: 1, borderTopColor: palette.line,
                            }}>
                                <Text style={{
                                    color: palette.ink, fontSize: 15, fontFamily: fonts.displayBold,
                                }}>Total</Text>
                                <Text style={{
                                    color: accent, fontSize: 22, fontFamily: fonts.displayBold,
                                    letterSpacing: -0.5,
                                }}>R$ {(totalCents / 100).toFixed(2).replace('.', ',')}</Text>
                            </View>
                        </View>

                        <Pressable
                            onPress={handlePurchase}
                            disabled={processing}
                            style={({ pressed }) => ({
                                borderRadius: 18, overflow: 'hidden',
                                opacity: pressed || processing ? 0.85 : 1,
                                shadowColor: accent, shadowOpacity: 0.3,
                                shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6,
                            })}
                        >
                            <LinearGradient
                                colors={[accent, accent + 'cc']}
                                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                                style={{
                                    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
                                    paddingVertical: 16, gap: 10,
                                }}
                            >
                                {processing ? (
                                    <ActivityIndicator color="#fff" />
                                ) : (
                                    <>
                                        <Ic.Cart size={16} color="#fff" />
                                        <Text style={{
                                            color: '#fff', fontFamily: fonts.uiBold, fontSize: 15,
                                            letterSpacing: 0.3,
                                        }}>Pagar com PIX ou cartão</Text>
                                    </>
                                )}
                            </LinearGradient>
                        </Pressable>
                        <Text style={{
                            color: palette.inkMuted, fontSize: 11, textAlign: 'center',
                            marginTop: 10, lineHeight: 16, fontFamily: fonts.ui,
                        }}>
                            Pagamento processado pela Stripe. O banner entra no ar após confirmação.
                        </Text>
                    </>
                )}
            </ScrollView>
        </View>
    );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
    const { palette, fonts } = useDesignTheme();
    return (
        <View style={{
            flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6,
        }}>
            <Text style={{
                color: palette.inkMuted, fontSize: 13, fontFamily: fonts.uiMedium,
            }}>{label}</Text>
            <Text style={{
                color: palette.ink, fontSize: 14, fontFamily: fonts.uiBold,
            }}>{value}</Text>
        </View>
    );
}
