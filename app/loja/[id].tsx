import { supabase } from '@/lib/supabase';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface StoreDetails {
    id: string;
    nome: string;
    categoria: string;
    logo_url: string | null;
    endereco: string | null;
}

interface CouponOffer {
    id: string;
    titulo: string;
    descricao_regras: string;
    data_validade: string;
    desconto_percentual: number;
    quantidade_disponivel: number;
}

const { width } = Dimensions.get('window');

export default function LojaScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const insets = useSafeAreaInsets();

    const [store, setStore] = useState<StoreDetails | null>(null);
    const [coupons, setCoupons] = useState<CouponOffer[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [isFavorite, setIsFavorite] = useState(false);
    const [togglingFav, setTogglingFav] = useState(false);

    useEffect(() => {
        async function fetchStoreDetails() {
            setLoading(true);
            try {
                // Fetch Store
                const { data: storeData, error: storeError } = await supabase
                    .from('stores')
                    .select('*')
                    .eq('id', id)
                    .single();

                if (storeError) throw storeError;
                setStore(storeData);

                // Fetch Coupons for this store
                const { data: couponsData, error: couponsError } = await supabase
                    .from('coupons')
                    .select('*')
                    .eq('id_loja', id)
                    .gt('quantidade_disponivel', 0)
                    .order('data_validade', { ascending: true });

                if (couponsError) throw couponsError;
                setCoupons(couponsData || []);

                // Verify if favorite
                const { data: { session } } = await supabase.auth.getSession();
                if (session && session.user) {
                    const { data: favData } = await supabase
                        .from('store_favorites')
                        .select('*')
                        .eq('id_usuario', session.user.id)
                        .eq('id_loja', id)
                        .single();
                    if (favData) setIsFavorite(true);
                }
            } catch (err: any) {
                setErrorMsg('Não foi possível carregar os detalhes desta loja.');
            } finally {
                setLoading(false);
            }
        }
        if (id) fetchStoreDetails();
    }, [id]);

    const handleRedeemCoupon = async (couponId: string) => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                Alert.alert('Acesso Restrito', 'Faça login para resgatar.', [
                    { text: 'Cancelar', style: 'cancel' },
                    { text: 'Fazer Login', onPress: () => router.push('/login' as any) }
                ]);
                return;
            }

            const clientId = session.user.id;

            // Check if user already has this coupon
            const { data: existing } = await supabase
                .from('user_coupons')
                .select('id')
                .eq('id_usuario', clientId)
                .eq('id_cupom', couponId)
                .limit(1);
                
            if (existing && existing.length > 0) {
                Alert.alert('Aviso', 'Você já possui este cupom! Acesse sua carteira para utilizá-lo.');
                return;
            }

            const randomCode = Math.random().toString(36).substring(2, 8).toUpperCase() + '-QR';

            const { error } = await supabase.from('user_coupons').insert([{
                id_usuario: clientId,
                id_cupom: couponId,
                codigo_qr: randomCode,
                status: 'disponivel'
            }]);

            if (error) {
                if (error.message.includes('disponibilidade')) {
                    Alert.alert('Esgotado', 'Este cupom não está mais disponível.');
                } else {
                    throw error;
                }
                return;
            }

            // Decrement locally for visual feedback
            setCoupons(prev => prev.map(c => c.id === couponId ? { ...c, quantidade_disponivel: c.quantidade_disponivel - 1 } : c));
            Alert.alert('Cupom Resgatado! 🎉', 'Verifique sua Carteira (Meus Cupons).', [{ text: 'OK' }]);
        } catch (err: any) {
            Alert.alert('Aviso', 'Não foi possível resgatar (Pode já estar na carteira).');
        }
    };

    const handleToggleFavorite = async () => {
        if (togglingFav) return;
        setTogglingFav(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                Alert.alert('Faça Login', 'Você precisa estar logado para favoritar.');
                setTogglingFav(false);
                return;
            }

            const userId = session.user.id;
            if (isFavorite) {
                await supabase.from('store_favorites').delete().eq('id_usuario', userId).eq('id_loja', id);
                setIsFavorite(false);
            } else {
                await supabase.from('store_favorites').insert([{ id_usuario: userId, id_loja: id }]);
                setIsFavorite(true);
            }
        } catch (err) {
            console.error('Error toggling favorite', err);
        } finally {
            setTogglingFav(false);
        }
    };

    if (loading) {
        return (
            <View style={[s.centerBox, { paddingTop: insets.top }]}>
                <ActivityIndicator size="large" color="#0d9488" />
            </View>
        );
    }

    if (errorMsg || !store) {
        return (
            <View style={[s.centerBox, { paddingTop: insets.top }]}>
                <FontAwesome name="exclamation-circle" size={48} color="#f87171" style={{ marginBottom: 16 }} />
                <Text style={{ color: '#dc2626', fontWeight: '700' }}>{errorMsg || 'Loja não encontrada.'}</Text>
                <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 24, padding: 12, backgroundColor: '#f1f5f9', borderRadius: 12 }}>
                    <Text style={{ fontWeight: '700' }}>Voltar</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={s.container}>
            <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
                {/* Cabeçalho da Loja / Banner Estilizado */}
                <View style={s.bannerContainer}>
                    {/* Fundo do banner pode ser a própria imagem do logo borrada ou um gradiente base */}
                    {store.logo_url ? (
                        <Image source={{ uri: store.logo_url }} style={s.bannerBgImage} blurRadius={10} />
                    ) : (
                        <LinearGradient colors={['#0f766e', '#134e4a']} style={StyleSheet.absoluteFillObject} />
                    )}
                    <View style={s.bannerOverlay} />

                    <View style={[s.headerTopRow, { marginTop: insets.top + 10 }]}>
                        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
                            <FontAwesome name="angle-left" size={28} color="#ffffff" />
                        </TouchableOpacity>

                        <TouchableOpacity 
                            style={s.favBtn} 
                            onPress={handleToggleFavorite}
                            disabled={togglingFav}
                        >
                            <FontAwesome 
                                name={isFavorite ? "heart" : "heart-o"} 
                                size={24} 
                                color={isFavorite ? "#ef4444" : "#ffffff"} 
                            />
                        </TouchableOpacity>
                    </View>

                    <View style={s.storeIdentityBox}>
                        <View style={s.avatarWrap}>
                            {store.logo_url ? (
                                <Image source={{ uri: store.logo_url }} style={s.avatarImage} />
                            ) : (
                                <Text style={s.avatarLetter}>{store.nome.charAt(0)}</Text>
                            )}
                        </View>
                        <Text style={s.storeTitle}>{store.nome}</Text>
                        <Text style={s.storeCategory}>{store.categoria || 'Parceiro Local'}</Text>

                        {store.endereco && (
                            <View style={s.locationRow}>
                                <FontAwesome name="map-marker" size={14} color="#5eead4" />
                                <Text style={s.locationText}>{store.endereco}</Text>
                            </View>
                        )}
                    </View>
                </View>

                {/* Área de Ofertas */}
                <View style={s.offersSection}>
                    <Text style={s.sectionTitle}>
                        <FontAwesome name="ticket" size={20} color="#0d9488" /> Cupons Ativos
                    </Text>

                    {coupons.length === 0 ? (
                        <View style={s.emptyBox}>
                            <FontAwesome name="battery-empty" size={32} color="#cbd5e1" />
                            <Text style={s.emptyText}>Esta loja não possui cupons ativos no momento.</Text>
                        </View>
                    ) : (
                        coupons.map(coupon => (
                            <View key={coupon.id} style={s.couponCard}>
                                <View style={s.couponHeader}>
                                    <View style={s.discountBadge}>
                                        <Text style={s.discountText}>{coupon.desconto_percentual}% OFF</Text>
                                    </View>
                                    <View style={s.availabilityBadge}>
                                        <Text style={s.availabilityText}>Restam {coupon.quantidade_disponivel}</Text>
                                    </View>
                                </View>
                                <Text style={s.couponTitle}>{coupon.titulo}</Text>
                                {coupon.descricao_regras && (
                                    <Text style={s.couponRules}>{coupon.descricao_regras}</Text>
                                )}
                                <TouchableOpacity
                                    style={s.redeemBtn}
                                    activeOpacity={0.8}
                                    onPress={() => handleRedeemCoupon(coupon.id)}
                                >
                                    <LinearGradient colors={['#0d9488', '#0f766e']} style={s.redeemGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
                                        <Text style={s.redeemBtnText}>Resgatar Cupom</Text>
                                        <FontAwesome name="check-circle" size={18} color="#fff" />
                                    </LinearGradient>
                                </TouchableOpacity>
                            </View>
                        ))
                    )}
                </View>
            </ScrollView>
        </View>
    );
}

const s = StyleSheet.create({
    centerBox: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#f8fafc',
    },
    container: {
        flex: 1,
        backgroundColor: '#f8fafc',
    },
    bannerContainer: {
        width: '100%',
        height: 380,
        position: 'relative',
        alignItems: 'center',
    },
    bannerBgImage: {
        ...StyleSheet.absoluteFillObject,
        opacity: 0.9,
    },
    bannerOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(15, 23, 42, 0.75)', // dark overlay
    },
    headerTopRow: {
        width: '100%',
        paddingHorizontal: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'absolute',
        top: 0,
        zIndex: 10,
    },
    backBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    favBtn: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(0,0,0,0.3)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    storeIdentityBox: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
        width: '100%',
        marginTop: 40,
    },
    avatarWrap: {
        width: 110,
        height: 110,
        borderRadius: 55,
        backgroundColor: '#ffffff',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        borderWidth: 4,
        borderColor: '#5eead4',
        overflow: 'hidden',
    },
    avatarImage: {
        width: '100%',
        height: '100%',
    },
    avatarLetter: {
        fontSize: 48,
        fontWeight: '900',
        color: '#94a3b8',
    },
    storeTitle: {
        color: '#ffffff',
        fontSize: 32,
        fontWeight: '900',
        textAlign: 'center',
        letterSpacing: -0.5,
    },
    storeCategory: {
        color: '#99f6e4',
        fontSize: 16,
        fontWeight: '700',
        marginTop: 6,
        textTransform: 'uppercase',
        letterSpacing: 1,
    },
    locationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 12,
        backgroundColor: 'rgba(255,255,255,0.15)',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
    },
    locationText: {
        color: '#f8fafc',
        marginLeft: 8,
        fontWeight: '600',
        fontSize: 14,
    },
    offersSection: {
        flex: 1,
        backgroundColor: '#f8fafc',
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        marginTop: -30,
        paddingHorizontal: 20,
        paddingTop: 32,
        paddingBottom: 60,
    },
    sectionTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: '#1e293b',
        marginBottom: 20,
    },
    emptyBox: {
        alignItems: 'center',
        padding: 40,
        backgroundColor: '#ffffff',
        borderRadius: 24,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: '#cbd5e1',
    },
    emptyText: {
        marginTop: 12,
        color: '#94a3b8',
        textAlign: 'center',
        fontWeight: '600',
        fontSize: 15,
    },
    couponCard: {
        backgroundColor: '#ffffff',
        borderRadius: 24,
        padding: 24,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.06,
        shadowRadius: 16,
        elevation: 6,
        borderWidth: 1,
        borderColor: '#f1f5f9',
    },
    couponHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    discountBadge: {
        backgroundColor: '#fef2f2',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    discountText: {
        color: '#ef4444',
        fontWeight: '900',
        fontSize: 15,
    },
    availabilityBadge: {
        backgroundColor: '#f0fdfa',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    availabilityText: {
        color: '#0d9488',
        fontWeight: '700',
        fontSize: 13,
    },
    couponTitle: {
        fontSize: 20,
        fontWeight: '800',
        color: '#1e293b',
        marginBottom: 8,
    },
    couponRules: {
        fontSize: 14,
        color: '#64748b',
        lineHeight: 20,
        marginBottom: 20,
    },
    redeemBtn: {
        borderRadius: 16,
        overflow: 'hidden',
    },
    redeemGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
    },
    redeemBtnText: {
        color: '#ffffff',
        fontWeight: '800',
        fontSize: 16,
        marginRight: 10,
    },
});
