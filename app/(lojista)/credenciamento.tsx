import React, { useState, useEffect } from 'react';
import {
    View, Text, Pressable, ActivityIndicator, Image, ScrollView,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { supabase, resolveStorageUrl } from '@/lib/supabase';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { uploadImage } from '@/lib/imageUpload';
import { formatCNPJ } from '@/lib/formatters';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { Ic, Chevron, useDialog } from '@/components/design';

export default function CredenciamentoScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    const dialog = useDialog();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [storeData, setStoreData] = useState<any>(null);
    const [documentoUri, setDocumentoUri] = useState<string | null>(null);

    useEffect(() => {
        carregarLoja();
    }, []);

    async function carregarLoja() {
        setLoading(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            const user = session?.user;
            if (!user) return;

            const { data: store, error } = await supabase
                .from('stores')
                .select('*')
                .eq('id_lojista', user.id)
                .limit(1)
                .maybeSingle();

            if (error) throw error;

            if (store) {
                setStoreData(store);
            } else {
                dialog.show('Aviso', 'Loja não encontrada. Crie sua loja primeiro.');
                router.back();
            }
        } catch (err: any) {
            dialog.show('Erro', err.message);
        } finally {
            setLoading(false);
        }
    }

    const pickDocumento = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            dialog.show('Aviso', 'Precisamos de acesso à galeria para selecionar uma imagem.');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.8,
        });

        if (!result.canceled && result.assets[0]) {
            setDocumentoUri(result.assets[0].uri);
        }
    };

    const handleSave = async () => {
        if (!storeData?.id) return;

        if (!documentoUri && !storeData.documento_url) {
            dialog.show('Atenção', 'É obrigatório enviar uma foto do documento (RG ou CNH) com o seu rosto.');
            return;
        }

        setSaving(true);
        try {
            let uploadedDocUrl = storeData.documento_url;

            if (documentoUri) {
                try {
                    uploadedDocUrl = await uploadImage({
                        uri: documentoUri,
                        bucket: 'lojista-documentos',
                        path: `verificacoes/${storeData.id}_${Date.now()}`,
                    });
                } catch (err: any) {
                    throw new Error('Falha ao enviar documento: ' + (err?.message || 'erro desconhecido'));
                }
            }

            const { error } = await supabase.from('stores').update({
                documento_url: uploadedDocUrl,
                status_verificacao: 'em_analise',
            }).eq('id', storeData.id);

            if (error) throw error;

            dialog.show(
                'Sucesso',
                'Sua documentação foi enviada e está em análise! Aguarde a aprovação interna para criar cupons.',
                [{ text: 'OK', onPress: () => router.back() }]
            );
        } catch (error: any) {
            dialog.show('Erro ao enviar', error.message);
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', backgroundColor: palette.bg }}>
                <ActivityIndicator size="large" color={accent} />
            </View>
        );
    }

    const { status_verificacao, documento_url } = storeData || {};
    const isAprovado = status_verificacao === 'aprovada';
    const isEmAnalise = status_verificacao === 'em_analise';
    const isRejeitada = status_verificacao === 'rejeitada';
    const canSubmit = !isAprovado && !isEmAnalise;

    const labelStyle = {
        color: accent, fontSize: 11, fontFamily: fonts.uiBold,
        letterSpacing: 0.4, marginBottom: 8, textTransform: 'uppercase' as const,
    };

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
                    }}>Credenciamento</Text>
                </View>
            </View>

            <ScrollView
                contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 120 }}
                keyboardShouldPersistTaps="handled"
            >
                <Text style={{
                    fontFamily: fonts.display, fontSize: 22, color: palette.ink,
                    letterSpacing: -0.4, marginBottom: 8,
                }}>Verificação da loja</Text>
                <Text style={{
                    fontSize: 13, color: palette.inkMuted, marginBottom: 24,
                    lineHeight: 20, fontFamily: fonts.ui,
                }}>
                    Para garantir a segurança da plataforma, precisamos validar alguns dados antes de liberar a criação de cupons.
                </Text>

                {isAprovado ? (
                    <StatusBox
                        kind="success"
                        Icon={Ic.Check}
                        text="Tudo certo! Sua loja foi aprovada pelo nosso time."
                    />
                ) : isEmAnalise ? (
                    <StatusBox
                        kind="pending"
                        Icon={Ic.Bell}
                        text="Sua documentação está em análise. Em breve você terá uma resposta."
                    />
                ) : (
                    <>
                        {isRejeitada && (
                            <StatusBox
                                kind="error"
                                Icon={Ic.Close}
                                text="Seu último envio foi rejeitado. Envie documentos mais nítidos ou corrija os dados abaixo."
                            />
                        )}

                        {storeData?.cnpj ? (
                            <>
                                <Text style={labelStyle}>1. Informação oficial (CNPJ)</Text>
                                <View style={{
                                    flexDirection: 'row', alignItems: 'center', gap: 10,
                                    backgroundColor: tokens.emerald + '15',
                                    borderWidth: 1, borderColor: tokens.emerald + '44',
                                    borderRadius: 14,
                                    paddingHorizontal: 16, paddingVertical: 14,
                                    marginBottom: 20,
                                }}>
                                    <Ic.Store size={16} color={tokens.emerald} />
                                    <Text style={{
                                        fontSize: 15, color: tokens.emeraldDeep,
                                        fontFamily: fonts.uiBold,
                                    }}>{formatCNPJ(storeData.cnpj)}</Text>
                                </View>
                            </>
                        ) : null}

                        <Text style={labelStyle}>
                            {storeData?.cnpj ? '2' : '1'}. Foto do rosto + CNH/RG *
                        </Text>
                        <Text style={{
                            fontSize: 12, color: palette.inkMuted, marginBottom: 12,
                            lineHeight: 18, fontFamily: fonts.ui,
                        }}>
                            Pegue seu documento oficial, segure ao lado do rosto e tire uma foto nítida. Usamos apenas para validação legal.
                        </Text>

                        <Pressable
                            onPress={pickDocumento}
                            style={({ pressed }) => ({
                                height: 160,
                                backgroundColor: dark ? 'rgba(255,255,255,0.04)' : accent + '0F',
                                borderWidth: 2, borderColor: accent + '55',
                                borderStyle: 'dashed',
                                borderRadius: 16,
                                justifyContent: 'center', alignItems: 'center',
                                marginBottom: 20,
                                overflow: 'hidden',
                                opacity: pressed ? 0.85 : 1,
                            })}
                        >
                            {documentoUri || documento_url ? (
                                <Image
                                    source={{ uri: documentoUri || resolveStorageUrl(documento_url) }}
                                    style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
                                />
                            ) : (
                                <>
                                    <Ic.Camera size={32} color={accent} />
                                    <Text style={{
                                        fontSize: 13, color: accent, marginTop: 10,
                                        fontFamily: fonts.uiSemiBold,
                                    }}>Tirar ou anexar foto</Text>
                                </>
                            )}
                        </Pressable>
                    </>
                )}
            </ScrollView>

            {canSubmit && (
                <View style={{
                    position: 'absolute', bottom: 0, left: 0, right: 0,
                    paddingHorizontal: 20, paddingBottom: insets.bottom + 16, paddingTop: 12,
                    backgroundColor: palette.bg,
                    borderTopWidth: 1, borderTopColor: palette.line + '33',
                }}>
                    <Pressable
                        onPress={handleSave}
                        disabled={saving}
                        style={({ pressed }) => ({
                            borderRadius: 16, overflow: 'hidden',
                            opacity: pressed || saving ? 0.85 : 1,
                            shadowColor: accent, shadowOpacity: 0.3,
                            shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6,
                        })}
                    >
                        <LinearGradient
                            colors={[accent, accent + 'cc']}
                            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                            style={{ paddingVertical: 16, alignItems: 'center', justifyContent: 'center' }}
                        >
                            {saving
                                ? <ActivityIndicator color="#fff" />
                                : <Text style={{
                                    color: '#fff', fontSize: 15, fontFamily: fonts.uiBold,
                                    letterSpacing: 0.2,
                                }}>Enviar para análise</Text>}
                        </LinearGradient>
                    </Pressable>
                </View>
            )}
        </View>
    );
}

function StatusBox({ kind, Icon, text }: {
    kind: 'success' | 'pending' | 'error';
    Icon: (typeof Ic)[keyof typeof Ic];
    text: string;
}) {
    const { tokens, fonts } = useDesignTheme();
    const config = {
        success: { bg: tokens.emerald + '22', fg: tokens.emeraldDeep, icon: tokens.emerald },
        pending: { bg: tokens.amber + '22', fg: tokens.amberDeep, icon: tokens.amber },
        error: { bg: tokens.rose + '22', fg: tokens.roseDeep, icon: tokens.rose },
    }[kind];

    return (
        <View style={{
            flexDirection: 'row',
            backgroundColor: config.bg,
            padding: 14, borderRadius: 14,
            alignItems: 'center', marginBottom: 20, gap: 12,
        }}>
            <Icon size={22} color={config.icon} />
            <Text style={{
                flex: 1, fontSize: 13, color: config.fg,
                fontFamily: fonts.uiSemiBold, lineHeight: 18,
            }}>{text}</Text>
        </View>
    );
}
