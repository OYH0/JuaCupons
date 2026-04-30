import { supabase, resolveStorageUrl } from '@/lib/supabase';
import { useRouter, useFocusEffect } from 'expo-router';
import React, { useCallback } from 'react';
import {
    ActivityIndicator, Image, Pressable, ScrollView, Text, View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useProfile } from '@/hooks/use-profile';
import { useLojistaStore } from '@/hooks/use-lojista-store';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { Card, Ic, Chevron, useDialog } from '@/components/design';

function initialsOf(name: string | null | undefined): string {
    if (!name) return 'JC';
    const w = name.trim().split(/\s+/);
    return (w.length >= 2 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toUpperCase();
}

type StatusKey = 'aprovada' | 'em_analise' | 'rejeitada' | 'pendente';

export default function LojistaProfileScreen() {
    const { session, profile, loading } = useProfile();
    const { store, reload: reloadStore } = useLojistaStore();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    const dialog = useDialog();

    useFocusEffect(useCallback(() => { reloadStore(); }, [reloadStore]));

    const handleEditProfile = () => {
        if (!session) { router.push('/login' as any); return; }
        router.push('/editar-perfil' as any);
    };

    const handleLogout = () => {
        dialog.show('Sair da Conta', 'Tem certeza que deseja sair?', [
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

    const userName = profile?.nome || session?.user?.email?.split('@')[0] || 'Lojista';
    const storeName = store?.nome || (session ? userName : 'Faça login');
    const storeCategory = store?.categoria || (session ? 'Sua loja ainda não foi configurada' : 'Entre para gerenciar');
    const storeInitials = initialsOf(store?.nome ?? userName);

    const statusKey: StatusKey = (store?.status_verificacao as StatusKey) || 'pendente';
    const statusActive = statusKey === 'aprovada';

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
                    <View style={{
                        borderRadius: 24, padding: 20, position: 'relative', overflow: 'hidden',
                        backgroundColor: palette.card, borderWidth: 1, borderColor: palette.line,
                    }}>
                        <View style={{
                            position: 'absolute', right: -60, top: -60,
                            width: 200, height: 200, borderRadius: 100,
                            backgroundColor: accent + '28',
                        }} />
                        <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
                            {store?.logo_url ? (
                                <Image
                                    source={{ uri: resolveStorageUrl(store.logo_url) }}
                                    style={{ width: 70, height: 70, borderRadius: 22, backgroundColor: '#fff' }}
                                    resizeMode="contain"
                                />
                            ) : (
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
                                        {storeInitials}
                                    </Text>
                                </LinearGradient>
                            )}
                            <View style={{ flex: 1, minWidth: 0 }}>
                                <Text style={{
                                    fontSize: 11, fontFamily: fonts.uiBold, color: palette.inkMuted,
                                    letterSpacing: 0.6, textTransform: 'uppercase',
                                }}>
                                    {storeCategory}
                                </Text>
                                <Text style={{ fontFamily: fonts.display, fontSize: 22, color: palette.ink, letterSpacing: -0.5, lineHeight: 24, marginTop: 2 }} numberOfLines={1}>
                                    {storeName}
                                </Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                                    <View style={{
                                        width: 7, height: 7, borderRadius: 3.5,
                                        backgroundColor: statusActive ? tokens.emerald : tokens.amber,
                                    }} />
                                    <Text style={{
                                        fontSize: 11, fontFamily: fonts.uiSemiBold,
                                        color: statusActive ? tokens.emerald : tokens.amberDeep,
                                    }}>
                                        {statusKey === 'aprovada' ? 'Loja ativa · Verificada'
                                            : statusKey === 'em_analise' ? 'Em análise'
                                            : statusKey === 'rejeitada' ? 'Documentação rejeitada'
                                            : 'Credenciamento pendente'}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
                            {[
                                { v: '162', l: 'Resgates / mês' },
                                { v: '—', l: 'No ar' },
                                { v: '—', l: 'Avaliação' },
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
                    </View>
                </View>
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
                {/* Clube card sober */}
                <View style={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 14 }}>
                    <Pressable
                        onPress={() => router.push('/(lojista)/publicidade' as any)}
                        style={({ pressed }) => ({
                            padding: 14, borderRadius: 18,
                            backgroundColor: palette.card, borderWidth: 1, borderColor: palette.line,
                            flexDirection: 'row', alignItems: 'center', gap: 12,
                            opacity: pressed ? 0.85 : 1,
                        })}
                    >
                        <View style={{
                            width: 44, height: 44, borderRadius: 12,
                            backgroundColor: dark ? `${accent}26` : `${accent}15`,
                            alignItems: 'center', justifyContent: 'center',
                        }}>
                            <Ic.Star size={22} color={accent} filled />
                        </View>
                        <View style={{ flex: 1, minWidth: 0 }}>
                            <Text style={{ fontFamily: fonts.display, fontSize: 16, color: palette.ink, letterSpacing: -0.3 }}>
                                Clube JuaCupons
                            </Text>
                            <Text style={{ fontSize: 12, color: palette.inkMuted, marginTop: 2, fontFamily: fonts.ui }}>
                                Destaque sua loja e alcance mais clientes
                            </Text>
                        </View>
                        <Chevron size={14} color={palette.inkMuted} />
                    </Pressable>
                </View>

                {/* Menu */}
                <View style={{ paddingHorizontal: 20 }}>
                    <Card pad={0}>
                        {([
                            { Icon: Ic.Megaphone, label: 'Contratar publicidade', sub: 'Boost de visibilidade', onPress: () => router.push('/(lojista)/publicidade' as any) },
                            { Icon: Ic.Bell, label: 'Notificações', sub: 'Avisos e alertas', onPress: () => router.push('/(lojista)/notificacoes' as any) },
                            { Icon: Ic.Cart, label: 'Configurações da loja', sub: 'Horários, contato', onPress: () => router.push('/(lojista)/configurar-loja' as any) },
                            { Icon: Ic.Pin, label: 'Configurar localização', sub: 'Endereço no mapa', onPress: () => router.push('/(lojista)/configurar-local' as any) },
                            { Icon: Ic.User, label: 'Meus dados', sub: 'Conta, CNPJ, faturamento', onPress: handleEditProfile },
                            { Icon: Ic.Settings, label: 'Tema e aparência', sub: 'Cores e modo claro/escuro', onPress: () => router.push('/tema' as any) },
                            {
                                Icon: Ic.Help, label: 'Ajuda e suporte', sub: 'FAQ, contato direto',
                                onPress: () => dialog.show('Ajuda', '📧 lojistas@juacupons.com\n📱 (88) 99999-0000'),
                            },
                            {
                                Icon: Ic.Shield, label: 'Privacidade e segurança', sub: 'Senha, 2FA',
                                onPress: () => dialog.show('Privacidade', 'Consulte juacupons.com/privacidade'),
                            },
                            session && {
                                Icon: Ic.Logout, label: 'Sair', sub: '', danger: true, onPress: handleLogout,
                            },
                        ].filter(Boolean) as Array<{ Icon: any; label: string; sub: string; onPress?: () => void; danger?: boolean }>).map((row, i, arr) => (
                            <Pressable
                                key={i} onPress={row.onPress}
                                style={({ pressed }) => ({
                                    flexDirection: 'row', alignItems: 'center', gap: 14,
                                    paddingHorizontal: 16, paddingVertical: 14,
                                    borderBottomWidth: i < arr.length - 1 ? 1 : 0,
                                    borderBottomColor: palette.line,
                                    opacity: pressed ? 0.7 : 1,
                                })}
                            >
                                <View style={{
                                    width: 36, height: 36, borderRadius: 10,
                                    backgroundColor: row.danger
                                        ? tokens.rose + '15'
                                        : (dark ? `${accent}26` : `${accent}15`),
                                    alignItems: 'center', justifyContent: 'center',
                                }}>
                                    <row.Icon size={18} color={row.danger ? tokens.rose : accent} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={{
                                        fontSize: 14, fontFamily: fonts.uiSemiBold,
                                        color: row.danger ? tokens.rose : palette.ink,
                                    }}>{row.label}</Text>
                                    {row.sub ? (
                                        <Text style={{ fontSize: 11, color: palette.inkMuted, marginTop: 1, fontFamily: fonts.ui }}>{row.sub}</Text>
                                    ) : null}
                                </View>
                                {!row.danger ? <Chevron size={14} color={palette.inkMuted} /> : null}
                            </Pressable>
                        ))}
                    </Card>
                </View>
            </ScrollView>
        </View>
    );
}
