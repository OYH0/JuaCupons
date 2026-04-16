import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { supabase } from '@/lib/supabase';
import AnimatedHeaderLayout from '../../components/AnimatedHeaderLayout';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { LinearGradient } from 'expo-linear-gradient';

interface Store {
    id: string;
    nome: string;
    status_verificacao: string;
}

interface Coupon {
    id: string;
    titulo: string;
    quantidade_total: number;
    quantidade_disponivel: number;
    data_validade: string;
    is_premium: boolean;
}

interface Redemption {
    id: string;
    data_resgate: string;
    codigo_qr: string;
    usuario_nome: string;
    cupom_titulo: string;
}

export default function LojistaDashboard() {
    const router = useRouter();
    const [store, setStore] = useState<Store | null>(null);
    const [activeCoupons, setActiveCoupons] = useState<Coupon[]>([]);
    const [redemptions, setRedemptions] = useState<Redemption[]>([]);
    
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const [activeTab, setActiveTab] = useState<'ativos' | 'historico'>('ativos');

    const loadDashboardData = useCallback(async () => {
        try {
            setErrorMsg(null);
            const { data: { session }, error: authError } = await supabase.auth.getSession();
            if (authError) throw authError;
            const user = session?.user;
            if (!user) return;

            // 1. Load Store
            const { data: storeData, error: storeError } = await supabase
                .from('stores')
                .select('id, nome, status_verificacao')
                .eq('id_lojista', user.id)
                .limit(1)
                .maybeSingle();

            if (storeError) throw storeError;
            if (!storeData) throw new Error('Crie ou configure sua Loja na aba Perfil primeiro.');
            setStore(storeData);

            // 2. Load Active Coupons
            const { data: couponsData, error: couponsErr } = await supabase
                .from('coupons')
                .select('id, titulo, quantidade_total, quantidade_disponivel, data_validade, is_premium')
                .eq('id_loja', storeData.id)
                .order('data_validade', { ascending: true });
            
            if (couponsErr) throw couponsErr;
            const valid = (couponsData || []).filter(c => new Date(c.data_validade) > new Date() && c.quantidade_disponivel > 0);
            setActiveCoupons(valid);

            // 3. Load Used History
            const { data: historyData, error: historyErr } = await supabase
                .from('user_coupons')
                .select(`
                    id, 
                    data_resgate, 
                    codigo_qr, 
                    profiles:id_usuario (nome),
                    coupons!inner (id_loja, titulo)
                `)
                .eq('status', 'resgatado')
                .eq('coupons.id_loja', storeData.id)
                .order('data_resgate', { ascending: false })
                .limit(30);

            if (historyErr) throw historyErr;
            
            const formattedHistory = (historyData || []).map((h: any) => ({
                id: h.id,
                data_resgate: h.data_resgate,
                codigo_qr: h.codigo_qr,
                usuario_nome: h.profiles?.nome || 'Cliente Oculto',
                cupom_titulo: h.coupons?.titulo || 'Cupom',
            }));
            setRedemptions(formattedHistory);

        } catch (err: any) {
            setErrorMsg(err?.message || 'Erro ao carregar os dados.');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadDashboardData();
        }, [loadDashboardData])
    );

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        loadDashboardData();
    }, [loadDashboardData]);

    const formatDate = (dateString: string) => {
        try {
            const d = new Date(dateString);
            return `${d.getDate().toString().padStart(2,'0')}/${(d.getMonth() + 1).toString().padStart(2,'0')} às ${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}`;
        } catch { return dateString; }
    };

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', backgroundColor: '#f8fafc' }}>
                <ActivityIndicator size="large" color="#0d9488" />
            </View>
        );
    }

    // Caso especial: lojista sem loja cadastrada
    const isNoStoreError = errorMsg?.includes('Crie ou configure') || errorMsg?.includes('não encontrada') || errorMsg?.includes('not found');

    if (errorMsg) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8fafc', padding: 20 }}>
                <FontAwesome 
                    name={isNoStoreError ? 'shopping-bag' : 'exclamation-circle'} 
                    size={64} 
                    color={isNoStoreError ? '#0d9488' : '#ef4444'} 
                    style={{ marginBottom: 24 }} 
                />
                <Text style={{ 
                    color: isNoStoreError ? '#0f172a' : '#ef4444', 
                    fontWeight: '800', 
                    marginBottom: 12, 
                    textAlign: 'center', 
                    fontSize: isNoStoreError ? 22 : 16 
                }}>
                    {isNoStoreError ? 'Configure sua Loja' : 'Erro ao carregar'}
                </Text>
                {isNoStoreError && (
                    <Text style={{ color: '#64748b', textAlign: 'center', fontSize: 15, marginBottom: 32, lineHeight: 22 }}>
                        Sua conta de lojista está pronta, mas sua loja ainda não foi configurada. Configure agora para começar a criar cupons!
                    </Text>
                )}
                {!isNoStoreError && (
                    <Text style={{ color: '#64748b', textAlign: 'center', fontSize: 14, marginBottom: 24 }}>{errorMsg}</Text>
                )}
                {isNoStoreError ? (
                    <TouchableOpacity 
                        onPress={() => router.push('/(lojista)/configurar-loja' as any)} 
                        style={[s.retryBtn, { backgroundColor: '#f0fdfa', borderColor: '#0d9488', paddingHorizontal: 32 }]}
                    >
                        <Text style={[s.retryText, { color: '#0d9488', fontSize: 16 }]}>Criar Minha Loja →</Text>
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity onPress={loadDashboardData} style={s.retryBtn}>
                        <Text style={s.retryText}>Tentar Novamente</Text>
                    </TouchableOpacity>
                )}
            </View>
        );
    }

    return (
        <AnimatedHeaderLayout title="Minha Loja">
            <View style={{ marginTop: 16, paddingHorizontal: 20 }}>
                <View style={[s.headerInfo, s.overlappingCard]}>
                    <View style={s.storeIcon}>
                        <FontAwesome name="shopping-bag" size={18} color="#0d9488" />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={s.storeNameDark}>{store?.nome || 'Sua Loja'}</Text>
                        <Text style={[s.storeStatusDark, store?.status_verificacao !== 'aprovada' && { color: '#f59e0b' }]}>
                            {store?.status_verificacao === 'aprovada' ? '● Loja Ativa e Verificada' : 
                             store?.status_verificacao === 'em_analise' ? '● Documentação em Análise' :
                             store?.status_verificacao === 'rejeitada' ? '● Documentação Rejeitada' : '● Credenciamento Pendente'}
                        </Text>
                    </View>
                </View>
            </View>

            {store?.status_verificacao !== 'aprovada' ? (
                <ScrollView 
                    contentContainerStyle={{flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24, paddingBottom: 60}} 
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#0d9488" />}
                >
                    <FontAwesome name={store?.status_verificacao === 'em_analise' ? 'clock-o' : 'shield'} size={64} color={store?.status_verificacao === 'em_analise' ? '#f59e0b' : '#0d9488'} style={{ marginBottom: 24, marginTop: 40 }} />
                    <Text style={{ fontSize: 24, fontWeight: '800', color: '#1e293b', textAlign: 'center', marginBottom: 12 }}>
                        {store?.status_verificacao === 'em_analise' ? 'Em Análise' : 'Proteja sua Conta'}
                    </Text>
                    <Text style={{ fontSize: 16, color: '#64748b', textAlign: 'center', marginBottom: 40, lineHeight: 24 }}>
                        {store?.status_verificacao === 'em_analise' 
                            ? 'Recebemos seus documentos e equipe está fazendo a análise. Em breve suas ofertas poderão ir pro ar!'
                            : 'Para garantir um ambiente blindado contra fraudes, é necessário verificar a legalidade da sua loja antes de começarmos.'}
                    </Text>
                    
                    <TouchableOpacity 
                        style={[s.createPromoBtn, { width: '100%', maxWidth: 400 }]}
                        activeOpacity={0.8}
                        onPress={() => router.push('/(lojista)/credenciamento')}
                    >
                        <LinearGradient
                            colors={['#0d9488', '#0f766e'] as any}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={s.createPromoGradient}
                        >
                            <FontAwesome name="lock" size={18} color="#ffffff" style={{ marginRight: 8 }} />
                            <Text style={s.createPromoText}>
                                {store?.status_verificacao === 'em_analise' ? 'Acompanhar Situação' : 'Fazer Credenciamento Agora'}
                            </Text>
                        </LinearGradient>
                    </TouchableOpacity>
                    <Text style={{fontSize: 13, color: '#94a3b8', textAlign: 'center', marginTop: 24}}>
                        <FontAwesome name="arrow-down" size={12} /> Puxe para baixo para atualizar seu status
                    </Text>
                </ScrollView>
            ) : (
                <>
                    <View style={s.tabsRow}>
                        <TouchableOpacity 
                            style={[s.tabBtn, activeTab === 'ativos' && s.tabActive]} 
                            onPress={() => setActiveTab('ativos')}
                            activeOpacity={0.8}
                        >
                            <Text style={[s.tabText, activeTab === 'ativos' && s.tabTextActive]}>Cupons no Ar</Text>
                            {activeCoupons.length > 0 && (
                                <View style={s.tabBadge}><Text style={s.tabBadgeText}>{activeCoupons.length}</Text></View>
                            )}
                        </TouchableOpacity>

                        <TouchableOpacity 
                            style={[s.tabBtn, activeTab === 'historico' && s.tabActive]} 
                            onPress={() => setActiveTab('historico')}
                            activeOpacity={0.8}
                        >
                            <Text style={[s.tabText, activeTab === 'historico' && s.tabTextActive]}>Últimos Resgates</Text>
                        </TouchableOpacity>
                    </View>

                    <TouchableOpacity
                        style={s.createPromoBtn}
                        activeOpacity={0.8}
                        onPress={() => router.push('/(lojista)/criar-cupom' as any)}
                    >
                        <LinearGradient
                            colors={['#0d9488', '#0f766e'] as any}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={s.createPromoGradient}
                        >
                            <FontAwesome name="plus-circle" size={18} color="#ffffff" style={{ marginRight: 8 }} />
                            <Text style={s.createPromoText}>Lançar Nova Promoção</Text>
                        </LinearGradient>
                    </TouchableOpacity>

                    <ScrollView 
                        contentContainerStyle={s.scrollContent}
                        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#0d9488" />}
                    >
                        {activeTab === 'ativos' && (
                            <View>
                                {activeCoupons.length === 0 ? (
                                    <View style={s.emptyState}>
                                        <FontAwesome name="ticket" size={48} color="#cbd5e1" style={{marginBottom: 16}} />
                                        <Text style={s.emptyTitle}>Nenhum cupom ativo no momento</Text>
                                        <Text style={s.emptySub}>Você não tem ofertas disponíveis no ar.</Text>
                                    </View>
                                ) : (
                                    activeCoupons.map((coupon) => (
                                        <View key={coupon.id} style={s.couponCard}>
                                            <View style={s.couponHeader}>
                                                <Text style={s.couponTitle}>{coupon.titulo}</Text>
                                                {coupon.is_premium && (
                                                    <FontAwesome name="star" size={16} color="#f59e0b" />
                                                )}
                                            </View>
                                            
                                            <View style={s.couponStats}>
                                                <View style={s.statBox}>
                                                    <Text style={s.statBoxVal}>{coupon.quantidade_total - coupon.quantidade_disponivel}</Text>
                                                    <Text style={s.statBoxLbl}>Resgatados</Text>
                                                </View>
                                                <View style={s.statBox}>
                                                    <Text style={s.statBoxVal}>{coupon.quantidade_disponivel}</Text>
                                                    <Text style={s.statBoxLbl}>Sobrando</Text>
                                                </View>
                                            </View>
                                        </View>
                                    ))
                                )}
                            </View>
                        )}

                        {activeTab === 'historico' && (
                            <View>
                                {redemptions.length === 0 ? (
                                    <View style={s.emptyState}>
                                        <FontAwesome name="history" size={48} color="#cbd5e1" style={{marginBottom: 16}} />
                                        <Text style={s.emptyTitle}>Sem resgates ainda</Text>
                                        <Text style={s.emptySub}>Quando os clientes validarem cupons na sua loja, aparecerão aqui.</Text>
                                    </View>
                                ) : (
                                    redemptions.map((redemption) => (
                                        <View key={redemption.id} style={s.redemptionCard}>
                                            <View style={s.redemptionAvatar}>
                                                <Text style={s.redemptionAvatarLetter}>{redemption.usuario_nome.charAt(0).toUpperCase()}</Text>
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <Text style={s.redemptionUser}>{redemption.usuario_nome}</Text>
                                                <Text style={s.redemptionTitle} numberOfLines={1}>{redemption.cupom_titulo}</Text>
                                                <Text style={s.redemptionDate}>{formatDate(redemption.data_resgate)}</Text>
                                            </View>
                                            <View style={s.successWrap}>
                                                <FontAwesome name="check" size={12} color="#fff" />
                                            </View>
                                        </View>
                                    ))
                                )}
                            </View>
                        )}
                    </ScrollView>
                </>
            )}
        </AnimatedHeaderLayout>
    );
}

const s = StyleSheet.create({
    headerInfo: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff',
        borderRadius: 20, padding: 16, borderWidth: 1, borderColor: '#f1f5f9',
    },
    overlappingCard: {
        elevation: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10,
    },
    storeIcon: {
        width: 44, height: 44, borderRadius: 14, backgroundColor: '#f0fdfa',
        justifyContent: 'center', alignItems: 'center', marginRight: 16,
    },
    storeNameDark: { color: '#0f172a', fontWeight: '800', fontSize: 18, },
    storeStatusDark: { color: '#0d9488', fontSize: 12, fontWeight: '700', marginTop: 2, },
    retryBtn: {
        backgroundColor: '#fef2f2', paddingVertical: 12, paddingHorizontal: 24,
        borderRadius: 16, borderWidth: 1, borderColor: '#fecaca',
    },
    retryText: { color: '#dc2626', fontWeight: '700', },
    
    // Tabs
    tabsRow: {
        flexDirection: 'row', backgroundColor: '#e2e8f0', borderRadius: 16,
        padding: 4, marginHorizontal: 20, marginTop: 16, marginBottom: 16,
    },
    tabBtn: {
        flex: 1, paddingVertical: 12, alignItems: 'center', borderRadius: 12,
        flexDirection: 'row', justifyContent: 'center',
    },
    tabActive: {
        backgroundColor: '#ffffff', elevation: 2, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4, shadowOffset:{width:0, height:2}
    },
    tabText: { color: '#64748b', fontWeight: '700', fontSize: 14 },
    tabTextActive: { color: '#0d9488' },
    tabBadge: {
        backgroundColor: '#ef4444', borderRadius: 10, paddingHorizontal: 6, paddingVertical: 2, marginLeft: 6,
    },
    tabBadgeText: { color: '#fff', fontSize: 10, fontWeight: '900' },

    createPromoBtn: {
        marginHorizontal: 20,
        marginBottom: 16,
        borderRadius: 16,
        overflow: 'hidden',
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
    },
    createPromoGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
    },
    createPromoText: {
        color: '#ffffff',
        fontSize: 15,
        fontWeight: '800',
    },

    scrollContent: { paddingHorizontal: 20, paddingBottom: 100 },

    // Empty State
    emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60, paddingHorizontal: 20 },
    emptyTitle: { fontSize: 18, color: '#334155', fontWeight: '800', marginBottom: 6, textAlign: 'center' },
    emptySub: { fontSize: 14, color: '#94a3b8', textAlign: 'center', lineHeight: 20 },

    // Coupon Card
    couponCard: {
        backgroundColor: '#fff', borderRadius: 20, padding: 20, marginBottom: 14,
        borderWidth: 1.5, borderColor: '#f1f5f9', elevation: 3, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: {width:0, height:4}
    },
    couponHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
    couponTitle: { fontSize: 16, fontWeight: '800', color: '#1e293b', flex: 1, paddingRight: 10 },
    
    couponStats: { flexDirection: 'row', gap: 12 },
    statBox: {
        flex: 1, backgroundColor: '#f8fafc', borderRadius: 14, padding: 12, alignItems: 'center',
        borderWidth: 1, borderColor: '#e2e8f0'
    },
    statBoxVal: { fontSize: 22, fontWeight: '900', color: '#0d9488' },
    statBoxLbl: { fontSize: 12, color: '#64748b', fontWeight: '600', marginTop: 4 },

    // Redemption Card
    redemptionCard: {
        backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', borderRadius: 18,
        padding: 16, marginBottom: 12, elevation: 2, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6, shadowOffset: {width:0,height:3}
    },
    redemptionAvatar: {
        width: 44, height: 44, borderRadius: 22, backgroundColor: '#ccfbf1',
        justifyContent: 'center', alignItems: 'center', marginRight: 14,
    },
    redemptionAvatarLetter: { fontSize: 18, fontWeight: '800', color: '#0d9488' },
    redemptionUser: { fontSize: 15, fontWeight: '800', color: '#1e293b' },
    redemptionTitle: { fontSize: 13, color: '#64748b', fontWeight: '500', marginTop: 2 },
    redemptionDate: { fontSize: 11, color: '#94a3b8', fontWeight: '600', marginTop: 6 },
    successWrap: {
        width: 24, height: 24, borderRadius: 12, backgroundColor: '#10b981',
        justifyContent: 'center', alignItems: 'center'
    }
});
