import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, Modal, ActivityIndicator, StyleSheet, Image } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { supabase, resolveStorageUrl } from '@/lib/supabase';
import AnimatedHeaderLayout from '../../components/AnimatedHeaderLayout';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';

interface Store {
    nome: string;
    logo_url: string | null;
}

interface Coupon {
    titulo: string;
    data_validade?: string;
    banner_url: string | null;
    desconto_percentual: number | null;
    stores: Store | null;
}

interface UserCoupon {
    id: string;
    codigo_qr: string;
    status: string;
    data_resgate: string | null;
    coupons: Coupon | null;
}

const CouponTimer = ({ expireDate }: { expireDate?: string }) => {
    const [timeLeft, setTimeLeft] = useState('');

    useEffect(() => {
        if (!expireDate) return;

        const interval = setInterval(() => {
            const now = new Date().getTime();
            const end = new Date(expireDate).getTime();
            const diff = end - now;

            if (diff <= 0) {
                setTimeLeft("Expirado");
                clearInterval(interval);
                return;
            }

            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);

            let str = 'Válido por ';
            if (days > 0) str += `${days}d `;
            str += `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            
            setTimeLeft(str);
        }, 1000);

        return () => clearInterval(interval);
    }, [expireDate]);

    if (!expireDate) return null;
    
    return <Text style={s.modalTimer}>{timeLeft || 'Calculando...'}</Text>;
};

export default function WalletScreen() {
    const params = useLocalSearchParams<{ tab?: string }>();
    const [activeTab, setActiveTab] = useState(params.tab === 'resgatado' ? 'resgatado' : 'disponivel');

    useEffect(() => {
        if (params.tab === 'resgatado' || params.tab === 'disponivel') {
            setActiveTab(params.tab);
        }
    }, [params.tab]);
    const [modalVisible, setModalVisible] = useState(false);
    const [selectedCoupon, setSelectedCoupon] = useState<UserCoupon | null>(null);
    const [walletCoupons, setWalletCoupons] = useState<UserCoupon[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const fetchWallet = async (userId: string) => {
        setLoading(true);
        setErrorMsg(null);
        try {
            const { data, error } = await supabase
                .from('user_coupons')
                .select(`id, codigo_qr, status, data_resgate, coupons (titulo, data_validade, banner_url, desconto_percentual, stores (nome, logo_url))`)
                .eq('id_usuario', userId)
                .order('data_resgate', { ascending: false, nullsFirst: false });

            if (error) throw error;
            if (data) setWalletCoupons(data as unknown as UserCoupon[]);
        } catch (err: any) {
            setErrorMsg(err?.message || 'Não foi possível carregar sua carteira.');
        } finally {
            setLoading(false);
        }
    };

    const [currentUserId, setCurrentUserId] = useState<string | null>(null);

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            setCurrentUserId(session?.user?.id ?? null);
        });
        const { data: sub } = supabase.auth.onAuthStateChange((_evt, session) => {
            setCurrentUserId(session?.user?.id ?? null);
        });
        return () => sub.subscription.unsubscribe();
    }, []);

    useFocusEffect(
        useCallback(() => {
            if (currentUserId) {
                fetchWallet(currentUserId);
            } else {
                setWalletCoupons([]);
                setModalVisible(false);
                setSelectedCoupon(null);
                setLoading(false);
            }
        }, [currentUserId])
    );

    useEffect(() => {
        if (!currentUserId) {
            setWalletCoupons([]);
            setModalVisible(false);
            setSelectedCoupon(null);
            return;
        }

        fetchWallet(currentUserId);

        const channel = supabase.channel(`user-wallet-changes-${currentUserId}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'user_coupons',
                    filter: `id_usuario=eq.${currentUserId}`,
                },
                (payload: any) => {
                    fetchWallet(currentUserId);
                    if (payload.new && payload.new.status !== 'disponivel') {
                        setModalVisible(false);
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [currentUserId]);

    const filtered = walletCoupons.filter(c => c.status === activeTab);

    return (
        <AnimatedHeaderLayout title="Meus Cupons">
            <View style={s.tabSwitcher}>
                <TouchableOpacity
                    style={[s.tabBtn, activeTab === 'disponivel' && s.tabBtnActive]}
                    onPress={() => setActiveTab('disponivel')}
                    activeOpacity={0.8}
                >
                    <FontAwesome
                        name="ticket"
                        size={14}
                        color={activeTab === 'disponivel' ? '#0f766e' : '#94a3b8'}
                        style={{ marginRight: 6 }}
                    />
                    <Text style={[s.tabLabel, activeTab === 'disponivel' && s.tabLabelActive]}>Disponíveis</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[s.tabBtn, activeTab === 'resgatado' && s.tabBtnActive]}
                    onPress={() => setActiveTab('resgatado')}
                    activeOpacity={0.8}
                >
                    <FontAwesome
                        name="check-circle"
                        size={14}
                        color={activeTab === 'resgatado' ? '#0f766e' : '#94a3b8'}
                        style={{ marginRight: 6 }}
                    />
                    <Text style={[s.tabLabel, activeTab === 'resgatado' && s.tabLabelActive]}>Resgatados</Text>
                </TouchableOpacity>
            </View>
            {loading ? (
                <ActivityIndicator size="large" color="#14b8a6" style={{ marginTop: 40 }} />
            ) : errorMsg ? (
                <View style={s.errorBox}>
                    <Text style={s.errorText}>{errorMsg}</Text>
                    <TouchableOpacity onPress={() => currentUserId && fetchWallet(currentUserId)} style={s.retryBtn}>
                        <Text style={s.retryText}>Tentar Novamente</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <View style={{ paddingHorizontal: 20, marginTop: 16 }}>
                    {filtered.map(item => {
                        const logoUrl = resolveStorageUrl(item.coupons?.stores?.logo_url);
                        const isRedeemed = activeTab === 'resgatado';
                        const discount = item.coupons?.desconto_percentual;
                        const stubCode = item.id.slice(-3).toUpperCase();

                        return (
                            <View key={item.id} style={s.couponCard}>
                                <View style={s.couponInner}>
                                    <View style={s.couponLeft}>
                                        <View style={s.couponHeader}>
                                            <View style={s.couponLogoWrap}>
                                                {logoUrl ? (
                                                    <Image source={{ uri: logoUrl }} style={s.couponLogo} resizeMode="cover" />
                                                ) : (
                                                    <Text style={s.couponLogoInitial}>
                                                        {item.coupons?.stores?.nome?.charAt(0)?.toUpperCase() || '?'}
                                                    </Text>
                                                )}
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <Text style={s.couponStoreNew} numberOfLines={1}>
                                                    {item.coupons?.stores?.nome}{discount ? ':' : ''}
                                                </Text>
                                                {discount ? (
                                                    <>
                                                        <Text style={s.couponDiscount}>{discount}% OFF</Text>
                                                        <Text style={s.couponSubtitle} numberOfLines={1}>
                                                            {item.coupons?.titulo}
                                                        </Text>
                                                    </>
                                                ) : (
                                                    <Text style={s.couponTitleNew} numberOfLines={2}>
                                                        {item.coupons?.titulo}
                                                    </Text>
                                                )}
                                            </View>
                                        </View>

                                        {isRedeemed ? (
                                            <View style={s.redeemedBadge}>
                                                <FontAwesome name="check-circle" size={16} color="#0d9488" style={{ marginRight: 8 }} />
                                                <Text style={s.redeemedBadgeText}>
                                                    {item.data_resgate
                                                        ? `Resgatado em ${new Date(item.data_resgate).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}`
                                                        : 'Resgatado'}
                                                </Text>
                                            </View>
                                        ) : (
                                            <TouchableOpacity
                                                style={s.viewCodeBtn}
                                                activeOpacity={0.85}
                                                onPress={() => { setSelectedCoupon(item); setModalVisible(true); }}
                                            >
                                                <FontAwesome name="qrcode" size={18} color="#ffffff" style={{ marginRight: 8 }} />
                                                <Text style={s.viewCodeText}>VER CÓDIGO</Text>
                                            </TouchableOpacity>
                                        )}
                                    </View>

                                    <View style={s.couponStub}>
                                        <Text style={s.couponStubText} numberOfLines={1}>
                                            TICKET {stubCode}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        );
                    })}
                    {filtered.length === 0 && (
                        <View style={s.emptyState}>
                            <FontAwesome name="ticket" size={48} color="#d1d5db" />
                            <Text style={s.emptyText}>Nenhum cupom encontrado.</Text>
                        </View>
                    )}
                </View>
            )}

            <Modal visible={modalVisible} animationType="fade" transparent={true}>
                <View style={s.modalOverlay}>
                    <View style={s.modalCard}>
                        <View style={s.modalHeader}>
                            <FontAwesome name="shopping-bag" size={20} color="#0d9488" />
                            <Text style={s.modalTitle}>Apresente no Caixa</Text>
                        </View>
                        <View style={s.qrWrap}>
                            <QRCode value={selectedCoupon?.codigo_qr || 'dummy'} size={200} />
                        </View>
                        <CouponTimer expireDate={selectedCoupon?.coupons?.data_validade} />
                        <TouchableOpacity
                            style={s.closeBtn}
                            onPress={() => setModalVisible(false)}
                            activeOpacity={0.85}
                        >
                            <Text style={s.closeBtnText}>FECHAR</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </AnimatedHeaderLayout>
    );
}

const s = StyleSheet.create({
    // Tab switcher
    tabSwitcher: {
        flexDirection: 'row',
        backgroundColor: '#f1f5f9',
        borderRadius: 16,
        padding: 4,
        marginHorizontal: 20,
        marginTop: 20,
    },
    tabBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'center',
    },
    tabBtnActive: {
        backgroundColor: '#ffffff',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
        elevation: 4,
    },
    tabLabel: {
        fontWeight: '700',
        fontSize: 14,
        color: '#94a3b8',
    },
    tabLabelActive: {
        color: '#0f766e',
    },

    // Error
    errorBox: {
        padding: 20,
        margin: 20,
        alignItems: 'center',
    },
    errorText: {
        color: '#ef4444',
        fontWeight: '700',
        marginBottom: 12,
        textAlign: 'center',
    },
    retryBtn: {
        backgroundColor: '#fef2f2',
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#fecaca',
    },
    retryText: {
        color: '#dc2626',
        fontWeight: '600',
    },

    // Coupon cards
    couponCard: {
        marginBottom: 16,
        borderRadius: 20,
        shadowColor: '#0d9488',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 14,
        elevation: 5,
        position: 'relative',
    },
    couponInner: {
        flexDirection: 'row',
        borderRadius: 20,
        overflow: 'hidden',
        backgroundColor: '#ffffff',
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    couponLeft: {
        flex: 1,
        padding: 16,
    },
    couponStub: {
        width: 42,
        backgroundColor: '#f1f5f9',
        justifyContent: 'center',
        alignItems: 'center',
        borderLeftWidth: 1,
        borderLeftColor: '#e2e8f0',
        borderStyle: 'dashed',
    },
    couponStubText: {
        color: '#64748b',
        fontWeight: '900',
        fontSize: 10,
        letterSpacing: 2,
        transform: [{ rotate: '-90deg' }],
        width: 120,
        textAlign: 'center',
    },
    couponHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        marginBottom: 14,
    },
    couponLogoWrap: {
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: '#ffffff',
        borderWidth: 2,
        borderColor: '#0d9488',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
    couponLogo: {
        width: '100%',
        height: '100%',
    },
    couponLogoInitial: {
        fontSize: 22,
        fontWeight: '900',
        color: '#0d9488',
    },
    couponStoreNew: {
        color: '#64748b',
        fontWeight: '700',
        fontSize: 12,
        marginBottom: 2,
    },
    couponDiscount: {
        color: '#0f766e',
        fontWeight: '900',
        fontSize: 20,
        letterSpacing: -0.3,
        lineHeight: 24,
    },
    couponSubtitle: {
        color: '#475569',
        fontWeight: '600',
        fontSize: 13,
        marginTop: 1,
    },
    couponTitleNew: {
        color: '#0f766e',
        fontWeight: '900',
        fontSize: 18,
        lineHeight: 22,
        letterSpacing: -0.3,
    },
    viewCodeBtn: {
        backgroundColor: '#0d9488',
        paddingVertical: 16,
        borderRadius: 16,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#0d9488',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    viewCodeText: {
        color: '#ffffff',
        fontWeight: '800',
        fontSize: 15,
        letterSpacing: 1,
    },
    // Redeemed state (mesmo ticket, troca só o bloco de ação)
    redeemedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f0fdfa',
        borderWidth: 1,
        borderColor: '#ccfbf1',
        paddingVertical: 16,
        borderRadius: 16,
    },
    redeemedBadgeText: {
        color: '#0f766e',
        fontWeight: '800',
        fontSize: 13,
        letterSpacing: 0.3,
    },

    // Empty
    emptyState: {
        alignItems: 'center',
        marginTop: 60,
        gap: 12,
    },
    emptyText: {
        color: '#9ca3af',
        fontSize: 16,
        fontWeight: '500',
    },

    // Modal
    modalOverlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
        backgroundColor: 'rgba(0,0,0,0.6)',
    },
    modalCard: {
        backgroundColor: '#ffffff',
        borderRadius: 32,
        padding: 32,
        width: '100%',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 16 },
        shadowOpacity: 0.2,
        shadowRadius: 24,
        elevation: 20,
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 24,
    },
    modalTitle: {
        color: '#1f2937',
        fontWeight: '800',
        fontSize: 22,
    },
    qrWrap: {
        padding: 16,
        backgroundColor: '#ffffff',
        borderRadius: 24,
        borderWidth: 1,
        borderColor: '#f1f5f9',
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 12,
        elevation: 3,
    },
    modalTimer: {
        color: '#6b7280',
        marginBottom: 24,
        fontSize: 15,
        fontWeight: '500',
    },
    closeBtn: {
        backgroundColor: '#ef4444',
        paddingVertical: 16,
        paddingHorizontal: 40,
        borderRadius: 20,
        width: '100%',
        alignItems: 'center',
        shadowColor: '#ef4444',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    closeBtnText: {
        color: '#ffffff',
        fontWeight: '800',
        fontSize: 16,
        letterSpacing: 1,
    },
});
