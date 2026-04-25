import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { LinearGradient } from 'expo-linear-gradient';
import AnimatedHeaderLayout from '@/components/AnimatedHeaderLayout';
import { startSubscriptionCheckout } from '@/lib/checkout';
import { useSubscription } from '@/hooks/use-subscription';

const PERKS = [
    { icon: 'ticket', text: 'Resgate ilimitado de cupons' },
    { icon: 'star', text: 'Acesso a ofertas exclusivas premium' },
    { icon: 'bolt', text: 'Descontos em dezenas de lojas parceiras' },
    { icon: 'heart', text: 'Apoie o comércio local do Juazeiro do Norte' },
];

export default function AssinaturaScreen() {
    const router = useRouter();
    const { subscription, isActive, loading } = useSubscription();
    const [selected, setSelected] = useState<'mensal' | 'anual'>('anual');
    const [processing, setProcessing] = useState(false);

    const handleSubscribe = async () => {
        try {
            setProcessing(true);
            await startSubscriptionCheckout(selected);
            Alert.alert(
                'Pagamento iniciado',
                'Assim que o pagamento for confirmado, sua assinatura ficará ativa automaticamente.',
            );
        } catch (err: any) {
            Alert.alert('Erro', err?.message ?? 'Não foi possível iniciar o pagamento.');
        } finally {
            setProcessing(false);
        }
    };

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', backgroundColor: '#f8fafc' }}>
                <ActivityIndicator size="large" color="#0d9488" />
            </View>
        );
    }

    if (isActive) {
        return (
            <AnimatedHeaderLayout title="Minha Assinatura" showHeader>
                <StatusBar style="light" />
                <View style={s.content}>
                    <View style={s.activeCard}>
                        <LinearGradient colors={['#0d9488', '#0f766e']} style={s.activeIcon}>
                            <FontAwesome name="check-circle" size={32} color="#fff" />
                        </LinearGradient>
                        <Text style={s.activeTitle}>Assinatura Ativa</Text>
                        <Text style={s.activeSub}>
                            Plano {subscription?.plano === 'anual' ? 'Anual' : 'Mensal'}
                        </Text>
                        {subscription?.current_period_end && (
                            <Text style={s.activeMeta}>
                                Renova em {new Date(subscription.current_period_end).toLocaleDateString('pt-BR')}
                            </Text>
                        )}
                        {subscription?.cancel_at_period_end && (
                            <View style={s.warnBox}>
                                <Text style={s.warnText}>
                                    Sua assinatura será cancelada no fim do ciclo atual.
                                </Text>
                            </View>
                        )}
                    </View>
                </View>
            </AnimatedHeaderLayout>
        );
    }

    return (
        <AnimatedHeaderLayout title="Assinar JuaCupons" showHeader>
            <StatusBar style="light" />
            <ScrollView contentContainerStyle={s.content}>
                <View style={s.hero}>
                    <LinearGradient colors={['#0d9488', '#14b8a6']} style={s.heroIcon}>
                        <FontAwesome name="star" size={28} color="#fff" />
                    </LinearGradient>
                    <Text style={s.heroTitle}>Resgate todos os cupons</Text>
                    <Text style={s.heroSub}>
                        Assine para desbloquear ofertas exclusivas e economizar todo mês com o comércio local.
                    </Text>
                </View>

                <View style={s.perksCard}>
                    {PERKS.map((p, i) => (
                        <View key={i} style={[s.perkRow, i === PERKS.length - 1 && { borderBottomWidth: 0 }]}>
                            <View style={s.perkIcon}>
                                <FontAwesome name={p.icon as any} size={14} color="#0d9488" />
                            </View>
                            <Text style={s.perkText}>{p.text}</Text>
                        </View>
                    ))}
                </View>

                <PlanCard
                    title="Anual"
                    price="R$ 84,00"
                    sub="R$ 7,00 por mês, cobrado anualmente"
                    badge="Mais vantajoso"
                    selected={selected === 'anual'}
                    onPress={() => setSelected('anual')}
                />
                <PlanCard
                    title="Mensal"
                    price="R$ 7,00"
                    sub="Cobrado todo mês, cancele quando quiser"
                    selected={selected === 'mensal'}
                    onPress={() => setSelected('mensal')}
                />

                <TouchableOpacity
                    style={[s.subscribeBtn, processing && { opacity: 0.7 }]}
                    onPress={handleSubscribe}
                    disabled={processing}
                    activeOpacity={0.85}
                >
                    <LinearGradient
                        colors={['#0d9488', '#0f766e']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={s.subscribeGradient}
                    >
                        {processing ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <>
                                <FontAwesome name="lock" size={16} color="#fff" style={{ marginRight: 10 }} />
                                <Text style={s.subscribeText}>
                                    Assinar {selected === 'anual' ? 'Anual' : 'Mensal'}
                                </Text>
                            </>
                        )}
                    </LinearGradient>
                </TouchableOpacity>

                <Text style={s.fineprint}>
                    Pagamento via Stripe. Cartão de crédito ou débito. Cancele a qualquer momento.
                </Text>

                <TouchableOpacity onPress={() => router.back()} style={s.dismissBtn}>
                    <Text style={s.dismissText}>Agora não</Text>
                </TouchableOpacity>
            </ScrollView>
        </AnimatedHeaderLayout>
    );
}

interface PlanCardProps {
    title: string;
    price: string;
    sub: string;
    badge?: string;
    selected: boolean;
    onPress: () => void;
}

function PlanCard({ title, price, sub, badge, selected, onPress }: PlanCardProps) {
    return (
        <TouchableOpacity
            activeOpacity={0.85}
            onPress={onPress}
            style={[s.planCard, selected && s.planCardSelected]}
        >
            <View style={s.planRadio}>
                {selected && <View style={s.planRadioDot} />}
            </View>
            <View style={{ flex: 1 }}>
                <View style={s.planHeader}>
                    <Text style={s.planTitle}>{title}</Text>
                    {badge && (
                        <View style={s.planBadge}>
                            <Text style={s.planBadgeText}>{badge}</Text>
                        </View>
                    )}
                </View>
                <Text style={s.planPrice}>{price}</Text>
                <Text style={s.planSub}>{sub}</Text>
            </View>
        </TouchableOpacity>
    );
}

const s = StyleSheet.create({
    content: { padding: 20, paddingBottom: 60 },
    hero: { alignItems: 'center', marginBottom: 20 },
    heroIcon: {
        width: 64, height: 64, borderRadius: 20,
        justifyContent: 'center', alignItems: 'center',
        marginBottom: 14,
    },
    heroTitle: { fontSize: 22, fontWeight: '900', color: '#0f172a', textAlign: 'center' },
    heroSub: { fontSize: 14, color: '#64748b', textAlign: 'center', marginTop: 6, lineHeight: 20 },

    perksCard: {
        backgroundColor: '#fff', borderRadius: 20, padding: 16, marginTop: 20, marginBottom: 24,
        borderWidth: 1, borderColor: '#f1f5f9',
    },
    perkRow: {
        flexDirection: 'row', alignItems: 'center', paddingVertical: 10,
        borderBottomWidth: 1, borderBottomColor: '#f1f5f9', gap: 12,
    },
    perkIcon: {
        width: 28, height: 28, borderRadius: 10, backgroundColor: '#f0fdfa',
        justifyContent: 'center', alignItems: 'center',
    },
    perkText: { flex: 1, fontSize: 14, color: '#334155', fontWeight: '600' },

    planCard: {
        backgroundColor: '#fff', borderRadius: 20, padding: 18, marginBottom: 12,
        flexDirection: 'row', alignItems: 'center', gap: 14,
        borderWidth: 2, borderColor: '#e2e8f0',
    },
    planCardSelected: { borderColor: '#0d9488', backgroundColor: '#f0fdfa' },
    planRadio: {
        width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: '#0d9488',
        justifyContent: 'center', alignItems: 'center',
    },
    planRadioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#0d9488' },
    planHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    planTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
    planBadge: {
        backgroundColor: '#fef3c7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
    },
    planBadgeText: { color: '#b45309', fontSize: 10, fontWeight: '900', letterSpacing: 0.4 },
    planPrice: { fontSize: 22, fontWeight: '900', color: '#0d9488', marginTop: 4 },
    planSub: { fontSize: 12, color: '#64748b', marginTop: 2, fontWeight: '500' },

    subscribeBtn: { borderRadius: 18, overflow: 'hidden', marginTop: 12, elevation: 4 },
    subscribeGradient: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingVertical: 16,
    },
    subscribeText: { color: '#fff', fontWeight: '900', fontSize: 16, letterSpacing: 0.3 },
    fineprint: { color: '#94a3b8', fontSize: 11, textAlign: 'center', marginTop: 12, lineHeight: 16 },
    dismissBtn: { alignItems: 'center', marginTop: 18 },
    dismissText: { color: '#64748b', fontSize: 14, fontWeight: '600' },

    activeCard: {
        backgroundColor: '#fff', borderRadius: 24, padding: 28, alignItems: 'center',
        borderWidth: 1, borderColor: '#f1f5f9', marginTop: 20,
    },
    activeIcon: {
        width: 72, height: 72, borderRadius: 24,
        justifyContent: 'center', alignItems: 'center', marginBottom: 16,
    },
    activeTitle: { fontSize: 22, fontWeight: '900', color: '#0f172a' },
    activeSub: { fontSize: 15, color: '#0d9488', fontWeight: '700', marginTop: 4 },
    activeMeta: { fontSize: 13, color: '#64748b', marginTop: 12 },
    warnBox: {
        backgroundColor: '#fef3c7', borderRadius: 12, padding: 12, marginTop: 16,
    },
    warnText: { color: '#b45309', fontSize: 12, fontWeight: '700', textAlign: 'center' },
});
