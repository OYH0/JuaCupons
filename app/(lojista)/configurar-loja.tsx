import React, { useState, useEffect } from 'react';
import {
    View, Text, TextInput, Pressable, ActivityIndicator, ScrollView, Image,
    KeyboardAvoidingView, Platform,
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
import { Ic, Chevron, Pill, useDialog } from '@/components/design';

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
    'Outros',
];

export default function ConfigurarLojaScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    const dialog = useDialog();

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
                dialog.show('Erro', err.message);
            } finally {
                setLoading(false);
            }
        }
        loadStore();
    }, []);

    const pickImage = async (kind: 'logo' | 'banner') => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            dialog.show('Aviso', 'Precisamos de acesso à galeria para selecionar uma imagem.');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: kind === 'logo' ? [1, 1] : [16, 9],
            quality: 0.8,
        });

        if (!result.canceled && result.assets[0]) {
            if (kind === 'logo') setLogoUri(result.assets[0].uri);
            else setBannerUri(result.assets[0].uri);
        }
    };

    const handleSave = async () => {
        if (!form.nome.trim()) {
            dialog.show('Atenção', 'O nome da loja é obrigatório.');
            return;
        }

        setSaving(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            const user = session?.user;
            if (!user) {
                dialog.show('Sessão expirada', 'Faça login novamente para continuar.');
                router.replace('/login' as any);
                return;
            }

            const cleanCnpj = form.cnpj.replace(/\D/g, '');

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

            dialog.show('Sucesso', 'Configurações da loja salvas com sucesso!', [
                { text: 'OK', onPress: () => router.back() },
            ]);
        } catch (error: any) {
            dialog.show('Erro ao salvar', error.message);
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

    const labelStyle = {
        color: accent, fontSize: 11, fontFamily: fonts.uiBold,
        letterSpacing: 0.4, marginBottom: 8, textTransform: 'uppercase' as const,
    };
    const inputStyle = {
        backgroundColor: palette.card,
        borderWidth: 1, borderColor: palette.line, borderRadius: 14,
        paddingHorizontal: 16, paddingVertical: 14,
        fontSize: 15, color: palette.ink, fontFamily: fonts.uiSemiBold,
        marginBottom: 18,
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
                    }}>Dados da loja</Text>
                </View>
            </View>

            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView
                    contentContainerStyle={{ paddingBottom: 120 }}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Banner picker */}
                    <Pressable
                        onPress={() => pickImage('banner')}
                        style={({ pressed }) => ({
                            height: 160,
                            marginHorizontal: 20, marginTop: 16,
                            borderRadius: 18,
                            overflow: 'hidden',
                            backgroundColor: dark ? 'rgba(255,255,255,0.04)' : accent + '10',
                            borderWidth: 2, borderColor: accent + '44',
                            borderStyle: 'dashed',
                            opacity: pressed ? 0.85 : 1,
                        })}
                    >
                        {bannerUri || existingBannerUrl ? (
                            <>
                                <Image
                                    source={{ uri: bannerUri || resolveStorageUrl(existingBannerUrl)! }}
                                    style={{ width: '100%', height: '100%' }}
                                />
                                <View style={{
                                    position: 'absolute', bottom: 10, right: 10,
                                    width: 34, height: 34, borderRadius: 12,
                                    backgroundColor: accent,
                                    justifyContent: 'center', alignItems: 'center',
                                    borderWidth: 2, borderColor: '#fff',
                                }}>
                                    <Ic.Edit size={14} color="#fff" />
                                </View>
                            </>
                        ) : (
                            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                                <Ic.Camera size={26} color={accent} />
                                <Text style={{
                                    marginTop: 6, fontSize: 12, color: accent,
                                    fontFamily: fonts.uiBold,
                                }}>Adicionar banner (16:9)</Text>
                            </View>
                        )}
                    </Pressable>

                    {/* Logo picker — overlapping banner */}
                    <View style={{ alignItems: 'center', marginTop: -45, marginBottom: 16 }}>
                        {logoUri || existingLogoUrl ? (
                            <View style={{
                                width: 100, height: 100, borderRadius: 28,
                                position: 'relative',
                                shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
                                shadowOpacity: 0.15, shadowRadius: 8, elevation: 6,
                            }}>
                                <Image
                                    source={{ uri: logoUri || resolveStorageUrl(existingLogoUrl)! }}
                                    style={{
                                        width: 100, height: 100, borderRadius: 28,
                                        backgroundColor: palette.card,
                                        borderWidth: 3, borderColor: palette.bg,
                                    }}
                                />
                                <Pressable
                                    onPress={() => pickImage('logo')}
                                    style={({ pressed }) => ({
                                        position: 'absolute', bottom: -2, right: -2,
                                        width: 32, height: 32, borderRadius: 12,
                                        backgroundColor: accent,
                                        justifyContent: 'center', alignItems: 'center',
                                        borderWidth: 2, borderColor: palette.bg,
                                        opacity: pressed ? 0.85 : 1,
                                    })}
                                >
                                    <Ic.Edit size={14} color="#fff" />
                                </Pressable>
                            </View>
                        ) : (
                            <Pressable
                                onPress={() => pickImage('logo')}
                                style={({ pressed }) => ({
                                    width: 100, height: 100, borderRadius: 28,
                                    backgroundColor: palette.card,
                                    borderWidth: 2, borderColor: accent + '55', borderStyle: 'dashed',
                                    justifyContent: 'center', alignItems: 'center',
                                    opacity: pressed ? 0.85 : 1,
                                })}
                            >
                                <Ic.Camera size={28} color={accent} />
                                <Text style={{
                                    fontSize: 11, color: accent, marginTop: 4,
                                    fontFamily: fonts.uiBold,
                                }}>Logo</Text>
                            </Pressable>
                        )}
                    </View>

                    <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
                        <Text style={labelStyle}>Nome da loja *</Text>
                        <TextInput
                            style={inputStyle}
                            placeholder="Ex: Mercadinho São José"
                            placeholderTextColor={palette.inkMuted}
                            value={form.nome}
                            onChangeText={t => setForm({ ...form, nome: t })}
                        />

                        <Text style={labelStyle}>CNPJ</Text>
                        <TextInput
                            style={inputStyle}
                            placeholder="00.000.000/0000-00"
                            placeholderTextColor={palette.inkMuted}
                            keyboardType="numeric"
                            maxLength={18}
                            value={form.cnpj}
                            onChangeText={t => setForm({ ...form, cnpj: formatCNPJ(t) })}
                        />

                        <Text style={labelStyle}>Categoria comercial</Text>
                        <ScrollView
                            horizontal showsHorizontalScrollIndicator={false}
                            contentContainerStyle={{ gap: 8, paddingBottom: 18 }}
                        >
                            {CATEGORIAS_LOJA.map(cat => (
                                <Pill
                                    key={cat}
                                    active={form.categoria === cat}
                                    onPress={() => setForm(f => ({ ...f, categoria: cat }))}
                                >
                                    {cat}
                                </Pill>
                            ))}
                        </ScrollView>

                        <Text style={labelStyle}>Endereço completo</Text>
                        <TextInput
                            style={[inputStyle, { height: 90, textAlignVertical: 'top' }]}
                            placeholder="Rua, número, bairro, cidade"
                            placeholderTextColor={palette.inkMuted}
                            multiline
                            value={form.endereco}
                            onChangeText={t => setForm({ ...form, endereco: t })}
                        />
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>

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
                            }}>Salvar alterações</Text>}
                    </LinearGradient>
                </Pressable>
            </View>
        </View>
    );
}
