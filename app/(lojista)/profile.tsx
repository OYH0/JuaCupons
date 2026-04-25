import { supabase } from '@/lib/supabase';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useFocusEffect } from 'expo-router';
import React, { useCallback } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AnimatedHeaderLayout from '../../components/AnimatedHeaderLayout';
import ProfileHero from '../../components/ProfileHero';
import { useProfile } from '@/hooks/use-profile';
import { useLojistaStore } from '@/hooks/use-lojista-store';

type StatusKey = 'aprovada' | 'em_analise' | 'rejeitada' | 'pendente';

const STATUS_META: Record<StatusKey, { label: string; bg: string; color: string }> = {
    aprovada: { label: '● Loja Ativa', bg: '#dcfce7', color: '#166534' },
    em_analise: { label: '● Em Análise', bg: '#fef3c7', color: '#92400e' },
    rejeitada: { label: '● Rejeitada', bg: '#fee2e2', color: '#991b1b' },
    pendente: { label: '● Pendente', bg: '#f1f5f9', color: '#475569' },
};

export default function LojistaProfileScreen() {
    const { session, profile, loading, errorMsg, reload } = useProfile();
    const { store, reload: reloadStore } = useLojistaStore();
    const router = useRouter();

    useFocusEffect(useCallback(() => { reloadStore(); }, [reloadStore]));

    const handleEditProfile = () => {
        if (!session) { router.push('/login' as any); return; }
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

    const userName = profile?.nome || session?.user?.email?.split('@')[0] || 'Lojista';
    const storeName = store?.nome || (session ? userName : 'Faça login');
    const subtitle = store?.categoria || (session ? 'Sua loja ainda não foi configurada' : 'Entre para gerenciar sua loja');

    const statusKey: StatusKey = (store?.status_verificacao as StatusKey) || 'pendente';
    const statusMeta = store ? STATUS_META[statusKey] : null;

    const statusBadge = statusMeta ? (
        <View style={[s.statusPill, { backgroundColor: statusMeta.bg }]}>
            <Text style={[s.statusPillText, { color: statusMeta.color }]}>{statusMeta.label}</Text>
        </View>
    ) : null;

    return (
        <AnimatedHeaderLayout noTopInset>
            <StatusBar style="light" />
            <ProfileHero
                flat
                avatarUri={store?.logo_url}
                avatarInitial={store?.nome ? store.nome.charAt(0).toUpperCase() : undefined}
                avatarIcon="shopping-bag"
                name={storeName}
                subtitle={subtitle}
                badge={statusBadge}
                primaryActionLabel={store ? 'Gerenciar loja' : session ? 'Criar minha loja' : 'Entrar'}
                onPrimaryAction={() => {
                    if (!session) { router.push('/login' as any); return; }
                    router.push('/(lojista)/configurar-loja' as any);
                }}
                errorMsg={errorMsg}
                onRetry={reload}
            />

            <View style={s.content}>
                <TouchableOpacity style={s.promoBanner} activeOpacity={0.8} onPress={() => router.push('/(lojista)/publicidade' as any)}>
                    <LinearGradient colors={['#fbbf24', '#f59e0b']} style={s.promoIcon}>
                        <FontAwesome name="star" size={22} color="#ffffff" />
                    </LinearGradient>
                    <View style={{ flex: 1 }}>
                        <Text style={s.promoTitle}>Clube JuaCupons</Text>
                        <Text style={s.promoSub}>Destaque sua loja e alcance mais clientes!</Text>
                    </View>
                    <FontAwesome name="angle-right" size={20} color="#94a3b8" />
                </TouchableOpacity>

                <View style={s.menuList}>
                    <ListItem icon="bullhorn" title="Contratar Publicidade" onPress={() => router.push('/(lojista)/publicidade' as any)} />
                    <ListItem icon="bell-o" title="Notificações" onPress={() => router.push('/(lojista)/notificacoes' as any)} />
                    <ListItem icon="shopping-bag" title="Configurações da Loja" onPress={() => router.push('/(lojista)/configurar-loja' as any)} />
                    <ListItem icon="map-marker" title="Configurar Localização (Mapa)" onPress={() => router.push('/(lojista)/configurar-local' as any)} />
                    <ListItem icon="user-o" title="Meus Dados" onPress={handleEditProfile} />
                    <ListItem
                        icon="question-circle-o"
                        title="Ajuda e Suporte"
                        onPress={() => Alert.alert('Ajuda & Suporte', 'Entre em contato:\n\n📧 lojistas@juacupons.com\n📱 (88) 99999-0000\n\nAtendimento: Seg-Sex, 8h às 18h')}
                    />
                    <ListItem
                        icon="shield"
                        title="Privacidade e Segurança"
                        onPress={() => Alert.alert('Privacidade', 'Seus dados são protegidos com criptografia. Consulte juacupons.com/privacidade')}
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
            <Text style={[s.listTitle, isDanger && { color: '#ef4444', fontWeight: '700' }]}>{title}</Text>
            {badge && (
                <View style={s.listBadge}><Text style={s.listBadgeText}>{badge}</Text></View>
            )}
            <FontAwesome name="angle-right" size={18} color={isDanger ? '#fca5a5' : '#d1d5db'} />
        </TouchableOpacity>
    );
}

const s = StyleSheet.create({
    content: { paddingHorizontal: 20, marginTop: 16 },
    statusPill: {
        alignSelf: 'center',
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 12,
    },
    statusPillText: { fontSize: 12, fontWeight: '800', letterSpacing: 0.3 },
    promoBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        borderRadius: 20,
        padding: 16,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 3,
    },
    promoIcon: {
        width: 48,
        height: 48,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14,
        shadowColor: '#f59e0b',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
        elevation: 4,
    },
    promoTitle: { fontWeight: '800', color: '#1f2937', fontSize: 15 },
    promoSub: { color: '#64748b', fontSize: 12, marginTop: 2 },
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
