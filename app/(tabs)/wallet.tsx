import React, { useState, useEffect, useCallback } from 'react';
import {
    ActivityIndicator, Modal, Pressable, ScrollView, Text, View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { supabase } from '@/lib/supabase';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { CouponTicket, Ic } from '@/components/design';

interface Store { nome: string; logo_url: string | null; }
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

function CouponTimer({ expireDate, color }: { expireDate?: string; color: string }) {
    const [timeLeft, setTimeLeft] = useState('');
    useEffect(() => {
        if (!expireDate) return;
        const tick = () => {
            const diff = new Date(expireDate).getTime() - Date.now();
            if (diff <= 0) { setTimeLeft('Expirado'); return; }
            const days = Math.floor(diff / 86400000);
            const hours = Math.floor((diff % 86400000) / 3600000);
            const minutes = Math.floor((diff % 3600000) / 60000);
            const seconds = Math.floor((diff % 60000) / 1000);
            const dPart = days > 0 ? `${days}d ` : '';
            setTimeLeft(`Válido por ${dPart}${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`);
        };
        tick();
        const i = setInterval(tick, 1000);
        return () => clearInterval(i);
    }, [expireDate]);
    if (!expireDate) return null;
    return <Text style={{ color, fontSize: 13, marginBottom: 24 }}>{timeLeft || 'Calculando...'}</Text>;
}

export default function WalletScreen() {
    const insets = useSafeAreaInsets();
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    const params = useLocalSearchParams<{ tab?: string }>();
    const [activeTab, setActiveTab] = useState<'disponivel' | 'resgatado'>(
        params.tab === 'resgatado' ? 'resgatado' : 'disponivel'
    );

    useEffect(() => {
        if (params.tab === 'resgatado' || params.tab === 'disponivel') setActiveTab(params.tab);
    }, [params.tab]);

    const [modalVisible, setModalVisible] = useState(false);
    const [selectedCoupon, setSelectedCoupon] = useState<UserCoupon | null>(null);
    const [walletCoupons, setWalletCoupons] = useState<UserCoupon[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);

    const fetchWallet = useCallback(async (userId: string) => {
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
    }, []);

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            setCurrentUserId(session?.user?.id ?? null);
        });
        const { data: sub } = supabase.auth.onAuthStateChange((_evt, session) => {
            setCurrentUserId(session?.user?.id ?? null);
        });
        return () => sub.subscription.unsubscribe();
    }, []);

    useFocusEffect(useCallback(() => {
        if (currentUserId) fetchWallet(currentUserId);
        else { setWalletCoupons([]); setLoading(false); }
    }, [currentUserId, fetchWallet]));

    useEffect(() => {
        if (!currentUserId) return;
        fetchWallet(currentUserId);
        const channel = supabase.channel(`wallet-${currentUserId}`)
            .on('postgres_changes',
                { event: '*', schema: 'public', table: 'user_coupons', filter: `id_usuario=eq.${currentUserId}` },
                (payload: any) => {
                    fetchWallet(currentUserId);
                    if (payload.new && payload.new.status !== 'disponivel') setModalVisible(false);
                })
            .subscribe();
        return () => { supabase.removeChannel(channel); };
    }, [currentUserId, fetchWallet]);

    const filtered = walletCoupons.filter(c => c.status === activeTab);
    const availableCount = walletCoupons.filter(c => c.status === 'disponivel').length;
    const usedCount = walletCoupons.filter(c => c.status === 'resgatado').length;
    const savings = 58.0; // placeholder

    return (
        <View style={{ flex: 1, backgroundColor: palette.bg }}>
            {/* Sticky header */}
            <View style={{
                paddingTop: insets.top, backgroundColor: palette.bg,
                borderBottomWidth: 1, borderBottomColor: palette.line + '33',
            }}>
                <View style={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: 8 }}>
                    <Text style={{ fontFamily: fonts.display, fontSize: 28, color: palette.ink, letterSpacing: -0.6, lineHeight: 30 }}>
                        Meus cupons
                    </Text>
                    <Text style={{ fontFamily: fonts.ui, fontSize: 13, color: palette.inkMuted, marginTop: 4 }}>
                        {availableCount} ativos · {usedCount} usados · R$ {savings.toFixed(2).replace('.', ',')} economizados
                    </Text>
                </View>
                <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 14 }}>
                    <View style={{
                        flexDirection: 'row', gap: 4, padding: 4, borderRadius: 14,
                        backgroundColor: dark ? tokens.darkCard : tokens.creamDeep,
                    }}>
                        {[
                            { id: 'disponivel' as const, label: 'Disponíveis', count: availableCount },
                            { id: 'resgatado' as const, label: 'Resgatados', count: usedCount },
                        ].map(t => {
                            const isActive = activeTab === t.id;
                            return (
                                <Pressable
                                    key={t.id} onPress={() => setActiveTab(t.id)}
                                    style={{
                                        flex: 1, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10,
                                        backgroundColor: isActive ? (dark ? tokens.darkBg : '#fff') : 'transparent',
                                        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
                                        ...(isActive ? {
                                            shadowColor: '#000', shadowOpacity: 0.06,
                                            shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2,
                                        } : {}),
                                    }}
                                >
                                    <Text style={{
                                        fontSize: 13, fontFamily: fonts.uiSemiBold,
                                        color: isActive ? palette.ink : palette.inkMuted,
                                    }}>{t.label}</Text>
                                    <View style={{
                                        paddingHorizontal: 7, paddingVertical: 1, borderRadius: 999,
                                        backgroundColor: isActive ? accent : (dark ? tokens.darkLine : tokens.line),
                                    }}>
                                        <Text style={{
                                            fontSize: 11, fontFamily: fonts.uiBold,
                                            color: isActive ? '#fff' : palette.inkMuted,
                                        }}>{t.count}</Text>
                                    </View>
                                </Pressable>
                            );
                        })}
                    </View>
                </View>
            </View>

            {loading ? (
                <ActivityIndicator size="large" color={accent} style={{ marginTop: 60 }} />
            ) : errorMsg ? (
                <View style={{ padding: 24, alignItems: 'center' }}>
                    <Text style={{ color: tokens.rose, fontFamily: fonts.uiBold, marginBottom: 16, textAlign: 'center' }}>{errorMsg}</Text>
                    <Pressable
                        onPress={() => currentUserId && fetchWallet(currentUserId)}
                        style={({ pressed }) => ({
                            paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12,
                            backgroundColor: tokens.rose + '15', borderWidth: 1, borderColor: tokens.rose + '44',
                            opacity: pressed ? 0.85 : 1,
                        })}
                    >
                        <Text style={{ color: tokens.rose, fontFamily: fonts.uiBold }}>Tentar novamente</Text>
                    </Pressable>
                </View>
            ) : (
                <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120, gap: 12 }} showsVerticalScrollIndicator={false}>
                    {filtered.length === 0 ? (
                        <View style={{ alignItems: 'center', marginTop: 40 }}>
                            <Ic.Ticket size={48} color={palette.inkMuted} />
                            <Text style={{ marginTop: 16, color: palette.inkMuted, fontSize: 15, fontFamily: fonts.uiMedium }}>
                                Nenhum cupom encontrado.
                            </Text>
                        </View>
                    ) : (
                        filtered.map(uc => {
                            const c = uc.coupons;
                            const discount = c?.desconto_percentual;
                            const isRedeemed = activeTab === 'resgatado';
                            return (
                                <CouponTicket
                                    key={uc.id}
                                    coupon={{
                                        id: uc.id,
                                        title: c?.titulo ?? 'Cupom',
                                        desc: c?.stores?.nome ?? undefined,
                                        off: discount ? `${discount}% OFF` : 'OFERTA',
                                        code: uc.codigo_qr.slice(0, 10).toUpperCase(),
                                        until: c?.data_validade
                                            ? new Date(c.data_validade).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
                                            : undefined,
                                        when: uc.data_resgate
                                            ? new Date(uc.data_resgate).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
                                            : undefined,
                                        ticket: uc.id.slice(-4).toUpperCase(),
                                    }}
                                    redeemed={isRedeemed}
                                    onPress={isRedeemed ? undefined : () => { setSelectedCoupon(uc); setModalVisible(true); }}
                                />
                            );
                        })
                    )}
                </ScrollView>
            )}

            <Modal visible={modalVisible} animationType="fade" transparent>
                <View style={{
                    flex: 1, justifyContent: 'center', alignItems: 'center',
                    paddingHorizontal: 24, backgroundColor: 'rgba(0,0,0,0.6)',
                }}>
                    <View style={{
                        width: '100%', borderRadius: 28, padding: 28, alignItems: 'center',
                        backgroundColor: palette.card, borderWidth: 2, borderColor: accent,
                        shadowColor: accent, shadowOpacity: 0.3, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 12,
                    }}>
                        <Text style={{
                            fontSize: 12, fontFamily: fonts.uiBold, color: accent,
                            letterSpacing: 1.4, textTransform: 'uppercase', marginBottom: 4,
                        }}>Mostre este código</Text>
                        <Text style={{
                            fontFamily: fonts.display, fontSize: 22, color: palette.ink,
                            letterSpacing: -0.4, marginBottom: 20, textAlign: 'center',
                        }}>
                            {selectedCoupon?.coupons?.titulo}
                        </Text>
                        <View style={{
                            padding: 16, borderRadius: 16, backgroundColor: '#fff',
                            borderWidth: 1, borderColor: tokens.line, marginBottom: 16,
                        }}>
                            <QRCode value={selectedCoupon?.codigo_qr || 'dummy'} size={200} />
                        </View>
                        <View style={{
                            paddingTop: 12, marginBottom: 12,
                            borderTopWidth: 1, borderColor: palette.line, borderStyle: 'dashed',
                            alignItems: 'center', alignSelf: 'stretch',
                        }}>
                            <Text style={{ fontSize: 11, color: palette.inkMuted, letterSpacing: 0.6, textTransform: 'uppercase' }}>
                                Código do cupom
                            </Text>
                            <Text style={{ fontFamily: fonts.mono, fontSize: 16, color: palette.ink, letterSpacing: 3, marginTop: 4 }}>
                                {selectedCoupon?.codigo_qr.slice(0, 12).toUpperCase()}
                            </Text>
                        </View>
                        <CouponTimer expireDate={selectedCoupon?.coupons?.data_validade} color={palette.inkMuted} />
                        <Pressable
                            onPress={() => setModalVisible(false)}
                            style={({ pressed }) => ({
                                width: '100%', paddingVertical: 14, borderRadius: 14,
                                backgroundColor: tokens.ink, alignItems: 'center',
                                opacity: pressed ? 0.85 : 1,
                            })}
                        >
                            <Text style={{ color: tokens.cream, fontFamily: fonts.uiBold, fontSize: 14, letterSpacing: 0.5 }}>FECHAR</Text>
                        </Pressable>
                    </View>
                </View>
            </Modal>
        </View>
    );
}
