import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { supabase } from '@/lib/supabase';
import { useRouter, useFocusEffect } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import AnimatedHeaderLayout from '../../components/AnimatedHeaderLayout';
import ProfileHero from '../../components/ProfileHero';
import { useProfile } from '@/hooks/use-profile';
import { useSubscription } from '@/hooks/use-subscription';

export default function ProfileScreen() {
    const { session, profile, loading, errorMsg, reload } = useProfile();
    const { isActive: hasActiveSubscription } = useSubscription();
    const router = useRouter();
    const [totalSaved, setTotalSaved] = useState(0);

    const fetchSavings = useCallback(async (userId: string) => {
        const { data: redeemed } = await supabase
            .from('user_coupons')
            .select('coupons (valor_original, desconto_percentual)')
            .eq('id_usuario', userId)
            .eq('status', 'resgatado');

        const total = (redeemed ?? []).reduce((acc: number, r: any) => {
            const c = r.coupons;
            if (!c?.valor_original || !c?.desconto_percentual) return acc;
            return acc + (Number(c.valor_original) * Number(c.desconto_percentual)) / 100;
        }, 0);
        setTotalSaved(total);
    }, []);

    useEffect(() => {
        const userId = session?.user?.id;
        if (!userId) {
            setTotalSaved(0);
            return;
        }
        fetchSavings(userId);
        const channel = supabase.channel(`profile-savings-${userId}`)
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'user_coupons', filter: `id_usuario=eq.${userId}` },
                () => fetchSavings(userId)
            )
            .subscribe();
        return () => { supabase.removeChannel(channel); };
    }, [session?.user?.id, fetchSavings]);

    useFocusEffect(
        useCallback(() => {
            const userId = session?.user?.id;
            if (userId) fetchSavings(userId);
        }, [session?.user?.id, fetchSavings])
    );

    const handleEditProfile = () => {
        if (!session) {
            router.push('/login' as any);
            return;
        }
        router.push('/editar-perfil' as any);
    };

    const handleLogout = () => {
        Alert.alert('Sair da Conta', 'Tem certeza que deseja sair?', [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Sair', style: 'destructive', onPress: () => supabase.auth.signOut() },
        ]);
    };

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', backgroundColor: '#fff' }}>
                <ActivityIndicator size="large" color="#14b8a6" />
            </View>
        );
    }

    const userName = profile?.nome || session?.user?.email?.split('@')[0] || 'Usuário';
    const displayName = session ? userName : 'Visitante';
    const subtitle = session ? session.user?.email : 'Entre para acessar todos os recursos';

    const pointsBadge = session && profile ? (
        <View style={s.pointsBadge}>
            <FontAwesome name="star" size={11} color="#92400e" />
            <Text style={s.pointsText}>{profile.pontos_masters} Jua Points</Text>
        </View>
    ) : null;

    return (
        <AnimatedHeaderLayout noTopInset>
            <StatusBar style="light" />
            <ProfileHero
                flat
                name={displayName}
                subtitle={subtitle}
                badge={pointsBadge}
                avatarIcon="user"
                primaryActionLabel={session ? 'Ver meu perfil' : 'Entrar ou criar conta'}
                onPrimaryAction={() => !session ? router.push('/login' as any) : handleEditProfile()}
                errorMsg={errorMsg}
                onRetry={reload}
            />

            <View style={s.content}>
                {session && (
                    <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => router.push({ pathname: '/(tabs)/wallet', params: { tab: 'resgatado' } } as any)}
                        style={s.savingsCard}
                    >
                        <View style={{ flex: 1 }}>
                            <Text style={s.savingsLabel}>Economia total</Text>
                            <Text style={s.savingsValue}>
                                R$ {totalSaved.toFixed(2).replace('.', ',')}
                            </Text>
                        </View>
                        <FontAwesome name="angle-right" size={24} color="#94a3b8" />
                    </TouchableOpacity>
                )}

                <View style={s.menuList}>
                    {session && (
                        <ListItem
                            icon={hasActiveSubscription ? 'check-circle' : 'star'}
                            title={hasActiveSubscription ? 'Minha Assinatura' : 'Assinar JuaCupons'}
                            badge={hasActiveSubscription ? undefined : 'NOVO'}
                            onPress={() => router.push('/assinatura' as any)}
                        />
                    )}
                    <ListItem icon="bell-o" title="Notificações" onPress={() => router.push('/notificacoes' as any)} />
                    <ListItem icon="user-o" title="Meus Dados" onPress={handleEditProfile} />
                    <ListItem icon="ticket" title="Meus Cupons" onPress={() => router.push('/(tabs)/wallet' as any)} />
                    <ListItem
                        icon="heart-o"
                        title="Lojas Favoritas"
                        onPress={() => router.push({ pathname: '/(tabs)/lojas', params: { filter: 'Meus Favoritos' } } as any)}
                    />
                    <ListItem
                        icon="question-circle-o"
                        title="Ajuda e Suporte"
                        onPress={() => Alert.alert('Ajuda & Suporte', 'Entre em contato:\n\n📧 suporte@juacupons.com\n📱 (88) 99999-0000\n\nAtendimento: Seg-Sex, 8h às 18h')}
                    />
                    <ListItem
                        icon="cog"
                        title="Configurações"
                        onPress={() => Alert.alert('Configurações', 'Configurações avançadas serão disponibilizadas em breve.')}
                    />
                    <ListItem
                        icon="shield"
                        title="Privacidade e Segurança"
                        onPress={() => Alert.alert('Privacidade', 'Seus dados são protegidos com criptografia de ponta a ponta. Consulte nossa Política de Privacidade em juacupons.com/privacidade')}
                    />

                    {session && (
                        <ListItem icon="sign-out" title="Sair da Conta" isDanger isLast onPress={handleLogout} />
                    )}
                </View>
            </View>
        </AnimatedHeaderLayout>
    );
}

interface ListItemProps {
    icon: any;
    title: string;
    badge?: string;
    onPress?: () => void;
    isDanger?: boolean;
    isLast?: boolean;
}

function ListItem({ icon, title, badge, onPress, isDanger, isLast }: ListItemProps) {
    return (
        <TouchableOpacity
            onPress={onPress}
            style={[s.listItem, isLast && { borderBottomWidth: 0 }]}
            activeOpacity={0.65}
        >
            <View style={[s.listIconWrap, isDanger && { backgroundColor: '#fef2f2' }]}>
                <FontAwesome name={icon} size={18} color={isDanger ? '#ef4444' : '#0d9488'} />
            </View>
            <Text style={[s.listTitle, isDanger && { color: '#ef4444', fontWeight: '700' }]}>
                {title}
            </Text>
            {badge && (
                <View style={s.listBadge}>
                    <Text style={s.listBadgeText}>{badge}</Text>
                </View>
            )}
            <FontAwesome name="angle-right" size={18} color={isDanger ? '#fca5a5' : '#d1d5db'} />
        </TouchableOpacity>
    );
}

const s = StyleSheet.create({
    content: { paddingHorizontal: 20, marginTop: 16 },
    pointsBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: '#fef3c7',
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 5,
    },
    pointsText: { color: '#92400e', fontWeight: '800', fontSize: 12 },
    savingsCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        borderRadius: 20,
        paddingVertical: 18,
        paddingHorizontal: 20,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        marginBottom: 16,
        shadowColor: '#0f172a',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
        elevation: 3,
    },
    savingsLabel: {
        color: '#64748b',
        fontSize: 13,
        fontWeight: '700',
        letterSpacing: 0.2,
    },
    savingsValue: {
        color: '#0f172a',
        fontSize: 28,
        fontWeight: '900',
        letterSpacing: -0.8,
        marginTop: 4,
    },
    menuList: {
        paddingHorizontal: 4,
    },
    listItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 16,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: '#e2e8f0',
    },
    listIconWrap: {
        width: 36,
        height: 36,
        borderRadius: 12,
        backgroundColor: '#f0fdfa',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14,
    },
    listTitle: { flex: 1, fontSize: 15, color: '#374151', fontWeight: '600' },
    listBadge: {
        backgroundColor: '#ef4444',
        borderRadius: 10,
        width: 22,
        height: 22,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
    },
    listBadgeText: { color: '#ffffff', fontSize: 11, fontWeight: '800' },
});
