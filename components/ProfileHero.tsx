import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { resolveStorageUrl } from '@/lib/supabase';

interface ProfileHeroProps {
    bannerUri?: string | null;
    avatarUri?: string | null;
    avatarInitial?: string;
    avatarIcon?: keyof typeof FontAwesome.glyphMap;
    name: string;
    subtitle?: string;
    badge?: React.ReactNode;
    primaryActionLabel?: string;
    onPrimaryAction?: () => void;
    errorMsg?: string | null;
    onRetry?: () => void;
    flat?: boolean;
}

export default function ProfileHero({
    bannerUri,
    avatarUri,
    avatarInitial,
    avatarIcon = 'user',
    name,
    subtitle,
    badge,
    primaryActionLabel,
    onPrimaryAction,
    errorMsg,
    onRetry,
    flat = false,
}: ProfileHeroProps) {
    const insets = useSafeAreaInsets();

    if (flat) {
        return (
            <View style={[styles.flatContainer, { paddingTop: insets.top + 24 }]}>
                <View style={styles.flatAvatar}>
                    {avatarUri ? (
                        <Image source={{ uri: resolveStorageUrl(avatarUri) }} style={styles.avatarImg} />
                    ) : avatarInitial ? (
                        <Text style={styles.avatarInitial}>{avatarInitial}</Text>
                    ) : (
                        <FontAwesome name={avatarIcon} size={32} color="#0d9488" />
                    )}
                </View>

                <View style={styles.flatInfo}>
                    {errorMsg ? (
                        <>
                            <Text style={styles.errorText}>{errorMsg}</Text>
                            {onRetry && (
                                <TouchableOpacity onPress={onRetry}>
                                    <Text style={styles.retryLink}>Tentar novamente</Text>
                                </TouchableOpacity>
                            )}
                        </>
                    ) : (
                        <>
                            <Text style={[styles.name, styles.flatName]} numberOfLines={1}>{name}</Text>
                            {subtitle ? <Text style={[styles.subtitle, styles.flatSubtitle]} numberOfLines={1}>{subtitle}</Text> : null}
                            <View style={styles.flatMetaRow}>
                                {badge ? <View style={styles.flatBadgeWrap}>{badge}</View> : null}
                                {primaryActionLabel && onPrimaryAction ? (
                                    <TouchableOpacity onPress={onPrimaryAction} activeOpacity={0.7} style={styles.flatLinkBtn}>
                                        <Text style={styles.linkText}>{primaryActionLabel}</Text>
                                        <FontAwesome name="angle-right" size={14} color="#0d9488" />
                                    </TouchableOpacity>
                                ) : null}
                            </View>
                        </>
                    )}
                </View>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={[styles.bannerWrap, { height: 170 + insets.top }]}>
                {bannerUri ? (
                    <Image source={{ uri: resolveStorageUrl(bannerUri) }} style={styles.bannerImg} />
                ) : (
                    <LinearGradient
                        colors={['#0d9488', '#14b8a6', '#2dd4bf']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.bannerImg}
                    />
                )}
                <View style={styles.bannerOverlay} />
            </View>

            <View style={styles.infoCard}>
                <View style={styles.avatar}>
                    {avatarUri ? (
                        <Image source={{ uri: resolveStorageUrl(avatarUri) }} style={styles.avatarImg} />
                    ) : avatarInitial ? (
                        <Text style={styles.avatarInitial}>{avatarInitial}</Text>
                    ) : (
                        <FontAwesome name={avatarIcon} size={34} color="#0d9488" />
                    )}
                </View>

                {errorMsg ? (
                    <View style={{ alignItems: 'center', marginTop: 8 }}>
                        <Text style={styles.errorText}>{errorMsg}</Text>
                        {onRetry && (
                            <TouchableOpacity onPress={onRetry}>
                                <Text style={styles.retryLink}>Tentar novamente</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                ) : (
                    <>
                        <Text style={styles.name} numberOfLines={1}>{name}</Text>
                        {subtitle ? <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
                        {badge ? <View style={styles.badgeWrap}>{badge}</View> : null}
                        {primaryActionLabel && onPrimaryAction ? (
                            <TouchableOpacity onPress={onPrimaryAction} activeOpacity={0.7} style={styles.linkBtn}>
                                <Text style={styles.linkText}>{primaryActionLabel}</Text>
                                <FontAwesome name="angle-right" size={16} color="#0d9488" />
                            </TouchableOpacity>
                        ) : null}
                    </>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { marginBottom: 8 },
    bannerWrap: {
        width: '100%',
        backgroundColor: '#0d9488',
        overflow: 'hidden',
    },
    bannerImg: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    bannerOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(15, 118, 110, 0.15)',
    },
    infoCard: {
        marginHorizontal: 20,
        marginTop: -64,
        backgroundColor: '#ffffff',
        borderRadius: 24,
        paddingHorizontal: 20,
        paddingTop: 52,
        paddingBottom: 20,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
        elevation: 5,
    },
    avatar: {
        position: 'absolute',
        top: -44,
        width: 88,
        height: 88,
        borderRadius: 28,
        backgroundColor: '#f0fdfa',
        borderWidth: 5,
        borderColor: '#ffffff',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
        shadowColor: '#0d9488',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
        elevation: 8,
    },
    flatContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingBottom: 20,
        gap: 16,
    },
    flatAvatar: {
        width: 76,
        height: 76,
        borderRadius: 24,
        backgroundColor: '#f0fdfa',
        borderWidth: 3,
        borderColor: '#ffffff',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
        shadowColor: '#0d9488',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
        elevation: 5,
    },
    flatInfo: {
        flex: 1,
    },
    flatName: {
        fontSize: 19,
        marginTop: 0,
        textAlign: 'left',
    },
    flatSubtitle: {
        textAlign: 'left',
        marginTop: 2,
    },
    flatMetaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 8,
        marginTop: 8,
    },
    flatBadgeWrap: {
        alignSelf: 'flex-start',
    },
    flatLinkBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
        paddingHorizontal: 10,
        paddingVertical: 4,
        backgroundColor: '#f0fdfa',
        borderRadius: 10,
    },
    avatarImg: { width: '100%', height: '100%', resizeMode: 'cover' },
    avatarInitial: { fontSize: 34, fontWeight: '900', color: '#0d9488' },
    name: {
        fontSize: 22,
        fontWeight: '800',
        color: '#0f172a',
        marginTop: 2,
        letterSpacing: -0.3,
        textAlign: 'center',
    },
    subtitle: {
        color: '#64748b',
        fontWeight: '600',
        fontSize: 13,
        marginTop: 4,
        textAlign: 'center',
    },
    badgeWrap: { marginTop: 10 },
    linkBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 14,
        gap: 4,
        paddingHorizontal: 14,
        paddingVertical: 6,
        backgroundColor: '#f0fdfa',
        borderRadius: 12,
    },
    linkText: { color: '#0d9488', fontWeight: '700', fontSize: 13 },
    errorText: { color: '#ef4444', fontWeight: '700', marginBottom: 4, textAlign: 'center' },
    retryLink: { color: '#0d9488', textDecorationLine: 'underline' },
});
