import React, { useEffect, useState } from 'react';
import {
    View, Text, TextInput, Pressable, ActivityIndicator,
    KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import { Session } from '@supabase/supabase-js';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { Chevron, Ic, useDialog } from '@/components/design';

export default function EditarPerfilScreen() {
    const [session, setSession] = useState<Session | null>(null);
    const [nome, setNome] = useState('');
    const [cpf, setCpf] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    const dialog = useDialog();

    useEffect(() => {
        async function loadProfile() {
            try {
                const { data: { session } } = await supabase.auth.getSession();
                if (!session) {
                    router.replace('/login' as any);
                    return;
                }
                setSession(session);

                const { data, error } = await supabase
                    .from('profiles')
                    .select('nome, cpf')
                    .eq('id', session.user.id)
                    .single();

                if (error && error.code !== 'PGRST116') throw error;
                if (data?.nome) setNome(data.nome);
                if (data?.cpf) setCpf(data.cpf);
            } catch (e: any) {
                dialog.show('Erro', e?.message || 'Falha ao carregar perfil.');
            } finally {
                setLoading(false);
            }
        }
        loadProfile();
    }, []);

    const handleSave = async () => {
        if (!session || !nome.trim()) return;
        setSaving(true);
        try {
            const { error } = await supabase
                .from('profiles')
                .update({ nome: nome.trim() })
                .eq('id', session.user.id);
            if (error) throw error;
            dialog.show('Sucesso', 'Seu perfil foi atualizado.', [
                { text: 'OK', onPress: () => router.back() },
            ]);
        } catch (err: any) {
            dialog.show('Erro', err?.message || 'Não foi possível atualizar.');
        } finally {
            setSaving(false);
        }
    };

    const labelStyle = {
        color: accent, fontSize: 11, fontFamily: fonts.uiBold,
        letterSpacing: 0.4, marginBottom: 8, marginTop: 18, textTransform: 'uppercase' as const,
    };
    const fieldStyle = {
        backgroundColor: palette.card,
        borderRadius: 14,
        borderWidth: 1, borderColor: palette.line,
        paddingHorizontal: 16, paddingVertical: 14,
    };
    const formattedCpf = cpf
        ? cpf.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4')
        : '';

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
                    }}>Meus dados</Text>
                </View>
            </View>

            {loading ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" color={accent} />
                </View>
            ) : (
                <KeyboardAvoidingView
                    style={{ flex: 1 }}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <ScrollView
                        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40 }}
                        keyboardShouldPersistTaps="handled"
                    >
                        {/* Avatar/identidade */}
                        <View style={{
                            alignItems: 'center', paddingVertical: 24, marginBottom: 8,
                        }}>
                            <View style={{
                                width: 80, height: 80, borderRadius: 24,
                                backgroundColor: accent,
                                alignItems: 'center', justifyContent: 'center',
                                shadowColor: accent, shadowOpacity: 0.3, shadowRadius: 16,
                                shadowOffset: { width: 0, height: 6 }, elevation: 6,
                            }}>
                                <Ic.User size={36} color="#fff" />
                            </View>
                        </View>

                        <Text style={labelStyle}>Nome completo</Text>
                        <View style={fieldStyle}>
                            <TextInput
                                value={nome}
                                onChangeText={setNome}
                                placeholder="Ex: João da Silva"
                                placeholderTextColor={palette.inkMuted}
                                style={{
                                    color: palette.ink, fontFamily: fonts.uiSemiBold,
                                    fontSize: 16, padding: 0,
                                }}
                                autoCapitalize="words"
                            />
                        </View>

                        <Text style={labelStyle}>CPF</Text>
                        <View style={[fieldStyle, {
                            backgroundColor: dark ? 'rgba(255,255,255,0.04)' : tokens.cream,
                        }]}>
                            <Text style={{
                                color: palette.inkMuted, fontFamily: fonts.ui, fontSize: 16,
                            }}>{formattedCpf || '—'}</Text>
                        </View>

                        <Text style={labelStyle}>Email</Text>
                        <View style={[fieldStyle, {
                            backgroundColor: dark ? 'rgba(255,255,255,0.04)' : tokens.cream,
                        }]}>
                            <Text style={{
                                color: palette.inkMuted, fontFamily: fonts.ui, fontSize: 16,
                            }}>{session?.user?.email}</Text>
                        </View>

                        <Text style={{
                            color: palette.inkMuted, fontSize: 12, marginTop: 20, lineHeight: 18,
                            fontFamily: fonts.ui,
                        }}>
                            Para alterar sua senha ou email, contate o suporte em suporte@juacupons.com.
                        </Text>

                        <Pressable
                            onPress={handleSave}
                            disabled={saving || !nome.trim()}
                            style={({ pressed }) => ({
                                backgroundColor: !nome.trim() ? palette.line : accent,
                                borderRadius: 16,
                                paddingVertical: 16,
                                alignItems: 'center', justifyContent: 'center',
                                marginTop: 28,
                                opacity: pressed ? 0.85 : 1,
                                shadowColor: accent,
                                shadowOpacity: !nome.trim() ? 0 : 0.3,
                                shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6,
                            })}
                        >
                            {saving ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <Text style={{
                                    color: '#fff', fontFamily: fonts.uiBold, fontSize: 15,
                                    letterSpacing: 0.2,
                                }}>Salvar alterações</Text>
                            )}
                        </Pressable>
                    </ScrollView>
                </KeyboardAvoidingView>
            )}
        </View>
    );
}
