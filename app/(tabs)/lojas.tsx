import { supabase } from '@/lib/supabase';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View, FlatList } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useCategories } from '@/hooks/use-categories';
import { fetchCouponCounts } from '@/lib/couponCounts';
import StoreListCard from '@/components/StoreListCard';

const STATIC_FILTERS = [
    { name: 'Todas', icon: 'th-large', color: '#64748b' },
    { name: 'Meus Favoritos', icon: 'heart', color: '#ef4444' },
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
    const insets = useSafeAreaInsets();
    const { categories } = useCategories();
    const params = useLocalSearchParams<{ filter?: string }>();

    const filterCategories = useMemo(
        () => [...STATIC_FILTERS, ...categories.map(c => ({ name: c.name, icon: c.icon as string, color: c.color }))],
        [categories]
    );
    const [stores, setStores] = useState<Store[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [activeFilter, setActiveFilter] = useState(params.filter || 'Todas');
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);

    useEffect(() => {
        if (params.filter) {
            setActiveFilter(params.filter);
        }
    }, [params.filter]);

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            setCurrentUserId(session?.user?.id ?? null);
        });
        const { data: sub } = supabase.auth.onAuthStateChange((_evt, session) => {
            setCurrentUserId(session?.user?.id ?? null);
        });
        return () => sub.subscription.unsubscribe();
    }, []);

    const fetchStores = async (userId: string | null) => {
        setLoading(true);
        setErrorMsg(null);
        try {
            const { data, error } = await supabase
                .from('stores')
                .select('id, nome, categoria, logo_url, endereco')
                .order('nome', { ascending: true });
            if (error) throw error;

            const storeIds = (data || []).map(s => s.id);
            const couponCounts = await fetchCouponCounts(storeIds);

            let favSet = new Set<string>();
            if (userId) {
                const { data: favs } = await supabase
                    .from('store_favorites')
                    .select('id_loja')
                    .eq('id_usuario', userId);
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
        fetchStores(currentUserId);

        if (!currentUserId) return;
        const channel = supabase.channel(`lojas-favs-${currentUserId}`)
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'store_favorites', filter: `id_usuario=eq.${currentUserId}` },
                () => fetchStores(currentUserId)
            )
            .subscribe();
        return () => { supabase.removeChannel(channel); };
    }, [currentUserId]);

    useFocusEffect(
        useCallback(() => {
            fetchStores(currentUserId);
        }, [currentUserId])
    );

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

    const renderStoreCard = ({ item }: { item: Store }) => (
        <View style={{ marginBottom: 14 }}>
            <StoreListCard
                item={item}
                onPress={(id) => router.push(('/loja/' + id) as any)}
            />
        </View>
    );

    return (
        <View style={[s.screen, { paddingTop: insets.top }]}>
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
                    <TouchableOpacity onPress={() => fetchStores(currentUserId)} style={s.retryBtn}>
                        <Text style={s.retryText}>Tentar Novamente</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <FlatList
                    data={filtered}
                    keyExtractor={(item) => item.id}
                    renderItem={renderStoreCard}
                    ListHeaderComponent={
                        <Text style={s.resultCount}>
                            {filtered.length} loja{filtered.length !== 1 ? 's' : ''} encontrada{filtered.length !== 1 ? 's' : ''}
                        </Text>
                    }
                    ListEmptyComponent={
                        <View style={s.centerBox}>
                            <FontAwesome name="search" size={48} color="#d1d5db" />
                            <Text style={s.emptyText}>
                                {search ? `Nenhuma loja para "${search}"` : 'Nenhuma loja nesta categoria.'}
                            </Text>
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

    resultCount: {
        color: '#6b7280',
        fontWeight: '600',
        fontSize: 13,
        marginBottom: 16,
        marginLeft: 4,
    },
});
