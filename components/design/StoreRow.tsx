import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { resolveStorageUrl } from '@/lib/supabase';
import { StoreLogo } from './StoreLogo';
import { Ic, Chevron } from './icons';

export type StoreRowData = {
    id: string;
    name: string;
    initials: string;
    color: string;
    tag?: string;
    coupons: number;
    distance?: string;
    rating?: number;
    logoUrl?: string | null;
};

export function StoreRow({ store, onPress }: { store: StoreRowData; onPress?: () => void }) {
    const { tokens, dark, palette, fonts } = useDesignTheme();

    const content = (
        <View
            style={[
                styles.container,
                { backgroundColor: palette.card, borderColor: palette.line },
            ]}
        >
            <View style={styles.logoWrap}>
                {store.logoUrl ? (
                    <Image
                        source={{ uri: resolveStorageUrl(store.logoUrl) }}
                        style={[styles.logoImage, { borderColor: palette.line }]}
                        resizeMode="cover"
                    />
                ) : (
                    <StoreLogo initials={store.initials} color={store.color} />
                )}
            </View>
            <View style={styles.body}>
                <Text style={[styles.name, { color: palette.ink, fontFamily: fonts.uiSemiBold }]} numberOfLines={1}>
                    {store.name}
                </Text>
                {store.tag ? (
                    <Text style={[styles.tag, { color: palette.inkMuted, fontFamily: fonts.ui }]} numberOfLines={1}>
                        {store.tag}
                    </Text>
                ) : null}
                <View style={styles.metaRow}>
                    {store.coupons > 0 ? (
                        <View style={[styles.couponsBadge, { backgroundColor: tokens.emeraldSoft }]}>
                            <Ic.Ticket size={11} color={tokens.emeraldDeep} />
                            <Text style={[styles.couponsText, { color: tokens.emeraldDeep, fontFamily: fonts.uiSemiBold }]}>
                                {store.coupons} cupons
                            </Text>
                        </View>
                    ) : (
                        <View style={[styles.noCouponsBadge, { backgroundColor: dark ? tokens.darkLine : tokens.creamDeep }]}>
                            <Text style={[styles.noCouponsText, { color: palette.inkMuted, fontFamily: fonts.uiSemiBold }]}>
                                sem cupons
                            </Text>
                        </View>
                    )}
                    {store.distance ? (
                        <Text style={[styles.metaText, { color: palette.inkMuted }]}>· {store.distance}</Text>
                    ) : null}
                    {typeof store.rating === 'number' ? (
                        <View style={styles.ratingRow}>
                            <Ic.Star size={10} color={tokens.amber} filled />
                            <Text style={[styles.ratingText, { color: palette.inkMuted }]}>{store.rating.toFixed(1)}</Text>
                        </View>
                    ) : null}
                </View>
            </View>
            <View style={styles.chevronWrap}>
                <Chevron size={16} color={palette.inkMuted} />
            </View>
        </View>
    );

    if (!onPress) return content;
    return (
        <Pressable onPress={onPress} android_ripple={{ color: palette.line }}>
            {content}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        borderRadius: 16,
        borderWidth: 1,
    },
    logoWrap: {
        flexShrink: 0,
    },
    logoImage: {
        width: 52,
        height: 52,
        borderRadius: 14,
        borderWidth: 1,
    },
    body: {
        flex: 1,
        marginLeft: 12,
        marginRight: 8,
    },
    chevronWrap: {
        flexShrink: 0,
    },
    name: {
        fontSize: 14,
    },
    tag: {
        fontSize: 12,
        marginTop: 2,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 6,
        flexWrap: 'wrap',
    },
    couponsBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
    },
    couponsText: {
        fontSize: 10,
        marginLeft: 4,
    },
    noCouponsBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 6,
    },
    noCouponsText: {
        fontSize: 10,
    },
    metaText: {
        fontSize: 10,
        marginLeft: 8,
    },
    ratingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginLeft: 8,
    },
    ratingText: {
        fontSize: 10,
        marginLeft: 2,
    },
});
