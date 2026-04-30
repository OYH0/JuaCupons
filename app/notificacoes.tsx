import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, ActivityIndicator, Pressable } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { Ic, Chevron } from '@/components/design';

interface Notification {
    id: string;
    type: 'expiring' | 'new';
    title: string;
    subtitle: string;
    Icon: (typeof Ic)[keyof typeof Ic];
    color: string;
}

export default function NotificacoesScreen() {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();

    useEffect(() => {
        async function loadNotifications() {
            try {
                const now = new Date();
                const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString();
                const notifs: Notification[] = [];

                const { data: expiringCoupons } = await supabase
                    .from('coupons')
                    .select('id, titulo, data_validade, stores (nome)')
                    .lte('data_validade', threeDaysFromNow)
                    .gte('data_validade', now.toISOString())
                    .limit(10);

                if (expiringCoupons) {
                    expiringCoupons.forEach((c: any) => {
                        const daysLeft = Math.ceil(
                            (new Date(c.data_validade).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
                        );
                        notifs.push({
                            id: `exp-${c.id}`,
                            type: 'expiring',
                            title: `${c.titulo} expira ${daysLeft <= 0 ? 'hoje' : `em ${daysLeft} dia${daysLeft > 1 ? 's' : ''}`}!`,
                            subtitle: c.stores?.nome || 'Loja parceira',
                            Icon: Ic.Bell,
                            color: tokens.amber,
                        });
                    });
                }

                const { data: newCoupons } = await supabase
                    .from('coupons')
                    .select('id, titulo, stores (nome)')
                    .gt('data_validade', now.toISOString())
                    .limit(10);

                if (newCoupons) {
                    newCoupons.forEach((c: any) => {
                        notifs.push({
                            id: `new-${c.id}`,
                            type: 'new',
                            title: `Novo cupom: ${c.titulo}`,
                            subtitle: c.stores?.nome || 'Loja parceira',
                            Icon: Ic.Tag,
                            color: tokens.emerald,
                        });
                    });
                }

                setNotifications(notifs);
            } catch (e) {
                console.log('Error notifs', e);
            } finally {
                setLoading(false);
            }
        }
        loadNotifications();
    }, []);

    return (
        <View style={{ flex: 1, backgroundColor: palette.bg }}>
            <StatusBar style={dark ? 'light' : 'dark'} />

            {/* Sticky header */}
            <View style={{
                paddingTop: insets.top, backgroundColor: palette.bg,
                borderBottomWidth: 1, borderBottomColor: palette.line + '33',
            }}>
                <View style={{
                    flexDirection: 'row', alignItems: 'center',
                    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16, gap: 12,
                }}>
                    <Pressable
                        onPress={() => router.back()}
                        style={({ pressed }) => ({
                            width: 40, height: 40, borderRadius: 12,
                            backgroundColor: palette.card,
                            borderWidth: 1, borderColor: palette.line,
                            alignItems: 'center', justifyContent: 'center',
                            opacity: pressed ? 0.7 : 1,
                        })}
                    >
                        <Chevron size={18} color={palette.ink} dir="left" />
                    </Pressable>
                    <Text style={{
                        fontFamily: fonts.display, fontSize: 26, color: palette.ink,
                        letterSpacing: -0.6, flex: 1,
                    }}>Notificações</Text>
                    {notifications.length > 0 ? (
                        <View style={{
                            paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999,
                            backgroundColor: tokens.purple,
                        }}>
                            <Text style={{
                                color: '#fff', fontSize: 11, fontFamily: fonts.uiBold,
                            }}>{notifications.length}</Text>
                        </View>
                    ) : null}
                </View>
            </View>

            {loading ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" color={accent} />
                </View>
            ) : notifications.length === 0 ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16, paddingHorizontal: 40 }}>
                    <View style={{
                        width: 72, height: 72, borderRadius: 24,
                        backgroundColor: dark ? 'rgba(255,255,255,0.06)' : tokens.cream,
                        alignItems: 'center', justifyContent: 'center',
                    }}>
                        <Ic.Bell size={32} color={palette.inkMuted} />
                    </View>
                    <Text style={{
                        color: palette.inkMuted, fontSize: 15, fontFamily: fonts.uiMedium, textAlign: 'center',
                    }}>Você não tem novas notificações.</Text>
                </View>
            ) : (
                <FlatList
                    data={notifications}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={{ paddingTop: 8, paddingBottom: 40 }}
                    renderItem={({ item, index }) => (
                        <View style={{
                            flexDirection: 'row', alignItems: 'center', gap: 14,
                            paddingHorizontal: 20, paddingVertical: 14,
                            backgroundColor: palette.card,
                            marginHorizontal: 20, marginBottom: 8,
                            borderRadius: 16,
                            borderWidth: 1, borderColor: palette.line,
                        }}>
                            <View style={{
                                width: 44, height: 44, borderRadius: 14,
                                backgroundColor: item.color + '22',
                                alignItems: 'center', justifyContent: 'center',
                            }}>
                                <item.Icon size={20} color={item.color} />
                            </View>
                            <View style={{ flex: 1, minWidth: 0 }}>
                                <Text style={{
                                    fontSize: 14, fontFamily: fonts.uiSemiBold, color: palette.ink,
                                    marginBottom: 2,
                                }} numberOfLines={2}>{item.title}</Text>
                                <Text style={{
                                    fontSize: 12, color: palette.inkMuted, fontFamily: fonts.ui,
                                }} numberOfLines={1}>{item.subtitle}</Text>
                            </View>
                        </View>
                    )}
                />
            )}
        </View>
    );
}
