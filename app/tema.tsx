import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { ACCENTS } from '@/constants/designTokens';
import { Card, Ic } from '@/components/design';

export default function TemaScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { tokens, dark, accent, palette, fonts, setAccent, setDark } = useDesignTheme();

    return (
        <View style={{ flex: 1, backgroundColor: palette.bg }}>
            {/* Header */}
            <View style={{
                paddingTop: insets.top,
                backgroundColor: palette.bg,
                borderBottomWidth: 1,
                borderBottomColor: palette.line + '33',
            }}>
                <View style={{
                    flexDirection: 'row', alignItems: 'center', gap: 12,
                    paddingHorizontal: 16, paddingVertical: 14,
                }}>
                    <Pressable
                        onPress={() => router.back()}
                        style={{
                            width: 40, height: 40, borderRadius: 12,
                            backgroundColor: palette.card,
                            borderWidth: 1, borderColor: palette.line,
                            alignItems: 'center', justifyContent: 'center',
                        }}
                    >
                        <Ic.Close size={18} color={palette.ink} />
                    </Pressable>
                    <Text style={{ fontFamily: fonts.display, fontSize: 22, color: palette.ink, letterSpacing: -0.5 }}>
                        Tema
                    </Text>
                </View>
            </View>

            <ScrollView contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: insets.bottom + 32 }}>
                {/* Cor de destaque */}
                <View>
                    <Text style={{
                        fontSize: 11, fontFamily: fonts.uiBold, color: palette.inkMuted,
                        letterSpacing: 0.4, textTransform: 'uppercase', marginBottom: 10, marginLeft: 4,
                    }}>
                        Cor de destaque
                    </Text>
                    <Card pad={16}>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' }}>
                            {ACCENTS.map(a => {
                                const isActive = accent === a.value;
                                return (
                                    <Pressable
                                        key={a.id}
                                        onPress={() => setAccent(a.value)}
                                        style={{ alignItems: 'center', gap: 6, flex: 1, minWidth: '18%' }}
                                    >
                                        <View style={{
                                            width: 52, height: 52, borderRadius: 16,
                                            backgroundColor: a.value,
                                            alignItems: 'center', justifyContent: 'center',
                                            borderWidth: isActive ? 3 : 0,
                                            borderColor: palette.bg,
                                            shadowColor: a.value,
                                            shadowOpacity: isActive ? 0.4 : 0.15,
                                            shadowRadius: isActive ? 12 : 6,
                                            shadowOffset: { width: 0, height: 4 },
                                            elevation: isActive ? 6 : 2,
                                        }}>
                                            {isActive ? <Ic.Check size={22} color="#fff" /> : null}
                                        </View>
                                        <Text style={{
                                            fontSize: 11,
                                            fontFamily: isActive ? fonts.uiBold : fonts.uiMedium,
                                            color: isActive ? palette.ink : palette.inkMuted,
                                        }}>{a.label}</Text>
                                    </Pressable>
                                );
                            })}
                        </View>
                    </Card>
                </View>

                {/* Modo */}
                <View>
                    <Text style={{
                        fontSize: 11, fontFamily: fonts.uiBold, color: palette.inkMuted,
                        letterSpacing: 0.4, textTransform: 'uppercase', marginBottom: 10, marginLeft: 4,
                    }}>
                        Modo
                    </Text>
                    <Card pad={6}>
                        <View style={{ flexDirection: 'row', gap: 6 }}>
                            <Pressable
                                onPress={() => setDark(false)}
                                style={({ pressed }) => ({
                                    flex: 1, paddingVertical: 12, borderRadius: 12,
                                    backgroundColor: !dark ? accent : 'transparent',
                                    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
                                    opacity: pressed ? 0.85 : 1,
                                })}
                            >
                                <Text style={{
                                    fontSize: 13, fontFamily: fonts.uiBold,
                                    color: !dark ? '#fff' : palette.ink,
                                }}>☀ Claro</Text>
                            </Pressable>
                            <Pressable
                                onPress={() => setDark(true)}
                                style={({ pressed }) => ({
                                    flex: 1, paddingVertical: 12, borderRadius: 12,
                                    backgroundColor: dark ? accent : 'transparent',
                                    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
                                    opacity: pressed ? 0.85 : 1,
                                })}
                            >
                                <Text style={{
                                    fontSize: 13, fontFamily: fonts.uiBold,
                                    color: dark ? '#fff' : palette.ink,
                                }}>🌙 Escuro</Text>
                            </Pressable>
                        </View>
                    </Card>
                </View>

                {/* Preview */}
                <View>
                    <Text style={{
                        fontSize: 11, fontFamily: fonts.uiBold, color: palette.inkMuted,
                        letterSpacing: 0.4, textTransform: 'uppercase', marginBottom: 10, marginLeft: 4,
                    }}>
                        Preview
                    </Text>
                    <Card>
                        <View style={{
                            position: 'absolute', right: -50, top: -50,
                            width: 180, height: 180, borderRadius: 90,
                            backgroundColor: accent + '28',
                        }} />
                        <Text style={{ fontSize: 11, fontFamily: fonts.uiBold, color: palette.inkMuted, letterSpacing: 1.2, textTransform: 'uppercase' }}>
                            Jua Points
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 4, marginBottom: 12 }}>
                            <Text style={{ fontFamily: fonts.displayBold, fontSize: 44, color: accent, letterSpacing: -1, lineHeight: 46 }}>
                                420
                            </Text>
                            <Text style={{ fontFamily: fonts.uiMedium, fontSize: 16, color: palette.inkMuted, marginLeft: 6 }}>pts</Text>
                        </View>
                        <View style={{
                            height: 6, borderRadius: 3, overflow: 'hidden',
                            backgroundColor: dark ? 'rgba(255,255,255,0.08)' : tokens.creamDeep,
                        }}>
                            <View style={{ height: '100%', width: '62%', backgroundColor: accent }} />
                        </View>
                    </Card>
                </View>
            </ScrollView>
        </View>
    );
}
