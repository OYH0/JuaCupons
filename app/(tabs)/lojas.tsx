import { supabase } from '@/lib/supabase';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, TextInput, TouchableOpacity, View, Dimensions, FlatList } from 'react-native';
import AnimatedHeaderLayout from '../../components/AnimatedHeaderLayout';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useLocalSearchParams } from 'expo-router';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 52) / 2;

const filterCategories = [
    { name: 'Todas', icon: 'th-large', color: '#64748b' },
    { name: 'Meus Favoritos', icon: 'heart', color: '#ef4444' },
    { name: 'Supermercado', icon: 'shopping-cart', color: '#ea580c' },
    { name: 'Automotivo', icon: 'car', color: '#2563eb' },
    { name: 'Saúde', icon: 'heartbeat', color: '#0d9488' },
    { name: 'Padarias', icon: 'coffee', color: '#9333ea' },
];

const CARD_COLORS = [
    ['#0f766e', '#14b8a6'],
    ['#1e40af', '#3b82f6'],
    ['#9333ea', '#a855f7'],
    ['#b91c1c', '#ef4444'],
    ['#ca8a04', '#eab308'],
];

interface Store {
    id: string;
    nome: string;
    categoria: string;
    logo_url: string | null;
    endereco: string | null;
    coupon_count?: number;
    isFavorite?: boolean;
}

export default function LojasScreen() {
    const router = useRouter();
    const params = useLocalSearchParams<{ filter?: string }>();
    const [stores, setStores] = useState<Store[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [activeFilter, setActiveFilter] = useState(params.filter || 'Todas');

    useEffect(() => {
        if (params.filter) {
            setActiveFilter(params.filter);
        }
    }, [params.filter]);

    const fetchStores = async () => {
        setLoading(true);
        setErrorMsg(null);
        try {
            const { data, error } = await supabase
                .from('stores')
                .select('id, nome, categoria, logo_url, endereco')
                .order('nome', { ascending: true });
            if (error) throw error;

            // Fetch coupon counts
            const storeIds = (data || []).map(s => s.id);
            let couponCounts: Record<string, number> = {};
            if (storeIds.length > 0) {
                const { data: couponsData } = await supabase
                    .from('coupons')
                    .select('id_loja')
                    .in('id_loja', storeIds)
                    .gt('quantidade_disponivel', 0);
                if (couponsData) {
                    couponsData.forEach((c: any) => {
                        couponCounts[c.id_loja] = (couponCounts[c.id_loja] || 0) + 1;
                    });
                }
            }

            // Fetch favorites if user is logged in
            let favSet = new Set<string>();
            const { data: { session } } = await supabase.auth.getSession();
            if (session?.user) {
                const { data: favs } = await supabase
                    .from('store_favorites')
                    .select('id_loja')
                    .eq('id_usuario', session.user.id);
                if (favs) favs.forEach(f => favSet.add(f.id_loja));
            }

            setStores((data || []).map(s => ({ 
                ...s, 
                coupon_count: couponCounts[s.id] || 0,
                isFavorite: favSet.has(s.id)
            })));
        } catch (err: any) {
            setErrorMsg(err.message || 'Erro ao carregar as lojas');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStores();
    }, []);

    // Filter and search
    const filtered = stores.filter(s => {
        const matchesSearch = s.nome.toLowerCase().includes(search.toLowerCase());
        
        let matchesFilter = true;
        if (activeFilter === 'Meus Favoritos') {
            matchesFilter = !!s.isFavorite;
        } else if (activeFilter !== 'Todas') {
            matchesFilter = s.categoria?.toLowerCase().includes(activeFilter.toLowerCase()) || false;
        }

        return matchesSearch && matchesFilter;
    });

    const renderStoreCard = ({ item, index }: { item: Store; index: number }) => {
        const gradientColors = CARD_COLORS[index % CARD_COLORS.length];
        return (
            <TouchableOpacity
                style={s.storeCard}
                activeOpacity={0.85}
                onPress={() => router.push(('/loja/' + item.id) as any)}
            >
                {/* Top gradient accent */}
                <LinearGradient
                    colors={gradientColors as unknown as string[]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={s.cardTopAccent}
                />

                {/* Logo */}
                <View style={s.cardLogoWrap}>
                    {item.logo_url ? (
                        <Image source={{ uri: item.logo_url }} style={s.cardLogo} resizeMode="cover" />
                    ) : (
                        <LinearGradient
                            colors={gradientColors as unknown as string[]}
                            style={s.cardLogoPlaceholder}
                        >
                            <Text style={s.cardLogoLetter}>{item.nome.charAt(0)}</Text>
                        </LinearGradient>
                    )}
                </View>

                {/* Info */}
                <Text style={s.cardName} numberOfLines={1}>{item.nome}</Text>

                <View style={s.cardCategoryRow}>
                    <View style={[s.cardCategoryBadge, { backgroundColor: gradientColors[1] + '18' }]}>
                        <Text style={[s.cardCategoryText, { color: gradientColors[0] }]} numberOfLines={1}>
                            {item.categoria || 'Geral'}
                        </Text>
                    </View>
                </View>

                {item.coupon_count && item.coupon_count > 0 ? (
                    <View style={s.couponCountRow}>
                        <FontAwesome name="ticket" size={12} color="#0d9488" />
                        <Text style={s.couponCountText}>{item.coupon_count} cupom{item.coupon_count > 1 ? 'ns' : ''}</Text>
                    </View>
                ) : (
                    <View style={s.couponCountRow}>
                        <FontAwesome name="ticket" size={12} color="#d1d5db" />
                        <Text style={[s.couponCountText, { color: '#d1d5db' }]}>Sem cupons</Text>
                    </View>
                )}
            </TouchableOpacity>
        );
    };

    return (
        <AnimatedHeaderLayout title="Lojas Parceiras">
            {/* Search Input */}
            <View style={s.searchContainer}>
                <FontAwesome name="search" size={16} color="#94a3b8" style={{ marginRight: 10 }} />
                <TextInput
                    style={s.searchInput}
                    placeholder="Buscar lojas..."
                    placeholderTextColor="#94a3b8"
                    value={search}
                    onChangeText={setSearch}
                />
                {search.length > 0 && (
                    <TouchableOpacity onPress={() => setSearch('')}>
                        <FontAwesome name="times-circle" size={18} color="#94a3b8" />
                    </TouchableOpacity>
                )}
            </View>

            {/* Category Filters */}
            <View style={s.filterRow}>
                <FlatList
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: 16 }}
                    data={filterCategories}
                    keyExtractor={(item) => item.name}
                    renderItem={({ item }) => (
                        <TouchableOpacity
                            style={[s.filterChip, activeFilter === item.name && s.filterChipActive]}
                            onPress={() => setActiveFilter(item.name)}
                            activeOpacity={0.8}
                        >
                            <FontAwesome
                                name={item.icon as any}
                                size={13}
                                color={activeFilter === item.name ? '#ffffff' : item.color}
                                style={{ marginRight: 6 }}
                            />
                            <Text style={[s.filterChipText, activeFilter === item.name && s.filterChipTextActive]}>
                                {item.name}
                            </Text>
                        </TouchableOpacity>
                    )}
                />
            </View>

            {loading ? (
                <View style={s.centerBox}>
                    <ActivityIndicator size="large" color="#14b8a6" />
                </View>
            ) : errorMsg ? (
                <View style={s.centerBox}>
                    <FontAwesome name="exclamation-circle" size={40} color="#f87171" style={{ marginBottom: 16 }} />
                    <Text style={s.errorText}>{errorMsg}</Text>
                    <TouchableOpacity onPress={fetchStores} style={s.retryBtn}>
                        <Text style={s.retryText}>Tentar Novamente</Text>
                    </TouchableOpacity>
                </View>
            ) : filtered.length === 0 ? (
                <View style={s.centerBox}>
                    <FontAwesome name="search" size={48} color="#d1d5db" />
                    <Text style={s.emptyText}>
                        {search ? `Nenhuma loja para "${search}"` : 'Nenhuma loja nesta categoria.'}
                    </Text>
                </View>
            ) : (
                <View style={s.gridContainer}>
                    <Text style={s.resultCount}>{filtered.length} loja{filtered.length > 1 ? 's' : ''} encontrada{filtered.length > 1 ? 's' : ''}</Text>
                    <View style={s.grid}>
                        {filtered.map((item, index) => (
                            <React.Fragment key={item.id}>
                                {renderStoreCard({ item, index })}
                            </React.Fragment>
                        ))}
                    </View>
                </View>
            )}
        </AnimatedHeaderLayout>
    );
}

const s = StyleSheet.create({
    // Search
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        marginHorizontal: 20,
        marginTop: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    searchInput: {
        flex: 1,
        color: '#1f2937',
        fontSize: 15,
        fontWeight: '600',
    },

    // Filters
    filterRow: {
        marginTop: 8,
        marginBottom: 8,
    },
    filterChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 16,
        marginRight: 8,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
    },
    filterChipActive: {
        backgroundColor: '#0d9488',
        borderColor: '#0f766e',
    },
    filterChipText: {
        color: '#475569',
        fontWeight: '700',
        fontSize: 13,
    },
    filterChipTextActive: {
        color: '#ffffff',
    },

    // Center/Empty/Error
    centerBox: {
        marginTop: 60,
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    errorText: {
        color: '#dc2626',
        fontWeight: '600',
        textAlign: 'center',
        marginBottom: 16,
    },
    retryBtn: {
        backgroundColor: '#fef2f2',
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#fecaca',
    },
    retryText: {
        color: '#dc2626',
        fontWeight: '700',
    },
    emptyText: {
        marginTop: 16,
        color: '#9ca3af',
        fontSize: 16,
        fontWeight: '500',
        textAlign: 'center',
    },

    // Grid
    gridContainer: {
        paddingHorizontal: 16,
        paddingBottom: 100,
    },
    resultCount: {
        color: '#6b7280',
        fontWeight: '600',
        fontSize: 13,
        marginBottom: 16,
        marginLeft: 4,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },

    // Store Card
    storeCard: {
        width: CARD_WIDTH,
        backgroundColor: '#ffffff',
        borderRadius: 24,
        marginBottom: 16,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
        elevation: 5,
        alignItems: 'center',
        paddingBottom: 16,
    },
    cardTopAccent: {
        width: '100%',
        height: 6,
    },
    cardLogoWrap: {
        width: 80,
        height: 80,
        borderRadius: 24,
        backgroundColor: '#f1f5f9',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 20,
        marginBottom: 14,
        overflow: 'hidden',
        borderWidth: 2,
        borderColor: '#f1f5f9',
    },
    cardLogo: {
        width: '100%',
        height: '100%',
    },
    cardLogoPlaceholder: {
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    cardLogoLetter: {
        fontSize: 32,
        fontWeight: '900',
        color: '#ffffff',
    },
    cardName: {
        color: '#1f2937',
        fontSize: 15,
        fontWeight: '800',
        textAlign: 'center',
        marginBottom: 8,
        paddingHorizontal: 12,
    },
    cardCategoryRow: {
        marginBottom: 8,
    },
    cardCategoryBadge: {
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: 8,
    },
    cardCategoryText: {
        fontSize: 11,
        fontWeight: '700',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    couponCountRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
    },
    couponCountText: {
        color: '#0d9488',
        fontSize: 12,
        fontWeight: '700',
    },
});
