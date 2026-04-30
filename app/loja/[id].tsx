import { supabase, resolveStorageUrl } from '@/lib/supabase';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import Svg, { Defs, Pattern, Path as SvgPath, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { Card, StoreLogo, CouponTicket, Ic, Chevron, useDialog } from '@/components/design';

interface StoreDetails {
    id: string;
    nome: string;
    categoria: string;
    logo_url: string | null;
    banner_url: string | null;
    endereco: string | null;
}

interface CouponOffer {
    id: string;
    titulo: string;
    descricao_regras: string;
    data_validade: string;
    desconto_percentual: number;
}

function initialsOf(name: string | null | undefined): string {
    if (!name) return 'JC';
    const w = name.trim().split(/\s+/);
    return (w.length >= 2 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toUpperCase();
}

function colorForId(id: string): string {
    const palette = ['#6B4C93', '#1F9D6B', '#F5B324', '#E85A7A', '#3B6DE0', '#4E3470'];
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    return palette[h % palette.length];
}

export default function LojaScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    const dialog = useDialog();

    const [store, setStore] = useState<StoreDetails | null>(null);
    const [coupons, setCoupons] = useState<CouponOffer[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [isFavorite, setIsFavorite] = useState(false);
    const [togglingFav, setTogglingFav] = useState(false);

    useEffect(() => {
        (async () => {
            setLoading(true);
            try {
                const { data: storeData, error: storeError } = await supabase
                    .from('stores').select('*').eq('id', id).single();
                if (storeError) throw storeError;
                setStore(storeData);

                const { data: couponsData, error: couponsError } = await supabase
                    .from('coupons').select('*').eq('id_loja', id)
                    .gt('data_validade', new Date().toISOString())
                    .order('data_validade', { ascending: true });
                if (couponsError) throw couponsError;
                setCoupons(couponsData || []);

                const { data: { session } } = await supabase.auth.getSession();
                if (session?.user) {
                    const { data: favData } = await supabase
                        .from('store_favorites').select('*')
                        .eq('id_usuario', session.user.id).eq('id_loja', id).single();
                    if (favData) setIsFavorite(true);
                }
            } catch (err: any) {
                setErrorMsg('Não foi possível carregar os detalhes desta loja.');
            } finally { setLoading(false); }
        })();
    }, [id]);

    const handleRedeem = (couponId: string) =>
        router.push(('/resgate/' + couponId) as any);

    const handleToggleFavorite = async () => {
        if (togglingFav) return;
        setTogglingFav(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                dialog.show('Faça Login', 'Você precisa estar logado para favoritar.');
                return;
            }
            if (isFavorite) {
                await supabase.from('store_favorites').delete()
                    .eq('id_usuario', session.user.id).eq('id_loja', id);
                setIsFavorite(false);
            } else {
                await supabase.from('store_favorites')
                    .insert([{ id_usuario: session.user.id, id_loja: id }]);
                setIsFavorite(true);
            }
        } catch (err) { /* swallow */ } finally { setTogglingFav(false); }
    };

    if (loading) {
        return (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.bg }}>
                <ActivityIndicator size="large" color={accent} />
            </View>
        );
    }

    if (errorMsg || !store) {
        return (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: palette.bg }}>
                <Text style={{ color: tokens.rose, fontFamily: fonts.uiBold, fontSize: 15, textAlign: 'center', marginBottom: 16 }}>
                    {errorMsg || 'Loja não encontrada.'}
                </Text>
                <Pressable
                    onPress={() => router.back()}
                    style={({ pressed }) => ({
                        paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12,
                        backgroundColor: palette.card, borderWidth: 1, borderColor: palette.line,
                        opacity: pressed ? 0.85 : 1,
                    })}
                >
                    <Text style={{ fontFamily: fonts.uiBold, color: palette.ink }}>Voltar</Text>
                </Pressable>
            </View>
        );
    }

    const bannerColor = colorForId(store.id);
    const distance = '1.2 km'; // placeholder — sem geo no schema atual
    const rating = 4.7;

    return (
        <View style={{ flex: 1, backgroundColor: palette.bg }}>
            <ScrollView showsVerticalScrollIndicator={false} bounces={false} contentContainerStyle={{ paddingBottom: 40 }}>
                {/* Banner colorido com pattern (ou banner_url se configurado) */}
                <View style={{ backgroundColor: bannerColor, paddingBottom: 60, position: 'relative', overflow: 'hidden' }}>
                    {store.banner_url ? (
                        <>
                            <Image
                                source={{ uri: resolveStorageUrl(store.banner_url) }}
                                style={StyleSheet.absoluteFillObject}
                                resizeMode="cover"
                            />
                            <View style={[StyleSheet.absoluteFillObject, { backgroundColor: bannerColor + 'b3' }]} />
                        </>
                    ) : null}
                    <Svg style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.12 }} width="100%" height="100%">
                        <Defs>
                            <Pattern id="cross" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
                                <SvgPath d="M12 6v12M6 12h12" stroke="#fff" strokeWidth={1.5} />
                            </Pattern>
                        </Defs>
                        <Rect width="100%" height="100%" fill="url(#cross)" />
                    </Svg>

                    <View style={{
                        flexDirection: 'row', justifyContent: 'space-between',
                        paddingHorizontal: 20, paddingTop: insets.top + 12,
                    }}>
                        <Pressable
                            onPress={() => router.back()}
                            style={{
                                width: 40, height: 40, borderRadius: 12,
                                backgroundColor: 'rgba(255,255,255,0.2)',
                                borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)',
                                alignItems: 'center', justifyContent: 'center',
                            }}
                        >
                            <Chevron size={18} color="#fff" dir="left" />
                        </Pressable>
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                            <Pressable style={{
                                width: 40, height: 40, borderRadius: 12,
                                backgroundColor: 'rgba(255,255,255,0.2)',
                                borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)',
                                alignItems: 'center', justifyContent: 'center',
                            }}>
                                <Ic.Share size={18} color="#fff" />
                            </Pressable>
                            <Pressable
                                onPress={handleToggleFavorite}
                                disabled={togglingFav}
                                style={{
                                    width: 40, height: 40, borderRadius: 12,
                                    backgroundColor: 'rgba(255,255,255,0.2)',
                                    borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)',
                                    alignItems: 'center', justifyContent: 'center',
                                }}
                            >
                                <Ic.Heart size={18} color="#fff" filled={isFavorite} />
                            </Pressable>
                        </View>
                    </View>

                    <View style={{ alignItems: 'center', paddingTop: 20, paddingHorizontal: 20 }}>
                        {store.logo_url ? (
                            <Image
                                source={{ uri: resolveStorageUrl(store.logo_url) }}
                                style={{
                                    width: 80, height: 80, borderRadius: 22,
                                    backgroundColor: '#fff', marginBottom: 16,
                                }}
                                resizeMode="contain"
                            />
                        ) : (
                            <View style={{ marginBottom: 16 }}>
                                <StoreLogo initials={initialsOf(store.nome)} color={bannerColor} size={80} radius={22} />
                            </View>
                        )}
                        <View style={{
                            paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999,
                            backgroundColor: 'rgba(255,255,255,0.2)', marginBottom: 8,
                        }}>
                            <Text style={{
                                color: '#fff', fontSize: 11, fontFamily: fonts.uiBold,
                                letterSpacing: 0.4, textTransform: 'uppercase',
                            }}>{store.categoria || 'Parceiro Local'}</Text>
                        </View>
                        <Text style={{
                            color: '#fff', fontFamily: fonts.display, fontSize: 30,
                            letterSpacing: -0.6, lineHeight: 32, textAlign: 'center',
                        }}>{store.nome}</Text>
                        <View style={{ flexDirection: 'row', gap: 16, marginTop: 14, alignItems: 'center' }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                <Ic.Star size={14} color={tokens.amber} filled />
                                <Text style={{ color: '#fff', fontSize: 12, fontFamily: fonts.uiSemiBold }}>{rating.toFixed(1)}</Text>
                            </View>
                            <Text style={{ color: 'rgba(255,255,255,0.5)' }}>·</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                <Ic.Pin size={14} color="#fff" />
                                <Text style={{ color: '#fff', fontSize: 12, fontFamily: fonts.uiSemiBold }}>{distance}</Text>
                            </View>
                            <Text style={{ color: 'rgba(255,255,255,0.5)' }}>·</Text>
                            <Text style={{ color: '#fff', fontSize: 12, fontFamily: fonts.uiSemiBold }}>
                                {coupons.length} cupons
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Conteúdo overlapping */}
                <View style={{
                    backgroundColor: palette.bg,
                    borderTopLeftRadius: 28, borderTopRightRadius: 28,
                    marginTop: -28, paddingTop: 20, paddingBottom: 20,
                }}>
                    {/* Endereço */}
                    {store.endereco ? (
                        <View style={{ paddingHorizontal: 20, paddingBottom: 16 }}>
                            <Card pad={14}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                                    <View style={{
                                        width: 36, height: 36, borderRadius: 10,
                                        backgroundColor: dark ? `${accent}26` : `${accent}15`,
                                        alignItems: 'center', justifyContent: 'center',
                                    }}>
                                        <Ic.Pin size={18} color={accent} />
                                    </View>
                                    <View style={{ flex: 1, minWidth: 0 }}>
                                        <Text style={{ fontSize: 12, color: palette.inkMuted, fontFamily: fonts.ui }}>Endereço</Text>
                                        <Text style={{ fontSize: 13, fontFamily: fonts.uiSemiBold, color: palette.ink }} numberOfLines={2}>
                                            {store.endereco}
                                        </Text>
                                    </View>
                                    <Pressable style={({ pressed }) => ({
                                        flexDirection: 'row', alignItems: 'center', gap: 4,
                                        paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999,
                                        backgroundColor: tokens.ink, opacity: pressed ? 0.85 : 1,
                                    })}>
                                        <Text style={{ color: tokens.cream, fontFamily: fonts.uiSemiBold, fontSize: 12 }}>Rota</Text>
                                        <Chevron size={12} color={tokens.cream} />
                                    </Pressable>
                                </View>
                            </Card>
                        </View>
                    ) : null}

                    {/* Cupons */}
                    <View style={{ paddingHorizontal: 20 }}>
                        <Text style={{
                            fontFamily: fonts.display, fontSize: 22,
                            color: palette.ink, letterSpacing: -0.5, marginBottom: 14,
                        }}>
                            Cupons ativos <Text style={{ color: palette.inkMuted, fontSize: 14 }}>({coupons.length})</Text>
                        </Text>
                        {coupons.length === 0 ? (
                            <View style={{
                                alignItems: 'center', padding: 40, borderRadius: 18,
                                borderWidth: 1, borderColor: palette.line,
                                backgroundColor: palette.card,
                            }}>
                                <Text style={{ color: palette.inkMuted, fontFamily: fonts.uiMedium, textAlign: 'center' }}>
                                    Esta loja não possui cupons ativos no momento.
                                </Text>
                            </View>
                        ) : (
                            <View style={{ gap: 12 }}>
                                {coupons.map(c => (
                                    <CouponTicket
                                        key={c.id}
                                        coupon={{
                                            id: c.id,
                                            title: c.titulo,
                                            desc: c.descricao_regras,
                                            off: `${c.desconto_percentual}% OFF`,
                                            code: c.id.slice(0, 8).toUpperCase(),
                                            until: new Date(c.data_validade).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
                                        }}
                                        onPress={() => handleRedeem(c.id)}
                                    />
                                ))}
                            </View>
                        )}
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}
