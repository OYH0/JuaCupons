import { supabase, resolveStorageUrl } from '@/lib/supabase';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator, Image, Platform, Pressable, ScrollView, Text, View,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCategories } from '@/hooks/use-categories';
import { fetchCouponCounts } from '@/lib/couponCounts';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { Card, StoreLogo, TopLocation, StoreRow, Ic } from '@/components/design';

const DEFAULT_REGION = {
    latitude: -7.2306, longitude: -39.3137,
    latitudeDelta: 0.05, longitudeDelta: 0.05,
};

interface Store {
    id: string;
    nome: string;
    categoria: string | null;
    logo_url: string | null;
    endereco: string | null;
    latitude: number | null;
    longitude: number | null;
    coupon_count?: number;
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

export default function CategoriasScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    const { categories } = useCategories();
    const [stores, setStores] = useState<Store[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [selected, setSelected] = useState<string | null>(null);
    const mapRef = useRef<MapView>(null);

    useEffect(() => {
        (async () => {
            setLoading(true);
            try {
                const { data, error } = await supabase
                    .from('stores')
                    .select('id, nome, categoria, logo_url, endereco, latitude, longitude')
                    .order('nome', { ascending: true });
                if (error) throw error;
                const ids = (data || []).map(s => s.id);
                const counts = await fetchCouponCounts(ids);
                setStores((data || []).map(s => ({ ...s, coupon_count: counts[s.id] || 0 })));
            } catch (err: any) {
                setErrorMsg(err?.message || 'Erro ao carregar.');
            } finally { setLoading(false); }
        })();
    }, []);

    useEffect(() => {
        if (!selected && categories.length > 0) setSelected(categories[0].name);
    }, [categories]);

    const filtered = useMemo(() => {
        if (!selected) return stores;
        return stores.filter(s => s.categoria?.toLowerCase().includes(selected.toLowerCase()));
    }, [stores, selected]);

    const storesWithCoords = useMemo(
        () => filtered.filter(s => s.latitude != null && s.longitude != null),
        [filtered]
    );

    const initialRegion = useMemo(() => {
        const f = storesWithCoords[0];
        if (f && f.latitude != null && f.longitude != null) {
            return { latitude: f.latitude, longitude: f.longitude, latitudeDelta: 0.03, longitudeDelta: 0.03 };
        }
        return DEFAULT_REGION;
    }, [storesWithCoords]);

    const focusStoreOnMap = (s: Store) => {
        if (s.latitude == null || s.longitude == null) return;
        mapRef.current?.animateToRegion({
            latitude: s.latitude, longitude: s.longitude,
            latitudeDelta: 0.008, longitudeDelta: 0.008,
        }, 500);
    };

    return (
        <View style={{ flex: 1, backgroundColor: palette.bg }}>
            {/* sticky header */}
            <View style={{
                paddingTop: insets.top, backgroundColor: palette.bg,
                borderBottomWidth: 1, borderBottomColor: palette.line + '33',
            }}>
                <TopLocation onBell={() => router.push('/notificacoes' as any)} />
                <View style={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 12 }}>
                    <Text style={{ fontFamily: fonts.display, fontSize: 28, color: palette.ink, letterSpacing: -0.6, lineHeight: 30 }}>
                        Categorias
                    </Text>
                    <Text style={{ fontFamily: fonts.ui, fontSize: 13, color: palette.inkMuted, marginTop: 4 }}>
                        Explore lojas por tipo em Juazeiro do Norte
                    </Text>
                </View>
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
                {/* Grid 2-col */}
                <View style={{ paddingHorizontal: 20, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                    {categories.map(c => {
                        const active = selected === c.name;
                        return (
                            <Pressable
                                key={c.name}
                                onPress={() => setSelected(c.name)}
                                style={{
                                    width: '48.5%',
                                    padding: 16, borderRadius: 18,
                                    backgroundColor: active ? c.color : palette.card,
                                    borderWidth: 1, borderColor: active ? c.color : palette.line,
                                    minHeight: 120, justifyContent: 'space-between',
                                    overflow: 'hidden', position: 'relative',
                                }}
                            >
                                <View style={{
                                    width: 44, height: 44, borderRadius: 12,
                                    backgroundColor: active ? 'rgba(255,255,255,0.2)' : c.color + '22',
                                    alignItems: 'center', justifyContent: 'center',
                                }}>
                                    <FontAwesome name={c.icon} size={22} color={active ? '#fff' : c.color} />
                                </View>
                                <View style={{ marginTop: 24 }}>
                                    <Text style={{
                                        fontFamily: fonts.display, fontSize: 20,
                                        color: active ? '#fff' : palette.ink, lineHeight: 22,
                                    }}>{c.name}</Text>
                                    <Text style={{
                                        fontSize: 11, fontFamily: fonts.uiMedium,
                                        color: active ? 'rgba(255,255,255,0.8)' : palette.inkMuted, marginTop: 4,
                                    }}>{c.count} lojas · {c.count * 2} cupons</Text>
                                </View>
                            </Pressable>
                        );
                    })}
                </View>

                {/* Mapa */}
                {storesWithCoords.length > 0 ? (
                    <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>
                        <Text style={{ fontFamily: fonts.display, fontSize: 22, color: palette.ink, letterSpacing: -0.5, marginBottom: 12 }}>
                            No mapa
                        </Text>
                        <Card pad={0} style={{ overflow: 'hidden' }}>
                            <View style={{ height: 220, position: 'relative' }}>
                                <MapView
                                    ref={mapRef}
                                    provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
                                    style={{ width: '100%', height: '100%' }}
                                    initialRegion={initialRegion}
                                    showsUserLocation
                                    showsMyLocationButton={false}
                                    toolbarEnabled={false}
                                >
                                    {storesWithCoords.map(s => (
                                        <Marker
                                            key={s.id}
                                            coordinate={{ latitude: s.latitude!, longitude: s.longitude! }}
                                            pinColor={accent}
                                            onPress={() => focusStoreOnMap(s)}
                                        />
                                    ))}
                                </MapView>
                            </View>
                            <View style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                                {storesWithCoords[0].logo_url ? (
                                    <Image
                                        source={{ uri: resolveStorageUrl(storesWithCoords[0].logo_url) }}
                                        style={{ width: 40, height: 40, borderRadius: 12 }}
                                        resizeMode="contain"
                                    />
                                ) : (
                                    <StoreLogo
                                        initials={initialsOf(storesWithCoords[0].nome)}
                                        color={colorForId(storesWithCoords[0].id)}
                                        size={40} radius={12}
                                    />
                                )}
                                <View style={{ flex: 1 }}>
                                    <Text style={{ fontSize: 13, fontFamily: fonts.uiSemiBold, color: palette.ink }} numberOfLines={1}>
                                        {storesWithCoords[0].nome}
                                    </Text>
                                    <Text style={{ fontSize: 11, color: palette.inkMuted }}>
                                        {storesWithCoords[0].categoria || 'Geral'}
                                    </Text>
                                </View>
                                <Pressable
                                    onPress={() => router.push(('/loja/' + storesWithCoords[0].id) as any)}
                                    style={({ pressed }) => ({
                                        paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999,
                                        backgroundColor: accent, opacity: pressed ? 0.85 : 1,
                                    })}
                                >
                                    <Text style={{ color: '#fff', fontFamily: fonts.uiSemiBold, fontSize: 12 }}>Ver</Text>
                                </Pressable>
                            </View>
                        </Card>
                    </View>
                ) : null}

                {/* Lista */}
                <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>
                    <Text style={{ fontFamily: fonts.display, fontSize: 20, color: palette.ink, letterSpacing: -0.4, marginBottom: 12 }}>
                        {selected ? `${selected} em alta` : 'Todas as lojas'}
                    </Text>
                    {loading ? (
                        <ActivityIndicator size="large" color={accent} style={{ marginTop: 20 }} />
                    ) : errorMsg ? (
                        <Text style={{ color: tokens.rose, fontFamily: fonts.ui }}>{errorMsg}</Text>
                    ) : filtered.length === 0 ? (
                        <Text style={{ color: palette.inkMuted, fontFamily: fonts.ui, textAlign: 'center', marginTop: 20 }}>
                            Nenhuma loja nessa categoria.
                        </Text>
                    ) : (
                        <View style={{ gap: 10 }}>
                            {filtered.slice(0, 8).map(s => (
                                <StoreRow
                                    key={s.id}
                                    store={{
                                        id: s.id,
                                        name: s.nome,
                                        initials: initialsOf(s.nome),
                                        color: colorForId(s.id),
                                        tag: s.categoria ?? undefined,
                                        coupons: s.coupon_count ?? 0,
                                        logoUrl: s.logo_url,
                                    }}
                                    onPress={() => router.push(('/loja/' + s.id) as any)}
                                />
                            ))}
                        </View>
                    )}
                </View>
            </ScrollView>
        </View>
    );
}
