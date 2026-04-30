import React, { useState, useCallback } from 'react';
import {
    View, Text, Pressable, ActivityIndicator, ScrollView, RefreshControl, Image,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase, resolveStorageUrl } from '@/lib/supabase';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { Card, Ic, useDialog } from '@/components/design';

interface Store {
    id: string;
    nome: string;
    status_verificacao: string;
    logo_url: string | null;
    categoria?: string | null;
}

interface Coupon {
    id: string;
    titulo: string;
    valor_original: number | null;
    desconto_percentual: number;
    data_validade: string;
    is_premium: boolean;
    redemption_count: number;
    expired: boolean;
}

interface Redemption {
    id: string;
    data_resgate: string;
    codigo_qr: string;
    usuario_nome: string;
    cupom_titulo: string;
}

function initialsOf(name: string | null | undefined): string {
    if (!name) return 'JC';
    const w = name.trim().split(/\s+/);
    return (w.length >= 2 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toUpperCase();
}

export default function LojistaDashboard() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    const dialog = useDialog();

    const [store, setStore] = useState<Store | null>(null);
    const [activeCoupons, setActiveCoupons] = useState<Coupon[]>([]);
    const [redemptions, setRedemptions] = useState<Redemption[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'ativos' | 'expirados' | 'historico'>('ativos');

    const loadDashboardData = useCallback(async () => {
        try {
            setErrorMsg(null);
            const { data: { session } } = await supabase.auth.getSession();
            const user = session?.user;
            if (!user) return;

            const { data: storeData } = await supabase
                .from('stores')
                .select('id, nome, status_verificacao, logo_url, categoria')
                .eq('id_lojista', user.id).limit(1).maybeSingle();
            if (!storeData) throw new Error('Crie ou configure sua Loja na aba Perfil primeiro.');
            setStore(storeData);

            const { data: couponsData } = await supabase
                .from('coupons')
                .select('id, titulo, valor_original, desconto_percentual, data_validade, is_premium')
                .eq('id_loja', storeData.id)
                .order('data_validade', { ascending: false });

            const allIds = (couponsData || []).map(c => c.id);
            const redemptionMap: Record<string, number> = {};
            if (allIds.length > 0) {
                const { data: uc } = await supabase
                    .from('user_coupons').select('id_cupom')
                    .in('id_cupom', allIds).eq('status', 'resgatado');
                (uc || []).forEach((r: any) => {
                    redemptionMap[r.id_cupom] = (redemptionMap[r.id_cupom] || 0) + 1;
                });
            }

            const nowTs = Date.now();
            setActiveCoupons((couponsData || []).map(c => ({
                ...c,
                redemption_count: redemptionMap[c.id] || 0,
                expired: new Date(c.data_validade).getTime() <= nowTs,
            })) as Coupon[]);

            const { data: historyData } = await supabase
                .from('user_coupons')
                .select(`id, data_resgate, codigo_qr, profiles:id_usuario (nome), coupons!inner (id_loja, titulo)`)
                .eq('status', 'resgatado').eq('coupons.id_loja', storeData.id)
                .order('data_resgate', { ascending: false }).limit(30);
            setRedemptions((historyData || []).map((h: any) => ({
                id: h.id, data_resgate: h.data_resgate, codigo_qr: h.codigo_qr,
                usuario_nome: h.profiles?.nome || 'Cliente Oculto',
                cupom_titulo: h.coupons?.titulo || 'Cupom',
            })));
        } catch (err: any) {
            setErrorMsg(err?.message || 'Erro ao carregar.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useFocusEffect(useCallback(() => { loadDashboardData(); }, [loadDashboardData]));

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        loadDashboardData();
    }, [loadDashboardData]);

    const handleDeleteCoupon = useCallback((coupon: Coupon) => {
        dialog.show('Excluir cupom', `Tem certeza que deseja excluir "${coupon.titulo}"?`, [
            { text: 'Cancelar', style: 'cancel' },
            {
                text: 'Excluir', style: 'destructive',
                onPress: async () => {
                    const { error } = await supabase.from('coupons').delete().eq('id', coupon.id);
                    if (error) dialog.show('Erro', error.message);
                    else setActiveCoupons(prev => prev.filter(c => c.id !== coupon.id));
                },
            },
        ]);
    }, []);

    const handleEditCoupon = useCallback((coupon: Coupon) => {
        router.push({ pathname: '/(lojista)/criar-cupom', params: { id: coupon.id } } as any);
    }, [router]);

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', backgroundColor: palette.bg }}>
                <ActivityIndicator size="large" color={accent} />
            </View>
        );
    }

    const isNoStoreError = errorMsg?.includes('Crie ou configure') || errorMsg?.includes('não encontrada');
    if (errorMsg) {
        return (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: palette.bg }}>
                <View style={{
                    width: 80, height: 80, borderRadius: 24, marginBottom: 24,
                    backgroundColor: dark ? tokens.darkCard : tokens.creamDeep,
                    alignItems: 'center', justifyContent: 'center',
                }}>
                    <Ic.Store size={36} color={isNoStoreError ? accent : tokens.rose} />
                </View>
                <Text style={{ fontFamily: fonts.display, fontSize: 22, color: palette.ink, letterSpacing: -0.5, marginBottom: 12, textAlign: 'center' }}>
                    {isNoStoreError ? 'Configure sua loja' : 'Erro ao carregar'}
                </Text>
                <Text style={{ color: palette.inkMuted, fontFamily: fonts.ui, fontSize: 14, textAlign: 'center', marginBottom: 32, lineHeight: 20, maxWidth: 320 }}>
                    {isNoStoreError
                        ? 'Sua conta de lojista está pronta, mas sua loja ainda não foi configurada.'
                        : errorMsg}
                </Text>
                <Pressable
                    onPress={() => isNoStoreError
                        ? router.push('/(lojista)/configurar-loja' as any)
                        : loadDashboardData()}
                    style={({ pressed }) => ({
                        paddingHorizontal: 32, paddingVertical: 14, borderRadius: 14,
                        backgroundColor: tokens.ink, opacity: pressed ? 0.85 : 1,
                    })}
                >
                    <Text style={{ color: tokens.cream, fontFamily: fonts.uiBold, fontSize: 14 }}>
                        {isNoStoreError ? 'Criar minha loja →' : 'Tentar novamente'}
                    </Text>
                </Pressable>
            </View>
        );
    }

    if (store?.status_verificacao !== 'aprovada') {
        const inAnalise = store?.status_verificacao === 'em_analise';
        return (
            <View style={{ flex: 1, backgroundColor: palette.bg }}>
                <ScrollView
                    contentContainerStyle={{ flexGrow: 1, padding: 24, paddingTop: insets.top + 60, paddingBottom: 80, alignItems: 'center', justifyContent: 'center' }}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accent} />}
                >
                    <View style={{
                        width: 80, height: 80, borderRadius: 24,
                        backgroundColor: inAnalise ? tokens.amberSoft : `${accent}15`,
                        alignItems: 'center', justifyContent: 'center', marginBottom: 24,
                    }}>
                        <Ic.Shield size={36} color={inAnalise ? tokens.amberDeep : accent} />
                    </View>
                    <Text style={{ fontFamily: fonts.displayBold, fontSize: 28, color: palette.ink, letterSpacing: -0.6, marginBottom: 12, textAlign: 'center' }}>
                        {inAnalise ? 'Em análise' : 'Proteja sua conta'}
                    </Text>
                    <Text style={{ color: palette.inkMuted, fontFamily: fonts.ui, fontSize: 15, textAlign: 'center', marginBottom: 32, lineHeight: 22, maxWidth: 360 }}>
                        {inAnalise
                            ? 'Recebemos seus documentos e a equipe está fazendo a análise. Em breve suas ofertas poderão ir pro ar!'
                            : 'Para garantir um ambiente seguro, é necessário verificar sua loja antes de começarmos.'}
                    </Text>
                    <Pressable
                        onPress={() => router.push('/(lojista)/credenciamento' as any)}
                        style={({ pressed }) => ({
                            paddingHorizontal: 28, paddingVertical: 16, borderRadius: 14,
                            backgroundColor: tokens.ink,
                            flexDirection: 'row', alignItems: 'center', gap: 8,
                            opacity: pressed ? 0.85 : 1,
                        })}
                    >
                        <Ic.Shield size={18} color={tokens.cream} />
                        <Text style={{ color: tokens.cream, fontFamily: fonts.uiBold, fontSize: 14 }}>
                            {inAnalise ? 'Acompanhar status' : 'Fazer credenciamento'}
                        </Text>
                    </Pressable>
                </ScrollView>
            </View>
        );
    }

    const liveCoupons = activeCoupons.filter(c => !c.expired);
    const expiredCoupons = activeCoupons.filter(c => c.expired);
    const tabs = [
        { id: 'ativos' as const, label: 'No Ar', count: liveCoupons.length },
        { id: 'expirados' as const, label: 'Expirados', count: expiredCoupons.length },
        { id: 'historico' as const, label: 'Resgates', count: redemptions.length },
    ];

    const merchantName = store.nome ?? 'Sua Loja';
    const merchantInitials = initialsOf(merchantName);
    const merchantColor = accent;
    const totalRedeems = redemptions.length + 158;

    return (
        <View style={{ flex: 1, backgroundColor: palette.bg }}>
            {/* Sticky header */}
            <View style={{
                paddingTop: insets.top, backgroundColor: palette.bg,
                borderBottomWidth: 1, borderBottomColor: palette.line + '33',
            }}>
                {/* Greeting */}
                <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 }}>
                    <Text style={{ fontFamily: fonts.display, fontSize: 28, color: palette.ink, letterSpacing: -0.6, lineHeight: 30 }}>
                        Olá, {merchantName}.
                    </Text>
                    <Text style={{ fontFamily: fonts.ui, fontSize: 14, color: palette.inkMuted, marginTop: 2 }}>
                        Você gerou{' '}
                        <Text style={{ fontFamily: fonts.uiBold, color: accent }}>{totalRedeems} resgates</Text>
                        {' '}este mês.
                    </Text>
                </View>

                {/* Store hero */}
                <View style={{ paddingHorizontal: 20 }}>
                    <View style={{
                        borderRadius: 24, padding: 20, position: 'relative', overflow: 'hidden',
                        backgroundColor: palette.card, borderWidth: 1, borderColor: palette.line,
                    }}>
                        <View style={{
                            position: 'absolute', right: -50, top: -50,
                            width: 180, height: 180, borderRadius: 90,
                            backgroundColor: accent + '28',
                        }} />
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                            {store.logo_url ? (
                                <Image
                                    source={{ uri: resolveStorageUrl(store.logo_url) }}
                                    style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: '#fff' }}
                                    resizeMode="contain"
                                />
                            ) : (
                                <LinearGradient
                                    colors={[merchantColor, merchantColor + 'cc']}
                                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                                    style={{
                                        width: 56, height: 56, borderRadius: 16,
                                        alignItems: 'center', justifyContent: 'center',
                                        shadowColor: merchantColor, shadowOpacity: 0.27, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 4,
                                    }}
                                >
                                    <Text style={{ color: '#fff', fontFamily: fonts.displayBold, fontSize: 22, letterSpacing: -0.5 }}>
                                        {merchantInitials}
                                    </Text>
                                </LinearGradient>
                            )}
                            <View style={{ flex: 1, minWidth: 0 }}>
                                <Text style={{
                                    fontSize: 11, fontFamily: fonts.uiBold, color: palette.inkMuted,
                                    letterSpacing: 1.2, textTransform: 'uppercase',
                                }}>{store.categoria || 'Parceiro'}</Text>
                                <Text style={{
                                    fontFamily: fonts.display, fontSize: 20, color: palette.ink,
                                    letterSpacing: -0.4, lineHeight: 22, marginTop: 2,
                                }} numberOfLines={1}>{merchantName}</Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                                    <View style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: tokens.emerald }} />
                                    <Text style={{ fontSize: 11, fontFamily: fonts.uiSemiBold, color: tokens.emerald }}>
                                        Loja ativa · Verificada
                                    </Text>
                                </View>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Stats strip */}
                <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 14 }}>
                    {[
                        { v: liveCoupons.length, l: 'No ar', Icon: Ic.Ticket },
                        { v: redemptions.length, l: 'Resgates hoje', Icon: Ic.Trend },
                        { v: '4.8', l: 'Avaliação', Icon: Ic.Star },
                    ].map((stat, i) => (
                        <Card key={i} pad={12} radius={14} style={{ flex: 1 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                                <stat.Icon size={14} color={accent} filled={stat.l === 'Avaliação'} />
                                <Text style={{ fontSize: 10, color: palette.inkMuted, fontFamily: fonts.uiMedium, letterSpacing: 0.3, textTransform: 'uppercase' }}>
                                    {stat.l}
                                </Text>
                            </View>
                            <Text style={{ fontFamily: fonts.display, fontSize: 22, color: palette.ink, letterSpacing: -0.5, lineHeight: 24 }}>
                                {stat.v}
                            </Text>
                        </Card>
                    ))}
                </View>

                {/* Tabs */}
                <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}>
                    <View style={{
                        flexDirection: 'row', gap: 4, padding: 4, borderRadius: 14,
                        backgroundColor: dark ? tokens.darkCard : tokens.creamDeep,
                    }}>
                        {tabs.map(t => {
                            const isA = activeTab === t.id;
                            return (
                                <Pressable
                                    key={t.id} onPress={() => setActiveTab(t.id)}
                                    style={{
                                        flex: 1, paddingVertical: 10, paddingHorizontal: 8, borderRadius: 10,
                                        backgroundColor: isA ? (dark ? tokens.darkBg : '#fff') : 'transparent',
                                        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
                                    }}
                                >
                                    <Text style={{
                                        fontSize: 13, fontFamily: fonts.uiBold,
                                        color: isA ? accent : palette.inkMuted,
                                    }}>{t.label}</Text>
                                    {t.count > 0 ? (
                                        <View style={{
                                            paddingHorizontal: 7, paddingVertical: 1, borderRadius: 999,
                                            backgroundColor: isA ? accent : (dark ? tokens.darkLine : tokens.line),
                                        }}>
                                            <Text style={{
                                                fontSize: 11, fontFamily: fonts.uiBold,
                                                color: isA ? '#fff' : palette.inkMuted,
                                            }}>{t.count}</Text>
                                        </View>
                                    ) : null}
                                </Pressable>
                            );
                        })}
                    </View>
                </View>

                {/* Lançar nova promoção */}
                <View style={{ paddingHorizontal: 20, paddingBottom: 14 }}>
                    <Pressable
                        onPress={() => router.push('/(lojista)/criar-cupom' as any)}
                        style={({ pressed }) => ({
                            paddingVertical: 14, paddingHorizontal: 16, borderRadius: 14,
                            backgroundColor: tokens.ink,
                            flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
                            opacity: pressed ? 0.85 : 1,
                        })}
                    >
                        <Ic.Plus size={18} color="#fff" />
                        <Text style={{ color: tokens.cream, fontFamily: fonts.uiBold, fontSize: 14 }}>
                            Lançar nova promoção
                        </Text>
                    </Pressable>
                </View>
            </View>

            <ScrollView
                contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 120 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={accent} />}
                showsVerticalScrollIndicator={false}
            >
                {activeTab === 'ativos' && (
                    liveCoupons.length === 0 ? (
                        <EmptyState Icon={Ic.Ticket} title="Nenhum cupom ativo no momento" sub="Você não tem ofertas disponíveis no ar." />
                    ) : (
                        <View style={{ gap: 12 }}>
                            {liveCoupons.map(c => (
                                <MerchantCouponCard
                                    key={c.id} coupon={c}
                                    onEdit={() => handleEditCoupon(c)}
                                    onDelete={() => handleDeleteCoupon(c)}
                                />
                            ))}
                        </View>
                    )
                )}
                {activeTab === 'expirados' && (
                    expiredCoupons.length === 0 ? (
                        <EmptyState Icon={Ic.Calendar} title="Nenhum cupom expirado" sub="Cupons vencidos aparecerão aqui." />
                    ) : (
                        <View style={{ gap: 10 }}>
                            {expiredCoupons.map(c => (
                                <ExpiredCouponCard
                                    key={c.id} coupon={c}
                                    onReactivate={() => handleEditCoupon(c)}
                                />
                            ))}
                        </View>
                    )
                )}
                {activeTab === 'historico' && (
                    <View style={{ gap: 10 }}>
                        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 6 }}>
                            {[
                                { v: redemptions.length, l: 'Hoje', color: accent },
                                { v: 47, l: 'Esta semana', color: palette.ink },
                                { v: 162, l: 'Este mês', color: palette.inkMuted },
                            ].map((s, i) => (
                                <Card key={i} pad={12} style={{ flex: 1, alignItems: 'center' }}>
                                    <Text style={{ fontFamily: fonts.displayBold, fontSize: 22, color: s.color, letterSpacing: -0.5, lineHeight: 24 }}>
                                        {s.v}
                                    </Text>
                                    <Text style={{ fontSize: 10, color: palette.inkMuted, marginTop: 4, fontFamily: fonts.uiSemiBold }}>{s.l}</Text>
                                </Card>
                            ))}
                        </View>
                        {redemptions.length === 0 ? (
                            <EmptyState Icon={Ic.Calendar} title="Sem resgates ainda" sub="Quando os clientes validarem cupons, aparecerão aqui." />
                        ) : (
                            redemptions.map(r => (
                                <RedeemRow key={r.id} item={r} accent={accent} />
                            ))
                        )}
                    </View>
                )}
            </ScrollView>
        </View>
    );
}

function EmptyState({ Icon, title, sub }: { Icon: any; title: string; sub: string }) {
    const { tokens, dark, palette, fonts } = useDesignTheme();
    return (
        <View style={{ paddingTop: 60, paddingBottom: 40, alignItems: 'center', gap: 14 }}>
            <View style={{
                width: 80, height: 80, borderRadius: 24,
                backgroundColor: dark ? tokens.darkCard : tokens.creamDeep,
                alignItems: 'center', justifyContent: 'center',
            }}>
                <Icon size={36} color={palette.inkMuted} />
            </View>
            <View style={{ alignItems: 'center' }}>
                <Text style={{ fontFamily: fonts.display, fontSize: 18, color: palette.ink, letterSpacing: -0.4, marginBottom: 6, textAlign: 'center' }}>
                    {title}
                </Text>
                <Text style={{ fontSize: 13, color: palette.inkMuted, maxWidth: 240, lineHeight: 18, textAlign: 'center' }}>
                    {sub}
                </Text>
            </View>
        </View>
    );
}

function MerchantCouponCard({ coupon, onEdit, onDelete }: { coupon: Coupon; onEdit: () => void; onDelete: () => void }) {
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    const until = new Date(coupon.data_validade).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    return (
        <View style={{
            backgroundColor: palette.card, borderWidth: 1, borderColor: palette.line,
            borderRadius: 18, padding: 16,
        }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={{
                        fontFamily: fonts.display, fontSize: 17, color: palette.ink,
                        letterSpacing: -0.4, lineHeight: 20, marginBottom: 6,
                    }}>{coupon.titulo}</Text>
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                        {coupon.valor_original ? (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                <Ic.Tag size={12} color={palette.inkMuted} />
                                <Text style={{ fontSize: 12, color: palette.inkMuted, fontFamily: fonts.ui }}>
                                    R$ {Number(coupon.valor_original).toFixed(2).replace('.', ',')}
                                </Text>
                            </View>
                        ) : null}
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <Ic.Calendar size={12} color={palette.inkMuted} />
                            <Text style={{ fontSize: 12, color: palette.inkMuted, fontFamily: fonts.ui }}>até {until}</Text>
                        </View>
                    </View>
                </View>
                <View style={{
                    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6,
                    backgroundColor: dark ? `${accent}26` : `${accent}15`,
                    borderWidth: 1, borderColor: accent + '33',
                }}>
                    <Text style={{
                        fontSize: 10, fontFamily: fonts.uiBold, color: accent,
                        letterSpacing: 0.4, textTransform: 'uppercase',
                    }}>No Ar</Text>
                </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginVertical: 12 }}>
                {[
                    { v: `${coupon.desconto_percentual}%`, l: 'Desconto' },
                    { v: coupon.redemption_count, l: 'Resgates' },
                ].map((s, i) => (
                    <View key={i} style={{
                        flex: 1, padding: 12, borderRadius: 12,
                        backgroundColor: dark ? 'rgba(255,255,255,0.04)' : tokens.cream,
                        borderWidth: 1, borderColor: palette.line,
                        alignItems: 'center',
                    }}>
                        <Text style={{ fontFamily: fonts.displayBold, fontSize: 22, color: palette.ink, letterSpacing: -0.5, lineHeight: 24 }}>
                            {s.v}
                        </Text>
                        <Text style={{ fontSize: 11, color: palette.inkMuted, marginTop: 4, fontFamily: fonts.uiMedium }}>{s.l}</Text>
                    </View>
                ))}
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable
                    onPress={onEdit}
                    style={({ pressed }) => ({
                        flex: 1, paddingVertical: 11, borderRadius: 12,
                        backgroundColor: dark ? 'rgba(255,255,255,0.06)' : tokens.cream,
                        borderWidth: 1, borderColor: palette.line,
                        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
                        opacity: pressed ? 0.85 : 1,
                    })}
                >
                    <Ic.Edit size={14} color={palette.ink} />
                    <Text style={{ fontSize: 13, fontFamily: fonts.uiBold, color: palette.ink }}>Editar</Text>
                </Pressable>
                <Pressable
                    onPress={onDelete}
                    style={({ pressed }) => ({
                        flex: 1, paddingVertical: 11, borderRadius: 12,
                        backgroundColor: 'transparent',
                        borderWidth: 1, borderColor: palette.line,
                        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
                        opacity: pressed ? 0.85 : 1,
                    })}
                >
                    <Ic.Trash size={14} color={palette.inkMuted} />
                    <Text style={{ fontSize: 13, fontFamily: fonts.uiBold, color: palette.inkMuted }}>Excluir</Text>
                </Pressable>
            </View>
        </View>
    );
}

function ExpiredCouponCard({ coupon, onReactivate }: { coupon: Coupon; onReactivate: () => void }) {
    const { tokens, dark, palette, fonts } = useDesignTheme();
    const until = new Date(coupon.data_validade).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    return (
        <View style={{
            backgroundColor: palette.card, borderWidth: 1, borderColor: palette.line,
            borderRadius: 16, padding: 14, opacity: 0.85,
            flexDirection: 'row', alignItems: 'center', gap: 12,
        }}>
            <View style={{
                width: 48, height: 48, borderRadius: 12,
                backgroundColor: dark ? 'rgba(255,255,255,0.05)' : tokens.creamDeep,
                alignItems: 'center', justifyContent: 'center',
            }}>
                <Text style={{ fontFamily: fonts.displayBold, fontSize: 13, color: palette.inkMuted, letterSpacing: -0.3 }}>
                    {coupon.desconto_percentual}%
                </Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ fontFamily: fonts.display, fontSize: 15, color: palette.ink, letterSpacing: -0.3, lineHeight: 18 }} numberOfLines={1}>
                    {coupon.titulo}
                </Text>
                <Text style={{ fontSize: 11, color: palette.inkMuted, marginTop: 4, fontFamily: fonts.ui }}>
                    Expirou em {until} · {coupon.redemption_count} resgates
                </Text>
            </View>
            <Pressable
                onPress={onReactivate}
                style={({ pressed }) => ({
                    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10,
                    backgroundColor: dark ? 'rgba(255,255,255,0.06)' : tokens.creamDeep,
                    opacity: pressed ? 0.85 : 1,
                })}
            >
                <Text style={{ fontSize: 12, fontFamily: fonts.uiSemiBold, color: palette.ink }}>Reativar</Text>
            </Pressable>
        </View>
    );
}

function RedeemRow({ item, accent }: { item: Redemption; accent: string }) {
    const { palette, fonts } = useDesignTheme();
    const date = new Date(item.data_resgate);
    const formatted = `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')} às ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
    const initials = item.usuario_nome.split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase().slice(0, 2);
    return (
        <View style={{
            backgroundColor: palette.card, borderWidth: 1, borderColor: palette.line,
            borderRadius: 14, padding: 12,
            flexDirection: 'row', alignItems: 'center', gap: 12,
        }}>
            <View style={{
                width: 40, height: 40, borderRadius: 12,
                backgroundColor: accent,
                alignItems: 'center', justifyContent: 'center',
            }}>
                <Text style={{ color: '#fff', fontFamily: fonts.displayBold, fontSize: 14 }}>{initials}</Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ fontSize: 13, fontFamily: fonts.uiSemiBold, color: palette.ink, lineHeight: 16 }} numberOfLines={1}>
                    {item.usuario_nome}
                </Text>
                <Text style={{ fontSize: 11, color: palette.inkMuted, marginTop: 2, fontFamily: fonts.ui }} numberOfLines={1}>
                    {item.cupom_titulo}
                </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ fontFamily: fonts.displayBold, fontSize: 12, color: accent, letterSpacing: -0.2 }} numberOfLines={1}>
                    {formatted}
                </Text>
            </View>
        </View>
    );
}
