import React, { useState } from 'react';
import {
    View, Text, TextInput, Pressable, ActivityIndicator,
    KeyboardAvoidingView, Platform, ScrollView, Image, Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'expo-router';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { Ic, Chevron, useDialog } from '@/components/design';
import { LinearGradient } from 'expo-linear-gradient';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

type Step = 'landing' | 'email' | 'password';

export default function LoginScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    const dialog = useDialog();

    const [step, setStep] = useState<Step>('landing');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleContinueEmail = () => {
        if (!email.trim() || !email.includes('@')) {
            dialog.show('Aviso', 'Por favor, insira um e-mail válido.');
            return;
        }
        setStep('password');
    };

    const handleLogin = async () => {
        if (!password) {
            dialog.show('Aviso', 'Digite sua senha para continuar.');
            return;
        }
        setLoading(true);
        try {
            const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password,
            });
            if (authError) throw authError;

            if (authData.session) {
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('tipo_usuario')
                    .eq('id', authData.session.user.id)
                    .maybeSingle();

                if (profile?.tipo_usuario === 'lojista') router.replace('/(lojista)');
                else router.replace('/(tabs)');
            }
        } catch (err: any) {
            let msg = err?.message || 'Não foi possível entrar. Tente novamente.';
            if (msg.includes('Email not confirmed')) {
                msg = 'Verifique seu e-mail antes de entrar — enviamos um link de confirmação na sua caixa de entrada.';
            } else if (msg.includes('Invalid login credentials')) {
                msg = 'E-mail ou senha incorretos.';
            }
            dialog.show('Ops!', msg);
        } finally {
            setLoading(false);
        }
    };

    const goBack = () => {
        if (step === 'password') setStep('email');
        else if (step === 'email') setStep('landing');
        else router.back();
    };

    // ── Landing ───────────────────────────────────────────────────────────────
    if (step === 'landing') {
        return (
            <View style={{ flex: 1, backgroundColor: palette.bg }}>
                <View style={{ height: SCREEN_HEIGHT * 0.5, position: 'relative', overflow: 'hidden' }}>
                    <LinearGradient
                        colors={[accent, accent + 'cc', accent + '88']}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                        style={{ ...StyleSheetAbs, flex: 1 }}
                    >
                        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
                            <View style={{
                                width: 96, height: 96, borderRadius: 28,
                                backgroundColor: 'rgba(255,255,255,0.18)',
                                alignItems: 'center', justifyContent: 'center', marginBottom: 24,
                                borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)',
                            }}>
                                <Ic.Ticket size={48} color="#fff" filled />
                            </View>
                            <Text style={{
                                fontFamily: fonts.displayBold, fontSize: 44, color: '#fff',
                                letterSpacing: -1.2, lineHeight: 46, textAlign: 'center',
                            }}>JuaCupons</Text>
                            <Text style={{
                                fontFamily: fonts.uiMedium, fontSize: 15, color: 'rgba(255,255,255,0.88)',
                                marginTop: 12, textAlign: 'center', maxWidth: 280,
                            }}>
                                Os melhores descontos da sua cidade, no seu bolso.
                            </Text>
                        </View>
                    </LinearGradient>
                </View>

                <View style={{
                    flex: 1, backgroundColor: palette.bg,
                    borderTopLeftRadius: 28, borderTopRightRadius: 28,
                    marginTop: -28, paddingHorizontal: 24, paddingTop: 32,
                    paddingBottom: insets.bottom + 24,
                }}>
                    <Text style={{
                        fontFamily: fonts.display, fontSize: 24, color: palette.ink,
                        letterSpacing: -0.5, marginBottom: 8,
                    }}>Entre ou crie sua conta</Text>
                    <Text style={{
                        fontFamily: fonts.ui, fontSize: 14, color: palette.inkMuted,
                        marginBottom: 28,
                    }}>
                        Acesse cupons exclusivos, salve favoritas e acompanhe seu nível.
                    </Text>

                    <Pressable
                        onPress={() => setStep('email')}
                        style={({ pressed }) => ({
                            backgroundColor: accent, borderRadius: 16,
                            paddingVertical: 16, alignItems: 'center', marginBottom: 12,
                            opacity: pressed ? 0.85 : 1,
                            shadowColor: accent, shadowOpacity: 0.3, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6,
                        })}
                    >
                        <Text style={{ color: '#fff', fontFamily: fonts.uiBold, fontSize: 15 }}>
                            Já tenho uma conta
                        </Text>
                    </Pressable>

                    <Pressable
                        onPress={() => router.push('/cadastro' as any)}
                        style={({ pressed }) => ({
                            backgroundColor: palette.card, borderRadius: 16,
                            paddingVertical: 16, alignItems: 'center',
                            borderWidth: 1.5, borderColor: accent,
                            opacity: pressed ? 0.85 : 1,
                        })}
                    >
                        <Text style={{ color: accent, fontFamily: fonts.uiBold, fontSize: 15 }}>
                            Criar conta
                        </Text>
                    </Pressable>

                    <Pressable
                        onPress={() => router.replace('/(tabs)' as any)}
                        style={{ alignItems: 'center', marginTop: 20, paddingVertical: 8 }}
                    >
                        <Text style={{ color: palette.inkMuted, fontFamily: fonts.uiMedium, fontSize: 13 }}>
                            Continuar sem entrar
                        </Text>
                    </Pressable>
                </View>
            </View>
        );
    }

    // ── Email / Password ──────────────────────────────────────────────────────
    return (
        <View style={{ flex: 1, backgroundColor: palette.bg }}>
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView
                    contentContainerStyle={{ flexGrow: 1 }}
                    keyboardShouldPersistTaps="handled"
                >
                    <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 20, paddingBottom: 8 }}>
                        <Pressable
                            onPress={goBack}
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
                    </View>

                    <View style={{ paddingHorizontal: 24, paddingTop: 8, flex: 1 }}>
                        {step === 'email' ? (
                            <>
                                <Text style={{
                                    fontFamily: fonts.display, fontSize: 32, color: palette.ink,
                                    letterSpacing: -0.8, lineHeight: 36, marginBottom: 28,
                                }}>
                                    Qual o seu{'\n'}e-mail?
                                </Text>

                                <View style={{
                                    borderRadius: 16, borderWidth: 1.5, borderColor: palette.line,
                                    backgroundColor: palette.card, paddingHorizontal: 16, paddingVertical: 12,
                                }}>
                                    <Text style={{ color: accent, fontSize: 11, fontFamily: fonts.uiBold, letterSpacing: 0.4, marginBottom: 4, textTransform: 'uppercase' }}>
                                        E-mail
                                    </Text>
                                    <TextInput
                                        style={{ color: palette.ink, fontFamily: fonts.ui, fontSize: 16, padding: 0 }}
                                        placeholder="seu@email.com"
                                        placeholderTextColor={palette.inkMuted}
                                        autoCapitalize="none"
                                        keyboardType="email-address"
                                        autoFocus
                                        value={email}
                                        onChangeText={setEmail}
                                        onSubmitEditing={handleContinueEmail}
                                        returnKeyType="next"
                                    />
                                </View>

                                <Text style={{
                                    color: palette.inkMuted, fontFamily: fonts.ui, fontSize: 12,
                                    marginTop: 16, lineHeight: 18,
                                }}>
                                    Vamos enviar avisos de cupons expirando e novidades neste e-mail.
                                </Text>
                            </>
                        ) : (
                            <>
                                <Text style={{
                                    fontFamily: fonts.display, fontSize: 32, color: palette.ink,
                                    letterSpacing: -0.8, lineHeight: 36, marginBottom: 8,
                                }}>
                                    Qual é sua senha?
                                </Text>
                                <Text style={{
                                    fontFamily: fonts.uiMedium, fontSize: 14,
                                    color: palette.inkMuted, marginBottom: 28,
                                }}>{email}</Text>

                                <View style={{
                                    borderRadius: 16, borderWidth: 1.5, borderColor: palette.line,
                                    backgroundColor: palette.card, paddingHorizontal: 16, paddingVertical: 12,
                                    flexDirection: 'row', alignItems: 'center',
                                }}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={{ color: accent, fontSize: 11, fontFamily: fonts.uiBold, letterSpacing: 0.4, marginBottom: 4, textTransform: 'uppercase' }}>
                                            Senha
                                        </Text>
                                        <TextInput
                                            style={{ color: palette.ink, fontFamily: fonts.ui, fontSize: 16, padding: 0 }}
                                            placeholder="Digite sua senha"
                                            placeholderTextColor={palette.inkMuted}
                                            secureTextEntry={!showPassword}
                                            autoFocus
                                            value={password}
                                            onChangeText={setPassword}
                                            onSubmitEditing={handleLogin}
                                            returnKeyType="done"
                                        />
                                    </View>
                                    <Pressable onPress={() => setShowPassword(p => !p)} style={{ paddingLeft: 8 }}>
                                        <Ic.Eye size={20} color={palette.inkMuted} />
                                    </Pressable>
                                </View>

                                <Pressable style={{ marginTop: 12, alignSelf: 'flex-start' }}>
                                    <Text style={{ color: accent, fontFamily: fonts.uiBold, fontSize: 13 }}>
                                        Esqueci minha senha
                                    </Text>
                                </Pressable>
                            </>
                        )}
                    </View>
                </ScrollView>

                <View style={{
                    paddingHorizontal: 24, paddingTop: 16,
                    paddingBottom: insets.bottom + 16,
                    borderTopWidth: 1, borderTopColor: palette.line + '55',
                }}>
                    <Pressable
                        onPress={step === 'email' ? handleContinueEmail : handleLogin}
                        disabled={loading}
                        style={({ pressed }) => ({
                            backgroundColor: loading ? accent + '99' : accent,
                            borderRadius: 16, paddingVertical: 16, alignItems: 'center',
                            opacity: pressed ? 0.85 : 1,
                            shadowColor: accent, shadowOpacity: 0.3, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6,
                        })}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={{ color: '#fff', fontFamily: fonts.uiBold, fontSize: 15 }}>
                                {step === 'email' ? 'Continuar' : 'Entrar'}
                            </Text>
                        )}
                    </Pressable>
                </View>
            </KeyboardAvoidingView>
        </View>
    );
}

const StyleSheetAbs = {
    position: 'absolute' as const,
    left: 0, right: 0, top: 0, bottom: 0,
};
