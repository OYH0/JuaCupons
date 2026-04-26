import { supabase } from '@/lib/supabase';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator, FlatList, Modal, Pressable, ScrollView, Text, TextInput, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useCategories } from '@/hooks/use-categories';
import { fetchCouponCounts } from '@/lib/couponCounts';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { Pill, StoreRow, TopLocation, Ic } from '@/components/design';

type SortMode = 'nome' | 'mais_cupons';

interface Store {
    id: string;
    nome: string;
    categoria: string;
    logo_url: string | null;
    endereco: string | null;
    coupon_count?: number;
    isFavorite?: boolean;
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

export default function LojasScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    const { categories } = useCategories();
    const params = useLocalSearchParams<{ filter?: string }>();

    const [stores, setStores] = useState<Store[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [activeFilter, setActiveFilter] = useState(params.filter || 'Todas');
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [sortMode, setSortMode] = useState<SortMode>('nome');
    const [onlyWithCoupons, setOnlyWithCoupons] = useState(false);

    useEffect(() => {
        if (params.filter) setActiveFilter(params.filter);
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

    const fetchStores = useCallback(async (userId: string | null) => {
        setLoading(true);
        setErrorMsg(null);
        try {
            const { data, error } = await supabase
                .from('stores')
                .select('id, nome, categoria, logo_url, endereco')
                .order('nome', { ascending: true });
            if (error) throw error;
            const ids = (data || []).map(s => s.id);
            const counts = await fetchCouponCounts(ids);

            let favSet = new Set<string>();
            if (userId) {
                const { data: favs } = await supabase
                    .from('store_favorites')
                    .select('id_loja')
                    .eq('id_usuario', userId);
                favs?.forEach(f => favSet.add(f.id_loja));
            }

            setStores((data || []).map(s => ({
                ...s,
                coupon_count: counts[s.id] || 0,
                isFavorite: favSet.has(s.id),
            })));
        } catch (err: any) {
            setErrorMsg(err?.message || 'Erro ao carregar.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchStores(currentUserId);
        if (!currentUserId) return;
        const channel = supabase.channel(`lojas-favs-${currentUserId}`)
            .on('postgres_changes',
                { event: '*', schema: 'public', table: 'store_favorites', filter: `id_usuario=eq.${currentUserId}` },
                () => fetchStores(currentUserId))
            .subscribe();
        return () => { supabase.removeChannel(channel); };
    }, [currentUserId, fetchStores]);

    useFocusEffect(useCallback(() => { fetchStores(currentUserId); }, [currentUserId, fetchStores]));

    const filtered = useMemo(() => {
        const out = stores.filter(s => {
            const matchesSearch = s.nome.toLowerCase().includes(search.toLowerCase());
            let matchesFilter = true;
            if (activeFilter === 'Favoritas') matchesFilter = !!s.isFavorite;
            else if (activeFilter === 'Com cupons') matchesFilter = (s.coupon_count ?? 0) > 0;
            else if (activeFilter !== 'Todas') matchesFilter = s.categoria?.toLowerCase().includes(activeFilter.toLowerCase()) || false;
            const matchesCoupons = !onlyWithCoupons || (s.coupon_count ?? 0) > 0;
            return matchesSearch && matchesFilter && matchesCoupons;
        });
        if (sortMode === 'mais_cupons') {
            out.sort((a, b) => (b.coupon_count ?? 0) - (a.coupon_count ?? 0));
        } else {
            out.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
        }
        return out;
    }, [stores, search, activeFilter, onlyWithCoupons, sortMode]);

    const totalCount = stores.length;
    const filtersActive = onlyWithCoupons || sortMode !== 'nome';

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
                        Lojas parceiras
                    </Text>
                    <Text style={{ fontFamily: fonts.ui, fontSize: 13, color: palette.inkMuted, marginTop: 4 }}>
                        {totalCount} lojas com cupons ativos
                    </Text>
                </View>

                {/* Search + Filtros */}
                <View style={{ paddingHorizontal: 20, paddingBottom: 12, flexDirection: 'row', gap: 10 }}>
                    <View style={{
                        flex: 1,
                        flexDirection: 'row', alignItems: 'center', gap: 10,
                        paddingHorizontal: 14, paddingVertical: 12,
                        borderRadius: 14, backgroundColor: palette.card,
                        borderWidth: 1, borderColor: palette.line,
                    }}>
                        <Ic.Search size={18} color={palette.inkMuted} />
                        <TextInput
                            value={search}
                            onChangeText={setSearch}
                            placeholder="Buscar por loja ou categoria..."
                            placeholderTextColor={palette.inkMuted}
                            style={{
                                flex: 1, fontFamily: fonts.ui, fontSize: 14,
                                color: palette.ink, padding: 0,
                            }}
                        />
                        {search.length > 0 ? (
                            <Pressable onPress={() => setSearch('')}>
                                <Ic.Close size={16} color={palette.inkMuted} />
                            </Pressable>
                        ) : null}
                    </View>
                    <Pressable
                        onPress={() => setFiltersOpen(true)}
                        style={({ pressed }) => ({
                            flexDirection: 'row', alignItems: 'center', gap: 6,
                            paddingHorizontal: 14, paddingVertical: 12,
                            borderRadius: 14,
                            backgroundColor: filtersActive ? accent : palette.card,
                            borderWidth: 1, borderColor: filtersActive ? accent : palette.line,
                            opacity: pressed ? 0.85 : 1,
                        })}
                    >
                        <Ic.Settings size={16} color={filtersActive ? '#fff' : palette.ink} />
                        <Text style={{
                            fontFamily: fonts.uiSemiBold, fontSize: 13,
                            color: filtersActive ? '#fff' : palette.ink,
                        }}>Filtros</Text>
                    </Pressable>
                </View>

                {/* Filter pills */}
                <ScrollView
                    horizontal showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 14, gap: 8 }}
                >
                    <Pill active={activeFilter === 'Todas'} onPress={() => setActiveFilter('Todas')}>
                        Todas ({totalCount})
                    </Pill>
                    <Pill
                        active={activeFilter === 'Favoritas'}
                        onPress={() => setActiveFilter('Favoritas')}
                        icon={<Ic.Heart size={12} color={activeFilter === 'Favoritas' ? tokens.cream : tokens.rose} filled={activeFilter === 'Favoritas'} />}
                    >Favoritas</Pill>
                    <Pill active={activeFilter === 'Com cupons'} onPress={() => setActiveFilter('Com cupons')}>
                        Com cupons
                    </Pill>
                    {categories.slice(0, 8).map(c => (
                        <Pill key={c.name} active={activeFilter === c.name} onPress={() => setActiveFilter(c.name)}>
                            {c.name}
                        </Pill>
                    ))}
                </ScrollView>
            </View>

            {/* List */}
            {loading ? (
                <ActivityIndicator size="large" color={accent} style={{ marginTop: 60 }} />
            ) : errorMsg ? (
                <View style={{ padding: 24, alignItems: 'center' }}>
                    <Text style={{ color: tokens.rose, fontFamily: fonts.ui, marginBottom: 16, textAlign: 'center' }}>{errorMsg}</Text>
                    <Pressable
                        onPress={() => fetchStores(currentUserId)}
                        style={({ pressed }) => ({
                            paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12,
                            backgroundColor: tokens.rose + '15',
                            borderWidth: 1, borderColor: tokens.rose + '44',
                            opacity: pressed ? 0.85 : 1,
                        })}
                    >
                        <Text style={{ color: tokens.rose, fontFamily: fonts.uiBold }}>Tentar novamente</Text>
                    </Pressable>
                </View>
            ) : (
                <FlatList
                    data={filtered}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <StoreRow
                            store={{
                                id: item.id,
                                name: item.nome,
                                initials: initialsOf(item.nome),
                                color: colorForId(item.id),
                                tag: item.categoria,
                                coupons: item.coupon_count ?? 0,
                                logoUrl: item.logo_url,
                            }}
                            onPress={() => router.push(('/loja/' + item.id) as any)}
                        />
                    )}
                    ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
                    ListEmptyComponent={
                        <View style={{ alignItems: 'center', marginTop: 40, paddingHorizontal: 20 }}>
                            <Ic.Search size={40} color={palette.inkMuted} />
                            <Text style={{ marginTop: 16, color: palette.inkMuted, fontSize: 15, fontFamily: fonts.uiMedium, textAlign: 'center' }}>
                                {search ? `Nenhuma loja para "${search}"` : 'Nenhuma loja nessa categoria.'}
                            </Text>
                        </View>
                    }
                    contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 120 }}
                    showsVerticalScrollIndicator={false}
                />
            )}

            {/* Filtros modal */}
            <Modal
                visible={filtersOpen}
                animationType="slide"
                transparent
                onRequestClose={() => setFiltersOpen(false)}
            >
                <Pressable
                    onPress={() => setFiltersOpen(false)}
                    style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}
                >
                    <Pressable onPress={() => { /* swallow */ }} style={{
                        backgroundColor: palette.bg,
                        borderTopLeftRadius: 28, borderTopRightRadius: 28,
                        paddingHorizontal: 24, paddingTop: 12, paddingBottom: insets.bottom + 24,
                    }}>
                        <View style={{ alignItems: 'center', marginBottom: 8 }}>
                            <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: palette.line }} />
                        </View>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, marginBottom: 16 }}>
                            <Text style={{ fontFamily: fonts.display, fontSize: 22, color: palette.ink, letterSpacing: -0.5 }}>
                                Filtros
                            </Text>
                            <Pressable
                                onPress={() => { setOnlyWithCoupons(false); setSortMode('nome'); }}
                                style={{ paddingHorizontal: 12, paddingVertical: 6 }}
                            >
                                <Text style={{ color: accent, fontFamily: fonts.uiSemiBold, fontSize: 13 }}>Limpar</Text>
                            </Pressable>
                        </View>

                        {/* Toggle: apenas com cupons */}
                        <Pressable
                            onPress={() => setOnlyWithCoupons(v => !v)}
                            style={({ pressed }) => ({
                                flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                                paddingHorizontal: 16, paddingVertical: 14,
                                borderRadius: 14, marginBottom: 16,
                                backgroundColor: palette.card,
                                borderWidth: 1, borderColor: palette.line,
                                opacity: pressed ? 0.85 : 1,
                            })}
                        >
                            <View style={{ flex: 1 }}>
                                <Text style={{ fontFamily: fonts.uiSemiBold, fontSize: 14, color: palette.ink }}>
                                    Apenas com cupons ativos
                                </Text>
                                <Text style={{ fontFamily: fonts.ui, fontSize: 12, color: palette.inkMuted, marginTop: 2 }}>
                                    Esconde lojas sem oferta no momento
                                </Text>
                            </View>
                            <View style={{
                                width: 44, height: 26, borderRadius: 13, padding: 3,
                                backgroundColor: onlyWithCoupons ? accent : palette.line,
                                justifyContent: 'center',
                            }}>
                                <View style={{
                                    width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff',
                                    transform: [{ translateX: onlyWithCoupons ? 18 : 0 }],
                                }} />
                            </View>
                        </Pressable>

                        {/* Sort */}
                        <Text style={{ fontFamily: fonts.uiBold, fontSize: 11, color: palette.inkMuted, letterSpacing: 0.4, textTransform: 'uppercase', marginBottom: 8 }}>
                            Ordenar por
                        </Text>
                        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 24 }}>
                            {([
                                { id: 'nome' as SortMode, label: 'A → Z' },
                                { id: 'mais_cupons' as SortMode, label: 'Mais cupons' },
                            ]).map(opt => {
                                const active = sortMode === opt.id;
                                return (
                                    <Pressable
                                        key={opt.id}
                                        onPress={() => setSortMode(opt.id)}
                                        style={({ pressed }) => ({
                                            flex: 1, paddingVertical: 12, borderRadius: 12,
                                            backgroundColor: active ? accent : palette.card,
                                            borderWidth: 1, borderColor: active ? accent : palette.line,
                                            alignItems: 'center',
                                            opacity: pressed ? 0.85 : 1,
                                        })}
                                    >
                                        <Text style={{
                                            fontFamily: fonts.uiSemiBold, fontSize: 13,
                                            color: active ? '#fff' : palette.ink,
                                        }}>{opt.label}</Text>
                                    </Pressable>
                                );
                            })}
                        </View>

                        <Pressable
                            onPress={() => setFiltersOpen(false)}
                            style={({ pressed }) => ({
                                backgroundColor: accent, borderRadius: 16,
                                paddingVertical: 16, alignItems: 'center',
                                opacity: pressed ? 0.85 : 1,
                            })}
                        >
                            <Text style={{ color: '#fff', fontFamily: fonts.uiBold, fontSize: 15 }}>
                                Mostrar {filtered.length} {filtered.length === 1 ? 'loja' : 'lojas'}
                            </Text>
                        </Pressable>
                    </Pressable>
                </Pressable>
            </Modal>
        </View>
    );
}
