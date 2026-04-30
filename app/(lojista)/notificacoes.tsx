import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, ActivityIndicator, Pressable } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { Ic, Chevron, useDialog } from '@/components/design';

interface Notification {
    id: string;
    title: string;
    subtitle: string;
    Icon: (typeof Ic)[keyof typeof Ic];
    color: string;
}

export default function LojistaNotificacoesScreen() {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    const dialog = useDialog();

    useEffect(() => {
        async function loadNotifications() {
            try {
                const { data: { session } } = await supabase.auth.getSession();
                if (!session) return;
                const userId = session.user.id;
                const notifs: Notification[] = [];

                const { data: storeData } = await supabase
                    .from('stores')
                    .select('id')
                    .eq('id_lojista', userId)
                    .maybeSingle();

                if (storeData) {
                    const { data: recentRedemptions } = await supabase
                        .from('user_coupons')
                        .select('id, created_at, coupons (titulo)')
                        .eq('status', 'resgatado')
                        .order('created_at', { ascending: false })
                        .limit(10);

                    if (recentRedemptions) {
                        recentRedemptions.forEach((r: any) => {
                            notifs.push({
                                id: `red-${r.id}`,
                                title: `Cupom "${r.coupons?.titulo || '...'}" utilizado`,
                                subtitle: new Date(r.created_at).toLocaleDateString('pt-BR'),
                                Icon: Ic.Check,
                                color: tokens.emerald,
                            });
                        });
                    }

                    const { data: lowStock } = await supabase
                        .from('coupons')
                        .select('id, titulo, quantidade_disponivel')
                        .eq('id_loja', storeData.id)
                        .gt('quantidade_disponivel', 0)
                        .lte('quantidade_disponivel', 5)
                        .limit(10);

                    if (lowStock) {
                        lowStock.forEach((c: any) => {
                            notifs.push({
                                id: `low-${c.id}`,
                                title: `"${c.titulo}" com estoque baixo`,
                                subtitle: `Apenas ${c.quantidade_disponivel} restante(s)`,
                                Icon: Ic.Flame,
                                color: tokens.amber,
                            });
                        });
                    }
                }
                setNotifications(notifs);
            } catch (e: any) {
                dialog.show('Erro', e.message);
            } finally {
                setLoading(false);
            }
        }
        loadNotifications();
    }, []);

    return (
        <View style={{ flex: 1, backgroundColor: palette.bg }}>
            <StatusBar style={dark ? 'light' : 'dark'} />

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
                        fontFamily: fonts.display, fontSize: 24, color: palette.ink,
                        letterSpacing: -0.6, flex: 1,
                    }}>Notificações da Loja</Text>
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
                        color: palette.inkMuted, fontSize: 15,
                        fontFamily: fonts.uiMedium, textAlign: 'center',
                    }}>Nenhuma atividade recente.</Text>
                </View>
            ) : (
                <FlatList
                    data={notifications}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={{ paddingTop: 8, paddingBottom: 40 }}
                    renderItem={({ item }) => (
                        <View style={{
                            flexDirection: 'row', alignItems: 'center', gap: 14,
                            paddingHorizontal: 16, paddingVertical: 14,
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
