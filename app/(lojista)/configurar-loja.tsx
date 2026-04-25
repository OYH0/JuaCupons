import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert, StyleSheet, ScrollView, Image } from 'react-native';
import { supabase, resolveStorageUrl } from '@/lib/supabase';
import AnimatedHeaderLayout from '../../components/AnimatedHeaderLayout';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { uploadImage } from '@/lib/imageUpload';
import { formatCNPJ } from '@/lib/formatters';

const CATEGORIAS_LOJA = [
    'Alimentação',
    'Moda e Vestuário',
    'Beleza e Cosméticos',
    'Mercado e Conveniência',
    'Farmácia e Saúde',
    'Serviços',
    'Tecnologia',
    'Pet Shop',
    'Casa e Decoração',
    'Automotivo',
    'Outros'
];

export default function ConfigurarLojaScreen() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [storeId, setStoreId] = useState<string | null>(null);

    const [form, setForm] = useState({
        nome: '',
        cnpj: '',
        categoria: '',
        endereco: '',
    });
    const [logoUri, setLogoUri] = useState<string | null>(null);
    const [existingLogoUrl, setExistingLogoUrl] = useState<string | null>(null);
    const [bannerUri, setBannerUri] = useState<string | null>(null);
    const [existingBannerUrl, setExistingBannerUrl] = useState<string | null>(null);

    useEffect(() => {
        async function loadStore() {
            try {
                const { data: { session } } = await supabase.auth.getSession();
                const user = session?.user;
                if (!user) {
                    router.replace('/login' as any);
                    return;
                }

                const { data: storeData, error } = await supabase
                    .from('stores')
                    .select('id, nome, categoria, endereco, cnpj, logo_url, banner_url')
                    .eq('id_lojista', user.id)
                    .limit(1)
                    .maybeSingle();

                if (error) throw error;
                if (storeData) {
                    setStoreId(storeData.id);
                    setForm({
                        nome: storeData.nome || '',
                        cnpj: storeData.cnpj ? formatCNPJ(storeData.cnpj) : '',
                        categoria: storeData.categoria || '',
                        endereco: storeData.endereco || '',
                    });
                    setExistingLogoUrl(storeData.logo_url);
                    setExistingBannerUrl(storeData.banner_url);
                }
            } catch (err: any) {
                Alert.alert('Erro', err.message);
            } finally {
                setLoading(false);
            }
        }
        loadStore();
    }, []);

    const pickLogoImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Aviso', 'Precisamos de acesso à galeria para selecionar uma imagem.');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [1, 1], // Logo is usually square
            quality: 0.8,
        });

        if (!result.canceled && result.assets[0]) {
            setLogoUri(result.assets[0].uri);
        }
    };

    const pickBannerImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Aviso', 'Precisamos de acesso à galeria para selecionar uma imagem.');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [16, 9],
            quality: 0.8,
        });

        if (!result.canceled && result.assets[0]) {
            setBannerUri(result.assets[0].uri);
        }
    };

    const handleSave = async () => {
        if (!form.nome.trim()) {
            Alert.alert('Atenção', 'O nome da loja é obrigatório.');
            return;
        }

        setSaving(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            const user = session?.user;
            if (!user) {
                Alert.alert('Sessão expirada', 'Faça login novamente para continuar.');
                router.replace('/login' as any);
                return;
            }

            const cleanCnpj = form.cnpj.replace(/\D/g, '');

            // Garante que a loja existe — cria via RPC SECURITY DEFINER se necessário.
            let effectiveStoreId = storeId;
            if (!effectiveStoreId) {
                const { data: newStoreId, error: rpcError } = await supabase.rpc('upsert_own_store', {
                    p_nome: form.nome,
                    p_categoria: form.categoria || null,
                    p_endereco: form.endereco || null,
                    p_cnpj: cleanCnpj || null,
                });
                if (rpcError) throw rpcError;
                effectiveStoreId = newStoreId as string;
                setStoreId(effectiveStoreId);
            }

            let uploadedLogoUrl = existingLogoUrl;
            let uploadedBannerUrl = existingBannerUrl;

            if (logoUri) {
                uploadedLogoUrl = await uploadImage({
                    uri: logoUri,
                    bucket: 'store-logos',
                    path: `logos/${effectiveStoreId}_${Date.now()}`,
                });
            }

            if (bannerUri) {
                uploadedBannerUrl = await uploadImage({
                    uri: bannerUri,
                    bucket: 'store-banners',
                    path: `banners/${effectiveStoreId}_${Date.now()}`,
                });
            }

            const { error } = await supabase.from('stores').update({
                nome: form.nome,
                cnpj: cleanCnpj || null,
                categoria: form.categoria || null,
                endereco: form.endereco || null,
                logo_url: uploadedLogoUrl,
                banner_url: uploadedBannerUrl,
            }).eq('id', effectiveStoreId);

            if (error) throw error;

            Alert.alert('Sucesso', 'Configurações da loja salvas com sucesso!', [
                { text: 'OK', onPress: () => router.back() }
            ]);
        } catch (error: any) {
            Alert.alert('Erro ao salvar', error.message);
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

    return (
        <AnimatedHeaderLayout
            title="Dados da Loja"
            showHeader
            footer={
                <TouchableOpacity
                    style={[s.saveBtn, saving && { opacity: 0.7 }]}
                    onPress={handleSave}
                    disabled={saving}
                >
                    <LinearGradient colors={['#0d9488', '#0f766e'] as any} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.saveGradient}>
                        {saving ? <ActivityIndicator color="#fff" /> : <Text style={s.saveText}>Salvar Alterações</Text>}
                    </LinearGradient>
                </TouchableOpacity>
            }
        >
            <View style={{ paddingHorizontal: 20, paddingTop: 16 }}>
                <View style={s.card}>
                    {/* Banner Picker */}
                    <TouchableOpacity style={s.bannerContainer} onPress={pickBannerImage} activeOpacity={0.85}>
                        {bannerUri || existingBannerUrl ? (
                            <>
                                <Image
                                    source={{ uri: bannerUri || resolveStorageUrl(existingBannerUrl)! }}
                                    style={s.bannerImage}
                                />
                                <View style={s.bannerEditBtn}>
                                    <FontAwesome name="pencil" size={14} color="#fff" />
                                </View>
                            </>
                        ) : (
                            <View style={s.bannerPlaceholder}>
                                <FontAwesome name="image" size={26} color="#0d9488" />
                                <Text style={s.bannerHint}>Adicionar banner (16:9)</Text>
                            </View>
                        )}
                    </TouchableOpacity>

                    {/* Logo Picker */}
                    <View style={s.logoContainer}>
                        {logoUri || existingLogoUrl ? (
                            <View style={s.logoPreviewWrap}>
                                <Image
                                    source={{ uri: logoUri || resolveStorageUrl(existingLogoUrl)! }}
                                    style={s.logoImage}
                                />
                                <TouchableOpacity style={s.logoEditBtn} onPress={pickLogoImage} activeOpacity={0.8}>
                                    <FontAwesome name="pencil" size={14} color="#fff" />
                                </TouchableOpacity>
                            </View>
                        ) : (
                            <TouchableOpacity style={s.logoPlaceholder} onPress={pickLogoImage} activeOpacity={0.7}>
                                <FontAwesome name="camera" size={28} color="#0d9488" />
                                <Text style={s.logoHint}>Adicionar Logo</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    <Text style={s.label}>Nome da Loja *</Text>
                    <TextInput
                        style={s.input}
                        placeholder="Ex: Mercadinho São José"
                        placeholderTextColor="#9ca3af"
                        value={form.nome}
                        onChangeText={t => setForm({ ...form, nome: t })}
                    />

                    <Text style={s.label}>CNPJ</Text>
                    <TextInput
                        style={s.input}
                        placeholder="00.000.000/0000-00"
                        placeholderTextColor="#9ca3af"
                        keyboardType="numeric"
                        maxLength={18}
                        value={form.cnpj}
                        onChangeText={t => setForm({ ...form, cnpj: formatCNPJ(t) })}
                    />

                    <View style={{ marginBottom: 16 }}>
                        <Text style={s.label}>Categoria Comercial</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexDirection: 'row' }}>
                            {CATEGORIAS_LOJA.map(cat => (
                                <TouchableOpacity 
                                    key={cat}
                                    onPress={() => setForm(f => ({ ...f, categoria: cat }))}
                                    style={{
                                        marginRight: 8,
                                        paddingHorizontal: 16,
                                        paddingVertical: 10,
                                        borderRadius: 20,
                                        borderWidth: 1,
                                        backgroundColor: form.categoria === cat ? '#f59e0b' : '#ffffff',
                                        borderColor: form.categoria === cat ? '#d97706' : '#e2e8f0'
                                    }}
                                >
                                    <Text style={{
                                        color: form.categoria === cat ? '#ffffff' : '#475569',
                                        fontWeight: form.categoria === cat ? 'bold' : '600'
                                    }}>
                                        {cat}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>

                    <Text style={s.label}>Endereço Completo</Text>
                    <TextInput
                        style={[s.input, { height: 80, textAlignVertical: 'top' }]}
                        placeholder="Rua, Número, Bairro, Cidade"
                        placeholderTextColor="#9ca3af"
                        multiline
                        value={form.endereco}
                        onChangeText={t => setForm({ ...form, endereco: t })}
                    />

                </View>
            </View>
        </AnimatedHeaderLayout>
    );
}

const s = StyleSheet.create({
    card: {
        backgroundColor: 'transparent',
        marginBottom: 30,
    },
    bannerContainer: {
        height: 140,
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: '#f0fdfa',
        marginBottom: -40,
        borderWidth: 2, borderColor: '#ccfbf1', borderStyle: 'dashed',
    },
    bannerImage: {
        width: '100%', height: '100%',
    },
    bannerPlaceholder: {
        flex: 1, justifyContent: 'center', alignItems: 'center',
    },
    bannerHint: {
        marginTop: 6, fontSize: 12, color: '#0d9488', fontWeight: '700',
    },
    bannerEditBtn: {
        position: 'absolute', bottom: 10, right: 10,
        width: 32, height: 32, borderRadius: 16,
        backgroundColor: '#0d9488',
        justifyContent: 'center', alignItems: 'center',
        borderWidth: 2, borderColor: '#fff',
    },
    logoContainer: {
        alignItems: 'center',
        marginBottom: 24,
    },
    logoPlaceholder: {
        width: 100, height: 100, borderRadius: 50,
        backgroundColor: '#f0fdfa',
        borderWidth: 2, borderColor: '#ccfbf1', borderStyle: 'dashed',
        justifyContent: 'center', alignItems: 'center',
    },
    logoHint: {
        fontSize: 12, color: '#0d9488', marginTop: 6, fontWeight: '600'
    },
    logoPreviewWrap: {
        width: 100, height: 100, borderRadius: 50,
        position: 'relative',
        elevation: 6, shadowColor: '#000', shadowOffset: {width: 0, height: 4}, shadowOpacity: 0.15, shadowRadius: 8,
    },
    logoImage: {
        width: 100, height: 100, borderRadius: 50,
        backgroundColor: '#fff'
    },
    logoEditBtn: {
        position: 'absolute', bottom: 0, right: 0,
        width: 30, height: 30, borderRadius: 15,
        backgroundColor: '#0d9488',
        justifyContent: 'center', alignItems: 'center',
        borderWidth: 2, borderColor: '#fff'
    },
    label: {
        fontSize: 14, fontWeight: '700', color: '#374151', marginBottom: 8,
    },
    input: {
        backgroundColor: '#ffffff',
        borderWidth: 1.5, borderColor: '#e2e8f0', borderRadius: 14,
        paddingHorizontal: 16, paddingVertical: 14,
        fontSize: 15, color: '#1f2937', fontWeight: '500',
        marginBottom: 16,
    },
    saveBtn: {
        marginTop: 10, borderRadius: 16, overflow: 'hidden', elevation: 4,
    },
    saveGradient: {
        paddingVertical: 18, alignItems: 'center', justifyContent: 'center'
    },
    saveText: {
        color: '#fff', fontSize: 16, fontWeight: '800'
    }
});
