import React, { useState } from 'react';
import { View, Text, Pressable, StatusBar } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { Ic, Chevron } from '@/components/design';

type Step = {
    eyebrow: string;
    title: string;
    body: string;
    bg: string;
    fg: string;
    Icon: (typeof Ic)['Ticket'];
    iconColor?: string;
};

export default function OnboardingScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { tokens, accent, fonts } = useDesignTheme();
    const [step, setStep] = useState(0);

    const steps: Step[] = [
        {
            eyebrow: 'Bem-vindo a',
            title: 'JuaCupons',
            body: 'Os melhores descontos das lojas do Cariri, na palma da sua mão.',
            bg: accent, fg: '#fff', Icon: Ic.Ticket,
        },
        {
            eyebrow: 'Descubra',
            title: 'Lojas parceiras',
            body: 'Explore o mapa e encontre cupons das suas lojas favoritas em Juazeiro do Norte.',
            bg: tokens.emerald, fg: '#fff', Icon: Ic.Store,
        },
        {
            eyebrow: 'Ganhe',
            title: 'Jua Points',
            body: 'A cada cupom resgatado você acumula pontos e sobe de nível. Mais uso, mais descontos.',
            bg: tokens.ink, fg: tokens.cream, Icon: Ic.Sparkle, iconColor: accent,
        },
    ];

    const s = steps[step];
    const isLast = step === steps.length - 1;
    const finish = () => router.replace('/(tabs)' as any);

    return (
        <View style={{ flex: 1, backgroundColor: s.bg }}>
            <StatusBar barStyle="light-content" />
            <View style={{
                flex: 1, padding: 32,
                paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24,
            }}>
                {/* Top row */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ fontFamily: fonts.displayBold, fontSize: 22, color: s.fg, letterSpacing: -0.5 }}>
                        JuaCupons
                    </Text>
                    {!isLast ? (
                        <Pressable onPress={finish}>
                            <Text style={{ color: s.fg, opacity: 0.7, fontSize: 13, fontFamily: fonts.uiMedium }}>
                                Pular ›
                            </Text>
                        </Pressable>
                    ) : null}
                </View>

                {/* Decorative center */}
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{
                        width: 260, height: 260, borderRadius: 130,
                        backgroundColor: 'rgba(255,255,255,0.08)',
                        alignItems: 'center', justifyContent: 'center',
                    }}>
                        <View style={{
                            width: 180, height: 180, borderRadius: 90,
                            backgroundColor: 'rgba(255,255,255,0.12)',
                            alignItems: 'center', justifyContent: 'center',
                        }}>
                            <s.Icon size={90} color={s.iconColor ?? '#fff'} />
                        </View>
                    </View>
                </View>

                {/* Content */}
                <View style={{ marginBottom: 32 }}>
                    <Text style={{
                        fontSize: 13, fontFamily: fonts.uiBold, color: s.fg, opacity: 0.7,
                        letterSpacing: 2, textTransform: 'uppercase', marginBottom: 8,
                    }}>{s.eyebrow}</Text>
                    <Text style={{
                        fontFamily: fonts.displayBold, fontSize: 56, color: s.fg,
                        letterSpacing: -1.2, lineHeight: 56,
                    }}>{s.title}</Text>
                    <Text style={{
                        fontSize: 15, color: s.fg, opacity: 0.85, lineHeight: 22,
                        marginTop: 14, maxWidth: 320, fontFamily: fonts.ui,
                    }}>{s.body}</Text>
                </View>

                {/* Progress + next */}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
                    <View style={{ flexDirection: 'row', gap: 6, flex: 1 }}>
                        {steps.map((_, i) => (
                            <View key={i} style={{
                                height: 4, flex: i === step ? 2 : 1, borderRadius: 2,
                                backgroundColor: i === step ? s.fg : s.fg + '44',
                            }} />
                        ))}
                    </View>
                    <Pressable
                        onPress={() => isLast ? finish() : setStep(step + 1)}
                        style={({ pressed }) => ({
                            width: 64, height: 64, borderRadius: 32,
                            backgroundColor: s.fg, alignItems: 'center', justifyContent: 'center',
                            opacity: pressed ? 0.85 : 1,
                            shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6,
                        })}
                    >
                        {isLast
                            ? <Ic.Check size={24} color={s.bg} />
                            : <Chevron size={24} color={s.bg} />}
                    </Pressable>
                </View>
            </View>
        </View>
    );
}
