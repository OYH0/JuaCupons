import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet, Alert, Modal, TextInput, FlatList } from 'react-native';
import { supabase } from '@/lib/supabase';
import { Session } from '@supabase/supabase-js';
import { useRouter } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import AnimatedHeaderLayout from '../../components/AnimatedHeaderLayout';
import { LinearGradient } from 'expo-linear-gradient';

interface UserProfile {
    nome: string;
    pontos_masters: number;
    email?: string;
}

export default function ProfileScreen() {
    const [session, setSession] = useState<Session | null>(null);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const router = useRouter();

    async function loadProfile(userId: string) {
        try {
            setErrorMsg(null);
            const { data, error } = await supabase
                .from('profiles')
                .select('nome, pontos_masters')
                .eq('id', userId)
                .single();
            if (error) throw error;
            if (data) setProfile({ nome: data.nome, pontos_masters: data.pontos_masters });
        } catch (err: any) {
            setErrorMsg(err?.message || 'Erro ao carregar os dados do seu perfil.');
        }
    }

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            if (session?.user) loadProfile(session.user.id);
            setLoading(false);
        });

        const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, session) => {
            setSession(session);
            if (session?.user) {
                await loadProfile(session.user.id);
            } else {
                setProfile(null);
            }
        });

        return () => { authListener.subscription.unsubscribe(); };
    }, []);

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

    return (
        <AnimatedHeaderLayout
            title="Perfil"
            maxHeight={session ? 190 : 170}
            headerExtra={
                <View>
                    <View style={s.profileRow}>
                        <View style={s.avatar}>
                            <FontAwesome name="user" size={30} color={session ? "#0d9488" : "#9ca3af"} />
                        </View>
                        <View style={{ flex: 1 }}>
                            {errorMsg ? (
                                <View>
                                    <Text style={s.errorText}>{errorMsg}</Text>
                                    <TouchableOpacity onPress={() => session?.user && loadProfile(session.user.id)}>
                                        <Text style={s.retryLink}>Tentar novamente</Text>
                                    </TouchableOpacity>
                                </View>
                            ) : (
                                <>
                                    <Text style={s.userName}>
                                        {session ? userName : 'Faça login'}
                                    </Text>
                                    {session && profile && (
                                        <View style={s.pointsBadge}>
                                            <Text style={s.pointsText}>⭐ {profile.pontos_masters} Jua Points</Text>
                                        </View>
                                    )}
                                    <TouchableOpacity onPress={() => !session ? router.push('/login' as any) : handleEditProfile()}>
                                        <Text style={s.manageText}>
                                            {session ? 'Gerenciar Conta >' : 'Entrar ou criar conta >'}
                                        </Text>
                                    </TouchableOpacity>
                                </>
                            )}
                        </View>
                    </View>
                </View>
            }
        >
            {/* List Options */}
            <View style={{ paddingHorizontal: 20, marginTop: 20 }}>
                {/* Promo Banner */}
                <TouchableOpacity style={s.promoBanner} activeOpacity={0.8}>
                    <LinearGradient
                        colors={['#fbbf24', '#f59e0b']}
                        style={s.promoIcon}
                    >
                        <FontAwesome name="star" size={22} color="#ffffff" />
                    </LinearGradient>
                    <View style={{ flex: 1 }}>
                        <Text style={s.promoTitle}>Clube JuaCupons</Text>
                        <Text style={s.promoSub}>Vantagens exclusivas e mais descontos!</Text>
                    </View>
                    <FontAwesome name="angle-right" size={20} color="#94a3b8" />
                </TouchableOpacity>
                
                <View style={{ backgroundColor: '#ffffff', borderRadius: 24, padding: 12, borderWidth: 1, borderColor: '#f1f5f9' }}>
                    <ListItem 
                        icon="bell-o" 
                        title="Notificações" 
                        onPress={() => router.push('/notificacoes' as any)} 
                    />
                    <ListItem 
                        icon="user-o" 
                        title="Meus Dados" 
                        onPress={handleEditProfile} 
                    />
                    <ListItem 
                        icon="ticket" 
                        title="Meus Cupons" 
                        onPress={() => router.push('/(tabs)/wallet' as any)} 
                    />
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
                        <ListItem
                            icon="sign-out"
                            title="Sair da Conta"
                            isDanger
                            onPress={handleLogout}
                        />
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
}

function ListItem({ icon, title, badge, onPress, isDanger }: ListItemProps) {
    return (
        <TouchableOpacity
            onPress={onPress}
            style={s.listItem}
            activeOpacity={0.65}
        >
            <View style={[s.listIconWrap, isDanger && { backgroundColor: '#fef2f2' }]}>
                <FontAwesome name={icon} size={18} color={isDanger ? "#ef4444" : "#0d9488"} />
            </View>
            <Text style={[s.listTitle, isDanger && { color: '#ef4444', fontWeight: '700' }]}>
                {title}
            </Text>
            {badge && (
                <View style={s.listBadge}>
                    <Text style={s.listBadgeText}>{badge}</Text>
                </View>
            )}
            <FontAwesome name="angle-right" size={18} color={isDanger ? "#fca5a5" : "#d1d5db"} />
        </TouchableOpacity>
    );
}

const s = StyleSheet.create({
    // Profile header
    profileRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, marginTop: 4 },
    avatar: {
        width: 60, height: 60, borderRadius: 20, backgroundColor: '#ffffff',
        justifyContent: 'center', alignItems: 'center', marginRight: 16,
        shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.1, shadowRadius: 6, elevation: 4,
    },
    userName: { fontSize: 24, fontWeight: '800', color: '#ffffff', letterSpacing: -0.3 },
    pointsBadge: {
        backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 10,
        paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start', marginTop: 4,
    },
    pointsText: { color: '#fef3c7', fontWeight: '700', fontSize: 13 },
    manageText: { color: 'rgba(204,251,241,0.9)', marginTop: 6, fontWeight: '500', fontSize: 13 },
    errorText: { color: '#fecaca', fontWeight: '700', marginBottom: 4 },
    retryLink: { color: '#ffffff', textDecorationLine: 'underline' },

    // Promo
    promoBanner: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff',
        borderRadius: 20, padding: 16, borderWidth: 1, borderColor: '#e2e8f0',
        marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 3,
    },
    promoIcon: {
        width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center',
        marginRight: 14, shadowColor: '#f59e0b', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 6, elevation: 4,
    },
    promoTitle: { fontWeight: '800', color: '#1f2937', fontSize: 15 },
    promoSub: { color: '#64748b', fontSize: 12, marginTop: 2 },

    // List items
    listItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
    listIconWrap: {
        width: 36, height: 36, borderRadius: 12, backgroundColor: '#f0fdfa',
        justifyContent: 'center', alignItems: 'center', marginRight: 14,
    },
    listTitle: { flex: 1, fontSize: 15, color: '#374151', fontWeight: '600' },
    listBadge: {
        backgroundColor: '#ef4444', borderRadius: 10, width: 22, height: 22,
        justifyContent: 'center', alignItems: 'center', marginRight: 10,
    },
    listBadgeText: { color: '#ffffff', fontSize: 11, fontWeight: '800' },

    // Modals
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalCard: {
        backgroundColor: '#ffffff', borderTopLeftRadius: 28, borderTopRightRadius: 28,
        padding: 24, paddingTop: 12,
    },
    modalHandle: { width: 40, height: 5, backgroundColor: '#d1d5db', borderRadius: 3, alignSelf: 'center', marginBottom: 20 },
    modalTitle: { fontSize: 22, fontWeight: '800', color: '#1f2937', marginBottom: 20 },
    modalLabel: { color: '#6b7280', fontWeight: '600', fontSize: 13, marginBottom: 6, marginTop: 12 },
    modalInput: {
        backgroundColor: '#f8fafc', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14,
        fontSize: 16, color: '#1f2937', fontWeight: '600', borderWidth: 1, borderColor: '#e2e8f0',
    },
    modalEmailBox: {
        backgroundColor: '#f1f5f9', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14,
    },
    modalEmailText: { color: '#64748b', fontSize: 15, fontWeight: '500' },
    saveBtn: {
        backgroundColor: '#0d9488', borderRadius: 16, paddingVertical: 16, alignItems: 'center',
        marginTop: 24, shadowColor: '#0d9488', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
    },
    saveBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 16 },
    cancelBtn: { alignItems: 'center', paddingVertical: 16 },
    cancelText: { color: '#6b7280', fontWeight: '600', fontSize: 15 },

    // Notifications
    notifSheet: {
        backgroundColor: '#ffffff', borderTopLeftRadius: 28, borderTopRightRadius: 28,
        maxHeight: '75%', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 24,
    },
    notifHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    notifItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
    notifIconWrap: { width: 42, height: 42, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
    notifItemTitle: { color: '#1f2937', fontWeight: '700', fontSize: 14, marginBottom: 2 },
    notifItemSub: { color: '#6b7280', fontSize: 12, fontWeight: '500' },
});
