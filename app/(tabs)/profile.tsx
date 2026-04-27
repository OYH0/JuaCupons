import React from 'react';
import {
    View, Text, Pressable, ActivityIndicator, ScrollView, Alert,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useProfile } from '@/hooks/use-profile';
import { useSubscription } from '@/hooks/use-subscription';
import { useUserStats } from '@/hooks/use-user-stats';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { Card, Ic, Chevron } from '@/components/design';
import { LinearGradient } from 'expo-linear-gradient';

function initialsOf(name: string | null | undefined): string {
    if (!name) return 'JC';
    const w = name.trim().split(/\s+/);
    return (w.length >= 2 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toUpperCase();
}

export default function ProfileScreen() {
    const { session, profile, loading, errorMsg, reload } = useProfile();
    const { isActive: hasActiveSubscription } = useSubscription();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    const { totalSaved, redeemedCount, favoritesCount, tier } = useUserStats(session?.user?.id);

    const handleEditProfile = () => {
        if (!session) router.push('/login' as any);
        else router.push('/editar-perfil' as any);
    };

    const handleLogout = () => {
        Alert.alert('Sair da conta', 'Tem certeza que deseja sair?', [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Sair', style: 'destructive', onPress: () => supabase.auth.signOut() },
        ]);
    };

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', backgroundColor: palette.bg }}>
                <ActivityIndicator size="large" color={accent} />
            </View>
        );
    }

    const userName = profile?.nome || session?.user?.email?.split('@')[0] || 'Visitante';
    const userInitials = initialsOf(userName);

    return (
        <View style={{ flex: 1, backgroundColor: palette.bg }}>
            <StatusBar style={dark ? 'light' : 'dark'} />

            {/* Sticky header */}
            <View style={{
                paddingTop: insets.top, backgroundColor: palette.bg,
                borderBottomWidth: 1, borderBottomColor: palette.line + '33',
            }}>
                <View style={{
                    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
                    paddingHorizontal: 20, paddingTop: 20,
                }}>
                    <Text style={{ fontFamily: fonts.display, fontSize: 28, color: palette.ink, letterSpacing: -0.6 }}>Perfil</Text>
                    <Pressable
                        onPress={() => router.push('/tema' as any)}
                        style={{
                            width: 40, height: 40, borderRadius: 12,
                            backgroundColor: palette.card,
                            borderWidth: 1, borderColor: palette.line,
                            alignItems: 'center', justifyContent: 'center',
                        }}
                    >
                        <Ic.Settings size={18} color={palette.ink} />
                    </Pressable>
                </View>

                {/* Hero card */}
                <View style={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20 }}>
                    <Pressable
                        onPress={session ? undefined : () => router.push('/login' as any)}
                        style={{
                            borderRadius: 24, padding: 20, position: 'relative', overflow: 'hidden',
                            backgroundColor: palette.card, borderWidth: 1, borderColor: palette.line,
                        }}
                    >
                        <View style={{
                            position: 'absolute', right: -60, top: -60,
                            width: 200, height: 200, borderRadius: 100,
                            backgroundColor: accent + '28',
                        }} />
                        <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center', position: 'relative' }}>
                            <LinearGradient
                                colors={[accent, accent + 'cc']}
                                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                                style={{
                                    width: 70, height: 70, borderRadius: 22,
                                    alignItems: 'center', justifyContent: 'center',
                                    shadowColor: accent, shadowOpacity: 0.27, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 6,
                                }}
                            >
                                <Text style={{ color: '#fff', fontFamily: fonts.displayBold, fontSize: 30, letterSpacing: -0.5 }}>
                                    {userInitials}
                                </Text>
                            </LinearGradient>
                            <View style={{ flex: 1, minWidth: 0 }}>
                                <Text style={{
                                    fontSize: 11, fontFamily: fonts.uiBold, color: palette.inkMuted,
                                    letterSpacing: 0.6, textTransform: 'uppercase',
                                }}>
                                    {session ? `Romeiro ${tier.name}` : 'Visitante'}
                                </Text>
                                <Text style={{ fontFamily: fonts.display, fontSize: 24, color: palette.ink, letterSpacing: -0.5, lineHeight: 26, marginTop: 2 }} numberOfLines={1}>
                                    {userName}
                                </Text>
                                <Text style={{ fontSize: 12, color: palette.inkMuted, marginTop: 2, fontFamily: fonts.ui }} numberOfLines={1}>
                                    {session?.user?.email ?? 'Entre para acessar tudo'}
                                </Text>
                            </View>
                        </View>

                        <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
                            {[
                                { v: redeemedCount * 35, l: 'Jua Points' },
                                { v: `R$ ${totalSaved.toFixed(0)}`, l: 'Economizado' },
                                { v: redeemedCount, l: 'Cupons usados' },
                            ].map((stat, i) => (
                                <View key={i} style={{
                                    flex: 1, padding: 10, borderRadius: 12,
                                    backgroundColor: dark ? 'rgba(255,255,255,0.05)' : tokens.cream,
                                    borderWidth: 1, borderColor: palette.line,
                                }}>
                                    <Text style={{
                                        fontFamily: fonts.display, fontSize: 20, color: accent,
                                        letterSpacing: -0.4, lineHeight: 22,
                                    }}>{stat.v}</Text>
                                    <Text style={{
                                        fontSize: 10, fontFamily: fonts.uiMedium, color: palette.inkMuted, marginTop: 4,
                                    }}>{stat.l}</Text>
                                </View>
                            ))}
                        </View>
                    </Pressable>
                </View>
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
                {/* Conquistas */}
                <View style={{ paddingTop: 4, paddingBottom: 4 }}>
                    <View style={{
                        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline',
                        paddingHorizontal: 20, marginBottom: 12,
                    }}>
                        <Text style={{ fontFamily: fonts.display, fontSize: 20, color: palette.ink, letterSpacing: -0.4 }}>Conquistas</Text>
                        <Pressable>
                            <Text style={{ color: accent, fontSize: 12, fontFamily: fonts.uiSemiBold }}>Ver todas ›</Text>
                        </Pressable>
                    </View>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
                        {[
                            {
                                Icon: Ic.Droplet, label: '7 dias', sub: 'Sequência',
                                bg: tokens.purple, earned: !!session, fill: true,
                            },
                            {
                                Icon: Ic.Sparkle, label: 'Explorador', sub: '5 lojas',
                                bg: tokens.emerald, earned: favoritesCount >= 5,
                            },
                            {
                                Icon: Ic.Star, label: 'Primeiro', sub: 'Cupom usado',
                                bg: tokens.amber, earned: redeemedCount >= 1, fill: true,
                            },
                            {
                                Icon: Ic.Gift, label: 'Gourmet', sub: '10 food',
                                bg: tokens.rose, earned: false, fill: true,
                            },
                        ].map((a, i) => (
                            <View key={i} style={{ width: 92, alignItems: 'center' }}>
                                <View style={{
                                    width: 68, height: 68, borderRadius: 20,
                                    backgroundColor: a.earned ? a.bg : palette.card,
                                    borderWidth: a.earned ? 0 : 1.5,
                                    borderColor: palette.line,
                                    borderStyle: a.earned ? 'solid' : 'dashed',
                                    alignItems: 'center', justifyContent: 'center',
                                    ...(a.earned ? { shadowColor: a.bg, shadowOpacity: 0.27, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 4 } : {}),
                                }}>
                                    <a.Icon size={22} color={a.earned ? '#fff' : palette.inkMuted} filled={!!a.fill} />
                                </View>
                                <Text style={{
                                    fontSize: 12, fontFamily: fonts.uiSemiBold, marginTop: 8,
                                    color: a.earned ? palette.ink : palette.inkMuted,
                                }}>{a.label}</Text>
                                <Text style={{ fontSize: 10, color: palette.inkMuted }}>{a.sub}</Text>
                            </View>
                        ))}
                    </ScrollView>
                </View>

                {/* Menu */}
                <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>
                    <Card pad={0}>
                        {([
                            !session && {
                                Icon: Ic.User, label: 'Entrar ou criar conta', sub: 'Acesse cupons, favoritos e mais',
                                badge: 'GRÁTIS', badgeColor: tokens.rose,
                                onPress: () => router.push('/login' as any),
                            },
                            session && {
                                Icon: hasActiveSubscription ? Ic.Check : Ic.Sparkle,
                                label: hasActiveSubscription ? 'Minha assinatura' : 'Assinar JuaCupons',
                                sub: hasActiveSubscription ? 'Premium ativo' : 'Acesse cupons exclusivos',
                                badge: hasActiveSubscription ? null : 'NOVO',
                                badgeColor: tokens.rose,
                                onPress: () => router.push('/assinatura' as any),
                            },
                            session && {
                                Icon: Ic.User, label: 'Meus dados', sub: 'Nome, telefone, endereço',
                                onPress: handleEditProfile,
                            },
                            {
                                Icon: Ic.Bell, label: 'Notificações', sub: '3 não lidas',
                                badge: '3', badgeColor: tokens.purple,
                                onPress: () => router.push('/notificacoes' as any),
                            },
                            {
                                Icon: Ic.Ticket, label: 'Meus cupons', sub: 'Disponíveis e usados',
                                onPress: () => router.push('/(tabs)/wallet' as any),
                            },
                            {
                                Icon: Ic.Heart, label: 'Lojas favoritas', sub: `${favoritesCount} ${favoritesCount === 1 ? 'loja' : 'lojas'}`,
                                onPress: () => router.push({ pathname: '/(tabs)/lojas', params: { filter: 'Favoritas' } } as any),
                            },
                            {
                                Icon: Ic.Help, label: 'Ajuda e suporte', sub: 'Central, FAQ, contato',
                                onPress: () => Alert.alert('Ajuda & Suporte', '📧 suporte@juacupons.com\n📱 (88) 99999-0000\n\nSeg-Sex, 8h-18h'),
                            },
                            {
                                Icon: Ic.Settings, label: 'Tema e aparência', sub: 'Cores e modo claro/escuro',
                                onPress: () => router.push('/tema' as any),
                            },
                            session && {
                                Icon: Ic.Logout, label: 'Sair', sub: '', danger: true,
                                onPress: handleLogout,
                            },
                        ].filter(Boolean) as Array<{ Icon: any; label: string; sub: string; badge?: string | null; badgeColor?: string; onPress?: () => void; danger?: boolean }>).map((row, i, arr) => (
                            <Pressable key={i} onPress={row.onPress}>
                                {({ pressed }) => (
                                    <View style={{
                                        flexDirection: 'row',
                                        alignItems: 'center',
                                        paddingHorizontal: 16,
                                        paddingVertical: 14,
                                        borderBottomWidth: i < arr.length - 1 ? 1 : 0,
                                        borderBottomColor: palette.line,
                                        opacity: pressed ? 0.7 : 1,
                                    }}>
                                        <View style={{
                                            width: 36, height: 36, borderRadius: 10, marginRight: 14,
                                            backgroundColor: row.danger
                                                ? tokens.rose + '15'
                                                : (dark ? 'rgba(255,255,255,0.06)' : accent + '15'),
                                            alignItems: 'center', justifyContent: 'center',
                                        }}>
                                            <row.Icon size={18} color={row.danger ? tokens.rose : accent} />
                                        </View>
                                        <View style={{ flex: 1, minWidth: 0 }}>
                                            <Text style={{
                                                fontSize: 14, fontFamily: fonts.uiSemiBold,
                                                color: row.danger ? tokens.rose : palette.ink,
                                            }}>{row.label}</Text>
                                            {row.sub ? (
                                                <Text style={{ fontSize: 11, color: palette.inkMuted, marginTop: 1, fontFamily: fonts.ui }} numberOfLines={1}>{row.sub}</Text>
                                            ) : null}
                                        </View>
                                        {row.badge ? (
                                            <View style={{
                                                alignSelf: 'center',
                                                paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999,
                                                backgroundColor: row.badgeColor ?? tokens.rose, marginLeft: 8,
                                            }}>
                                                <Text style={{ color: '#fff', fontSize: 10, fontFamily: fonts.uiBold }}>{row.badge}</Text>
                                            </View>
                                        ) : null}
                                        {!row.danger ? <Chevron size={14} color={palette.inkMuted} /> : null}
                                    </View>
                                )}
                            </Pressable>
                        ))}
                    </Card>

                    <Text style={{
                        textAlign: 'center', fontSize: 11, color: palette.inkMuted,
                        marginTop: 20, fontFamily: fonts.ui,
                    }}>
                        JuaCupons · v2.0 · Feito com ♥ no Cariri
                    </Text>
                </View>
            </ScrollView>
        </View>
    );
}
