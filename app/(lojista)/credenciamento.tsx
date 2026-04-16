import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert, StyleSheet, ScrollView, Image } from 'react-native';
import { supabase } from '@/lib/supabase';
import AnimatedHeaderLayout from '../../components/AnimatedHeaderLayout';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';

// Mask CNPJ
function formatandoCNPJ(v: string) {
    v = v.replace(/\D/g, "");
    v = v.replace(/^(\d{2})(\d)/, "$1.$2");
    v = v.replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3");
    v = v.replace(/\.(\d{3})(\d)/, ".$1/$2");
    v = v.replace(/(\d{4})(\d)/, "$1-$2");
    return v;
}

export default function CredenciamentoScreen() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [storeData, setStoreData] = useState<any>(null);

    const [form, setForm] = useState({
        cnpj: '',
    });
    const [documentoUri, setDocumentoUri] = useState<string | null>(null);

    useEffect(() => {
        carregarLoja();
    }, []);

    async function carregarLoja() {
        setLoading(true);
        try {
            const { data: { user } } = await supabase.auth.getUser();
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
                if (store.cnpj) setForm({ cnpj: store.cnpj });
            } else {
                Alert.alert('Aviso', 'Loja não encontrada. Crie sua loja primeiro.');
                router.back();
            }
        } catch (err: any) {
            Alert.alert('Erro', err.message);
        } finally {
            setLoading(false);
        }
    }

    const pickDocumento = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Aviso', 'Precisamos de acesso à galeria para selecionar uma imagem.');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [4, 3], // Document typically rectangular
            quality: 0.8,
        });

        if (!result.canceled && result.assets[0]) {
            setDocumentoUri(result.assets[0].uri);
        }
    };

    const handleSave = async () => {
        if (!storeData?.id) return;
        
        const cleanCnpj = form.cnpj.replace(/\D/g, '');
        if (cleanCnpj.length !== 14) {
            Alert.alert('Atenção', 'Informe um CNPJ válido (14 dígitos).');
            return;
        }

        if (!documentoUri && !storeData.documento_url) {
            Alert.alert('Atenção', 'É obrigatório enviar uma foto do documento (RG ou CNH) com o seu rosto.');
            return;
        }

        setSaving(true);
        try {
            let uploadedDocUrl = storeData.documento_url;

            if (documentoUri) {
                const ext = documentoUri.split('.').pop() || 'png';
                const fileName = `verificacoes/${storeData.id}_${Date.now()}.${ext}`;
                const base64 = await FileSystem.readAsStringAsync(documentoUri, { encoding: 'base64' });

                // Fazer upload para o bucket lojista-documentos (necessário criar no painel do Supabase)
                const { data: uploadData, error: uploadError } = await supabase.storage
                    .from('lojista-documentos')
                    .upload(fileName, decode(base64), { contentType: `image/${ext}` });

                if (uploadError) {
                    throw new Error('Falha ao enviar documento. Você criou o bucket "lojista-documentos" e configurou as políticas? Detalhes: ' + uploadError.message);
                } else if (uploadData) {
                    const { data: urlData } = supabase.storage
                        .from('lojista-documentos')
                        .getPublicUrl(uploadData.path);
                    uploadedDocUrl = urlData.publicUrl;
                }
            }

            const { error } = await supabase.from('stores').update({
                cnpj: form.cnpj,
                documento_url: uploadedDocUrl,
                status_verificacao: 'em_analise' // muda para em análise!
            }).eq('id', storeData.id);

            if (error) throw error;

            Alert.alert('Sucesso', 'Sua documentação foi enviada e está Em Análise! Aguarde a aprovação interna para criar cupons.', [
                { text: 'OK', onPress: () => router.back() }
            ]);
            
        } catch (error: any) {
            Alert.alert('Erro ao enviar', error.message);
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', backgroundColor: '#f8fafc' }}>
                <ActivityIndicator size="large" color="#0d9488" />
            </View>
        );
    }

    const { status_verificacao, documento_url } = storeData || {};

    const isAprovado = status_verificacao === 'aprovada';
    const isEmAnalise = status_verificacao === 'em_analise';
    const isRejeitada = status_verificacao === 'rejeitada';

    return (
        <AnimatedHeaderLayout
            title="Credenciamento"
            rightComponent={
                <TouchableOpacity onPress={() => router.back()}>
                    <FontAwesome name="times" size={24} color="#ffffff" />
                </TouchableOpacity>
            }
        >
            <ScrollView style={{ paddingHorizontal: 20, paddingTop: 16 }}>
                <View style={s.card}>
                    <Text style={s.title}>Verificação da Loja</Text>
                    <Text style={s.subtitle}>
                        Para garantir a segurança da plataforma, precisamos validar alguns dados antes de liberar a criação de cupons.
                    </Text>

                    {isAprovado ? (
                        <View style={s.statusBoxWarning}>
                            <FontAwesome name="check-circle" size={24} color="#10b981" />
                            <Text style={[s.statusBoxText, { color: '#047857' }]}>Tudo certo! Sua loja foi aprovada pelo nosso time!</Text>
                        </View>
                    ) : isEmAnalise ? (
                        <View style={s.statusBoxPending}>
                            <FontAwesome name="clock-o" size={24} color="#f59e0b" />
                            <Text style={[s.statusBoxText, { color: '#b45309' }]}>Sua documentação está em análise. Fique de olho, em breve você terá uma resposta.</Text>
                        </View>
                    ) : (
                        <>
                            {isRejeitada && (
                                <View style={s.statusBoxError}>
                                    <FontAwesome name="times-circle" size={24} color="#ef4444" />
                                    <Text style={[s.statusBoxText, { color: '#b91c1c' }]}>Seu último envio foi rejeitado. Por favor, envie documentos mais nítidos ou corrija os dados abaixo.</Text>
                                </View>
                            )}

                            <Text style={s.label}>1. Informação Oficial (CNPJ) *</Text>
                            <TextInput
                                style={s.input}
                                placeholder="00.000.000/0000-00"
                                placeholderTextColor="#9ca3af"
                                keyboardType="numeric"
                                maxLength={18}
                                value={form.cnpj}
                                onChangeText={t => setForm({ ...form, cnpj: formatandoCNPJ(t) })}
                            />

                            <Text style={s.label}>2. Foto do Rosto + CNH/RG *</Text>
                            <Text style={{ fontSize: 13, color: '#6b7280', marginBottom: 12 }}>
                                Pegue seu documento oficial, segure ao lado do seu rosto e tire uma foto nítida. 
                                Nós os usamos apenas para validação legal.
                            </Text>

                            <TouchableOpacity style={s.uploadBox} onPress={pickDocumento}>
                                {documentoUri || documento_url ? (
                                    <Image source={{ uri: documentoUri || documento_url }} style={s.uploadedImage} />
                                ) : (
                                    <>
                                        <FontAwesome name="camera" size={32} color="#0d9488" />
                                        <Text style={s.uploadText}>Tirar ou Anexar Foto</Text>
                                    </>
                                )}
                            </TouchableOpacity>

                            <TouchableOpacity 
                                style={[s.saveBtn, saving && { opacity: 0.7 }]} 
                                onPress={handleSave} 
                                disabled={saving}
                            >
                                <LinearGradient colors={['#0d9488', '#0f766e'] as any} start={{x: 0, y: 0}} end={{x: 1, y: 0}} style={s.saveGradient}>
                                    {saving ? <ActivityIndicator color="#fff" /> : <Text style={s.saveText}>Enviar para Análise</Text>}
                                </LinearGradient>
                            </TouchableOpacity>
                        </>
                    )}

                </View>
            </ScrollView>
        </AnimatedHeaderLayout>
    );
}

const s = StyleSheet.create({
    card: {
        backgroundColor: '#fff',
        borderRadius: 20,
        padding: 24,
        elevation: 4,
        shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10,
        marginBottom: 30,
    },
    title: {
        fontSize: 22, fontWeight: '800', color: '#1f2937', marginBottom: 8
    },
    subtitle: {
        fontSize: 14, color: '#6b7280', marginBottom: 20, lineHeight: 20
    },
    label: {
        fontSize: 14, fontWeight: '700', color: '#374151', marginBottom: 8,
    },
    input: {
        backgroundColor: '#f8fafc',
        borderWidth: 1.5, borderColor: '#e2e8f0', borderRadius: 14,
        paddingHorizontal: 16, paddingVertical: 14,
        fontSize: 15, color: '#1f2937', fontWeight: '500',
        marginBottom: 20,
    },
    uploadBox: {
        height: 140,
        backgroundColor: '#f0fdfa',
        borderWidth: 2, borderColor: '#ccfbf1', borderStyle: 'dashed',
        borderRadius: 14,
        justifyContent: 'center', alignItems: 'center',
        marginBottom: 20,
        overflow: 'hidden'
    },
    uploadText: {
        fontSize: 14, color: '#0d9488', marginTop: 10, fontWeight: '600'
    },
    uploadedImage: {
        width: '100%', height: '100%', resizeMode: 'cover'
    },
    saveBtn: {
        marginTop: 10, borderRadius: 16, overflow: 'hidden', elevation: 4,
    },
    saveGradient: {
        paddingVertical: 18, alignItems: 'center', justifyContent: 'center'
    },
    saveText: {
        color: '#fff', fontSize: 16, fontWeight: '800'
    },
    statusBoxPending: {
        flexDirection: 'row', backgroundColor: '#fef3c7', padding: 16, borderRadius: 12, alignItems: 'center', marginBottom: 20
    },
    statusBoxWarning: {
        flexDirection: 'row', backgroundColor: '#d1fae5', padding: 16, borderRadius: 12, alignItems: 'center', marginBottom: 20
    },
    statusBoxError: {
        flexDirection: 'row', backgroundColor: '#fee2e2', padding: 16, borderRadius: 12, alignItems: 'center', marginBottom: 20
    },
    statusBoxText: {
        flex: 1, marginLeft: 12, fontSize: 14, fontWeight: '600', lineHeight: 20
    }
});
