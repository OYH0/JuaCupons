import { supabase, resolveStorageUrl } from '@/lib/supabase';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Image,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCategories } from '@/hooks/use-categories';
import StoreListCard from '@/components/StoreListCard';
import { fetchCouponCounts } from '@/lib/couponCounts';

const ALL_FILTER = { name: 'Todos', icon: 'th-large' as const, color: '#0d9488' };

const DEFAULT_REGION = {
    latitude: -7.2306,
    longitude: -39.3137,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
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

export default function CategoriasScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { categories } = useCategories();
    const [stores, setStores] = useState<Store[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [activeFilter, setActiveFilter] = useState('Todos');
    const mapRef = useRef<MapView>(null);

    const FILTERS = useMemo(
        () => [ALL_FILTER, ...categories.map(c => ({ name: c.name, icon: c.icon, color: c.color }))],
        [categories]
    );

    const focusStoreOnMap = (store: Store) => {
        if (store.latitude == null || store.longitude == null) return;
        mapRef.current?.animateToRegion(
            {
                latitude: store.latitude,
                longitude: store.longitude,
                latitudeDelta: 0.008,
                longitudeDelta: 0.008,
            },
            500
        );
    };

    useEffect(() => {
        const fetchStores = async () => {
            setLoading(true);
            setErrorMsg(null);
            try {
                const { data, error } = await supabase
                    .from('stores')
                    .select('id, nome, categoria, logo_url, endereco, latitude, longitude')
                    .order('nome', { ascending: true });
                if (error) throw error;
                const storeIds = (data || []).map(s => s.id);
                const couponCounts = await fetchCouponCounts(storeIds);
                setStores((data || []).map(s => ({ ...s, coupon_count: couponCounts[s.id] || 0 })));
            } catch (err: any) {
                setErrorMsg(err.message || 'Erro ao carregar as lojas');
            } finally {
                setLoading(false);
            }
        };
        fetchStores();
    }, []);

    const filtered = useMemo(() => {
        if (activeFilter === 'Todos') return stores;
        return stores.filter(s =>
            s.categoria?.toLowerCase().includes(activeFilter.toLowerCase())
        );
    }, [stores, activeFilter]);

    const storesWithCoords = useMemo(
        () => filtered.filter(s => s.latitude != null && s.longitude != null),
        [filtered]
    );

    const initialRegion = useMemo(() => {
        const first = storesWithCoords[0];
        if (first && first.latitude != null && first.longitude != null) {
            return {
                latitude: first.latitude,
                longitude: first.longitude,
                latitudeDelta: 0.03,
                longitudeDelta: 0.03,
            };
        }
        return DEFAULT_REGION;
    }, [storesWithCoords]);

    const renderCard = ({ item }: { item: Store }) => (
        <StoreListCard
            item={item}
            onPress={(id) => router.push(('/loja/' + id) as any)}
        />
    );

    return (
        <View style={[s.screen, { paddingTop: insets.top }]}>
            {/* Filter pills */}
            <View style={s.filterRow}>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 4 }}
                >
                    {FILTERS.map(f => {
                        const active = activeFilter === f.name;
                        return (
                            <TouchableOpacity
                                key={f.name}
                                style={[
                                    s.filterChip,
                                    active && { backgroundColor: f.color },
                                ]}
                                onPress={() => setActiveFilter(f.name)}
                                activeOpacity={0.85}
                            >
                                <FontAwesome
                                    name={f.icon}
                                    size={14}
                                    color={active ? '#ffffff' : f.color}
                                    style={{ marginRight: 7 }}
                                />
                                <Text style={[s.filterChipText, active && s.filterChipTextActive]}>
                                    {f.name}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
            </View>

            {/* Map */}
            <View
                style={s.mapWrapper}
                onStartShouldSetResponder={() => true}
                onMoveShouldSetResponder={() => true}
                onResponderTerminationRequest={() => false}
            >
              <View style={s.mapClip}>
                <MapView
                    ref={mapRef}
                    provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
                    style={s.map}
                    initialRegion={initialRegion}
                    showsUserLocation
                    showsMyLocationButton
                    toolbarEnabled={false}
                    zoomEnabled
                    scrollEnabled
                    pitchEnabled
                    rotateEnabled
                >
                    {storesWithCoords.map(store => (
                        <Marker
                            key={store.id}
                            coordinate={{ latitude: store.latitude!, longitude: store.longitude! }}
                            onPress={(e) => {
                                e.stopPropagation();
                                focusStoreOnMap(store);
                            }}
                        />
                    ))}
                </MapView>

                {storesWithCoords.length > 0 && (
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={s.mapCardsContent}
                        style={s.mapCards}
                    >
                        {storesWithCoords.map(store => (
                            <TouchableOpacity
                                key={store.id}
                                style={s.mapCard}
                                activeOpacity={0.85}
                                onPress={() => focusStoreOnMap(store)}
                            >
                                <View style={s.mapCardAvatar}>
                                    {store.logo_url ? (
                                        <Image source={{ uri: resolveStorageUrl(store.logo_url) }} style={s.mapCardAvatarImg} />
                                    ) : (
                                        <Text style={s.mapCardLetter}>
                                            {store.nome.charAt(0).toUpperCase()}
                                        </Text>
                                    )}
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={s.mapCardName} numberOfLines={1}>{store.nome}</Text>
                                    <Text style={s.mapCardSub} numberOfLines={1}>
                                        {store.categoria || 'Geral'}
                                    </Text>
                                </View>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                )}
              </View>
            </View>

            {/* List (scrollable) */}
            {loading ? (
                <View style={s.centerBox}>
                    <ActivityIndicator size="large" color="#14b8a6" />
                </View>
            ) : errorMsg ? (
                <View style={s.centerBox}>
                    <FontAwesome name="exclamation-circle" size={40} color="#f87171" style={{ marginBottom: 16 }} />
                    <Text style={s.errorText}>{errorMsg}</Text>
                </View>
            ) : (
                <FlatList
                    data={filtered}
                    keyExtractor={item => item.id}
                    renderItem={renderCard}
                    ItemSeparatorComponent={() => <View style={{ height: 14 }} />}
                    ListHeaderComponent={
                        <Text style={s.sectionTitle}>
                            Todas as Lojas <Text style={s.sectionCount}>({filtered.length})</Text>
                        </Text>
                    }
                    ListEmptyComponent={
                        <View style={s.centerBox}>
                            <FontAwesome name="search" size={40} color="#d1d5db" />
                            <Text style={s.emptyText}>Nenhuma loja nesta categoria.</Text>
                        </View>
                    }
                    contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120 }}
                    showsVerticalScrollIndicator={false}
                />
            )}
        </View>
    );
}

const s = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: '#f8fafc',
    },
    filterRow: {
        marginTop: 14,
        marginBottom: 16,
    },
    filterChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        paddingHorizontal: 16,
        paddingVertical: 9,
        borderRadius: 22,
        marginRight: 10,
        shadowColor: '#0f172a',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.08,
        shadowRadius: 3,
        elevation: 2,
    },
    filterChipText: {
        color: '#334155',
        fontWeight: '700',
        fontSize: 13.5,
    },
    filterChipTextActive: {
        color: '#ffffff',
    },

    mapWrapper: {
        marginHorizontal: 16,
        height: 280,
        borderRadius: 20,
        backgroundColor: '#e2e8f0',
        marginBottom: 22,
        shadowColor: '#0f172a',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 6,
    },
    mapClip: {
        flex: 1,
        borderRadius: 20,
        overflow: 'hidden',
        backgroundColor: '#e2e8f0',
    },
    map: {
        ...StyleSheet.absoluteFillObject,
    },
    mapCards: {
        position: 'absolute',
        bottom: 10,
        left: 0,
        right: 0,
    },
    mapCardsContent: {
        paddingHorizontal: 10,
        paddingVertical: 4,
    },
    mapCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        borderRadius: 14,
        paddingHorizontal: 12,
        paddingVertical: 12,
        marginRight: 10,
        width: 200,
        shadowColor: '#0f172a',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.14,
        shadowRadius: 6,
        elevation: 4,
    },
    mapCardAvatar: {
        width: 42,
        height: 42,
        borderRadius: 11,
        backgroundColor: '#f1f5f9',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 11,
        overflow: 'hidden',
    },
    mapCardAvatarImg: {
        width: '100%',
        height: '100%',
    },
    mapCardLetter: {
        fontSize: 18,
        fontWeight: '800',
        color: '#0d9488',
    },
    mapCardName: {
        color: '#1f2937',
        fontSize: 13.5,
        fontWeight: '800',
    },
    mapCardSub: {
        color: '#6b7280',
        fontSize: 11,
        fontWeight: '500',
        marginTop: 2,
    },

    sectionTitle: {
        color: '#1f2937',
        fontSize: 20,
        fontWeight: '800',
        marginBottom: 14,
        marginLeft: 4,
    },
    sectionCount: {
        color: '#94a3b8',
        fontWeight: '700',
        fontSize: 18,
    },
    centerBox: {
        marginTop: 40,
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    errorText: {
        color: '#dc2626',
        fontWeight: '600',
        textAlign: 'center',
    },
    emptyText: {
        marginTop: 16,
        color: '#9ca3af',
        fontSize: 15,
        fontWeight: '500',
        textAlign: 'center',
    },
});
