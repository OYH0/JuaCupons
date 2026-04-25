import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { getCategoryMeta } from '@/constants/categoryMeta';
import { resolveStorageUrl } from '@/lib/supabase';

export interface StoreListItem {
    id: string;
    nome: string;
    logo_url: string | null;
    categoria: string | null;
    coupon_count?: number;
}

interface Props {
    item: StoreListItem;
    onPress: (id: string) => void;
}

export default function StoreListCard({ item, onPress }: Props) {
    const meta = getCategoryMeta(item.categoria);
    const count = item.coupon_count ?? 0;

    return (
        <TouchableOpacity style={s.card} activeOpacity={0.85} onPress={() => onPress(item.id)}>
            <View style={s.logoWrap}>
                {item.logo_url ? (
                    <Image source={{ uri: resolveStorageUrl(item.logo_url) }} style={s.logoImg} resizeMode="contain" />
                ) : (
                    <LinearGradient colors={meta.gradient as unknown as string[]} style={s.logoGradient}>
                        <Text style={[s.logoLetter, { color: meta.color }]}>
                            {item.nome?.charAt(0)?.toUpperCase() || 'L'}
                        </Text>
                    </LinearGradient>
                )}
            </View>

            <View style={s.body}>
                <Text style={s.name} numberOfLines={1}>{item.nome}</Text>
                <View style={s.metaRow}>
                    <View style={[s.catBadge, { backgroundColor: meta.softBg }]}>
                        <Text style={[s.catBadgeText, { color: meta.color }]} numberOfLines={1}>
                            {(item.categoria || 'Geral').toUpperCase()}
                        </Text>
                    </View>
                    <View style={s.dot} />
                    {count > 0 ? (
                        <View style={s.couponBadge}>
                            <FontAwesome name="ticket" size={11} color="#0d9488" />
                            <Text style={s.couponText}>{count} cupom{count > 1 ? 'ns' : ''}</Text>
                        </View>
                    ) : (
                        <Text style={s.noCoupon}>Sem cupons</Text>
                    )}
                </View>
            </View>

            <FontAwesome name="chevron-right" size={14} color="#cbd5e1" style={{ alignSelf: 'center' }} />
        </TouchableOpacity>
    );
}

const s = StyleSheet.create({
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        borderRadius: 18,
        paddingHorizontal: 14,
        paddingVertical: 14,
        shadowColor: '#0f172a',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
        elevation: 2,
    },
    logoWrap: {
        width: 56,
        height: 56,
        borderRadius: 14,
        backgroundColor: '#f1f5f9',
        overflow: 'hidden',
        marginRight: 14,
    },
    logoImg: { width: '100%', height: '100%' },
    logoGradient: {
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    logoLetter: { fontSize: 24, fontWeight: '900' },
    body: { flex: 1 },
    name: { color: '#1f2937', fontSize: 16, fontWeight: '800', marginBottom: 6 },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 8,
    },
    catBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    catBadgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
    dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#d1d5db' },
    couponBadge: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    couponText: { color: '#0d9488', fontSize: 12, fontWeight: '700' },
    noCoupon: { color: '#cbd5e1', fontSize: 12, fontWeight: '600' },
});
