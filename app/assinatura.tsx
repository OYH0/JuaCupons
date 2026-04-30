import React, { useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { startSubscriptionCheckout } from '@/lib/checkout';
import { useSubscription } from '@/hooks/use-subscription';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { Ic, Chevron, useDialog } from '@/components/design';

const PERKS: { Icon: (typeof Ic)[keyof typeof Ic]; text: string }[] = [
    { Icon: Ic.Ticket, text: 'Resgate ilimitado de cupons' },
    { Icon: Ic.Star, text: 'Acesso a ofertas exclusivas premium' },
    { Icon: Ic.Flame, text: 'Descontos em dezenas de lojas parceiras' },
    { Icon: Ic.Heart, text: 'Apoie o comércio local do Juazeiro do Norte' },
];

export default function AssinaturaScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    const dialog = useDialog();
    const { subscription, isActive, loading } = useSubscription();
    const [selected, setSelected] = useState<'mensal' | 'anual'>('anual');
    const [processing, setProcessing] = useState(false);

    const handleSubscribe = async () => {
        try {
            setProcessing(true);
            await startSubscriptionCheckout(selected);
            dialog.show(
                'Pagamento iniciado',
                'Assim que o pagamento for confirmado, sua assinatura ficará ativa automaticamente.',
            );
        } catch (err: any) {
            dialog.show('Erro', err?.message ?? 'Não foi possível iniciar o pagamento.');
        } finally {
            setProcessing(false);
        }
    };

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', backgroundColor: palette.bg }}>
                <ActivityIndicator size="large" color={accent} />
            </View>
        );
    }

    const headerTitle = isActive ? 'Minha assinatura' : 'Assinar JuaCupons';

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
                    }}>{headerTitle}</Text>
                </View>
            </View>

            {isActive ? (
                <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
                    <View style={{
                        backgroundColor: palette.card, borderRadius: 24, padding: 28,
                        alignItems: 'center', borderWidth: 1, borderColor: palette.line,
                        marginTop: 8,
                    }}>
                        <LinearGradient
                            colors={[tokens.emerald, tokens.emeraldDeep]}
                            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                            style={{
                                width: 72, height: 72, borderRadius: 24,
                                justifyContent: 'center', alignItems: 'center',
                                marginBottom: 16,
                                shadowColor: tokens.emerald, shadowOpacity: 0.3,
                                shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 6,
                            }}
                        >
                            <Ic.Check size={32} color="#fff" />
                        </LinearGradient>
                        <Text style={{
                            fontFamily: fonts.display, fontSize: 24, color: palette.ink,
                            letterSpacing: -0.4,
                        }}>Assinatura ativa</Text>
                        <Text style={{
                            fontSize: 14, color: tokens.emerald, fontFamily: fonts.uiBold,
                            marginTop: 4,
                        }}>
                            Plano {subscription?.plano === 'anual' ? 'Anual' : 'Mensal'}
                        </Text>
                        {subscription?.current_period_end && (
                            <Text style={{
                                fontSize: 13, color: palette.inkMuted, marginTop: 12, fontFamily: fonts.ui,
                            }}>
                                Renova em {new Date(subscription.current_period_end).toLocaleDateString('pt-BR')}
                            </Text>
                        )}
                        {subscription?.cancel_at_period_end && (
                            <View style={{
                                backgroundColor: tokens.amber + '22', borderRadius: 12,
                                padding: 12, marginTop: 16,
                                borderWidth: 1, borderColor: tokens.amber + '55',
                            }}>
                                <Text style={{
                                    color: tokens.amberDeep, fontSize: 12, fontFamily: fonts.uiBold,
                                    textAlign: 'center',
                                }}>
                                    Sua assinatura será cancelada no fim do ciclo atual.
                                </Text>
                            </View>
                        )}
                    </View>
                </ScrollView>
            ) : (
                <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
                    <View style={{ alignItems: 'center', marginBottom: 24, marginTop: 8 }}>
                        <LinearGradient
                            colors={[accent, accent + 'cc']}
                            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                            style={{
                                width: 72, height: 72, borderRadius: 24,
                                justifyContent: 'center', alignItems: 'center', marginBottom: 14,
                                shadowColor: accent, shadowOpacity: 0.3, shadowRadius: 14,
                                shadowOffset: { width: 0, height: 6 }, elevation: 6,
                            }}
                        >
                            <Ic.Star size={32} color="#fff" filled />
                        </LinearGradient>
                        <Text style={{
                            fontSize: 24, fontFamily: fonts.display, color: palette.ink,
                            textAlign: 'center', letterSpacing: -0.4,
                        }}>Resgate todos os cupons</Text>
                        <Text style={{
                            fontSize: 14, color: palette.inkMuted, textAlign: 'center',
                            marginTop: 8, lineHeight: 20, fontFamily: fonts.ui,
                            paddingHorizontal: 8,
                        }}>
                            Assine pra desbloquear ofertas exclusivas e economizar todo mês com o comércio local.
                        </Text>
                    </View>

                    {/* Perks card */}
                    <View style={{
                        backgroundColor: palette.card, borderRadius: 18, padding: 8,
                        borderWidth: 1, borderColor: palette.line, marginBottom: 24,
                    }}>
                        {PERKS.map((p, i) => (
                            <View
                                key={i}
                                style={{
                                    flexDirection: 'row', alignItems: 'center', gap: 12,
                                    paddingHorizontal: 8, paddingVertical: 10,
                                    borderBottomWidth: i < PERKS.length - 1 ? 1 : 0,
                                    borderBottomColor: palette.line,
                                }}
                            >
                                <View style={{
                                    width: 32, height: 32, borderRadius: 10,
                                    backgroundColor: accent + '15',
                                    alignItems: 'center', justifyContent: 'center',
                                }}>
                                    <p.Icon size={16} color={accent} />
                                </View>
                                <Text style={{
                                    flex: 1, fontSize: 13, color: palette.ink,
                                    fontFamily: fonts.uiSemiBold,
                                }}>{p.text}</Text>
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

                    <Pressable
                        onPress={handleSubscribe}
                        disabled={processing}
                        style={({ pressed }) => ({
                            borderRadius: 18, overflow: 'hidden', marginTop: 16,
                            opacity: pressed || processing ? 0.85 : 1,
                            shadowColor: accent, shadowOpacity: 0.3,
                            shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 6,
                        })}
                    >
                        <LinearGradient
                            colors={[accent, accent + 'cc']}
                            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                            style={{
                                flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
                                paddingVertical: 16, gap: 10,
                            }}
                        >
                            {processing ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <>
                                    <Ic.Shield size={16} color="#fff" />
                                    <Text style={{
                                        color: '#fff', fontFamily: fonts.uiBold, fontSize: 15,
                                        letterSpacing: 0.3,
                                    }}>
                                        Assinar {selected === 'anual' ? 'Anual' : 'Mensal'}
                                    </Text>
                                </>
                            )}
                        </LinearGradient>
                    </Pressable>

                    <Text style={{
                        color: palette.inkMuted, fontSize: 11, textAlign: 'center',
                        marginTop: 14, lineHeight: 16, fontFamily: fonts.ui,
                    }}>
                        Pagamento via Stripe. Cartão de crédito ou débito. Cancele a qualquer momento.
                    </Text>

                    <Pressable
                        onPress={() => router.back()}
                        style={({ pressed }) => ({
                            alignItems: 'center', marginTop: 16, paddingVertical: 8,
                            opacity: pressed ? 0.7 : 1,
                        })}
                    >
                        <Text style={{
                            color: palette.inkMuted, fontSize: 13, fontFamily: fonts.uiSemiBold,
                        }}>Agora não</Text>
                    </Pressable>
                </ScrollView>
            )}
        </View>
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
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => ({
                backgroundColor: selected
                    ? (dark ? accent + '22' : accent + '0F')
                    : palette.card,
                borderRadius: 18, padding: 18, marginBottom: 12,
                flexDirection: 'row', alignItems: 'center', gap: 14,
                borderWidth: 2,
                borderColor: selected ? accent : palette.line,
                opacity: pressed ? 0.85 : 1,
            })}
        >
            <View style={{
                width: 22, height: 22, borderRadius: 11,
                borderWidth: 2, borderColor: accent,
                justifyContent: 'center', alignItems: 'center',
            }}>
                {selected && (
                    <View style={{
                        width: 12, height: 12, borderRadius: 6, backgroundColor: accent,
                    }} />
                )}
            </View>
            <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{
                        fontSize: 16, fontFamily: fonts.displayBold, color: palette.ink,
                        letterSpacing: -0.3,
                    }}>{title}</Text>
                    {badge && (
                        <View style={{
                            backgroundColor: tokens.amber + '33',
                            paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
                        }}>
                            <Text style={{
                                color: tokens.amberDeep, fontSize: 10, fontFamily: fonts.uiBold,
                                letterSpacing: 0.4,
                            }}>{badge}</Text>
                        </View>
                    )}
                </View>
                <Text style={{
                    fontSize: 22, fontFamily: fonts.displayBold, color: accent,
                    marginTop: 4, letterSpacing: -0.5,
                }}>{price}</Text>
                <Text style={{
                    fontSize: 12, color: palette.inkMuted, marginTop: 2,
                    fontFamily: fonts.uiMedium,
                }}>{sub}</Text>
            </View>
        </Pressable>
    );
}
