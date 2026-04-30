import React, { useState, useEffect } from 'react';
import {
    View, Text, TextInput, Pressable, ActivityIndicator, Switch,
    Platform, Image, ScrollView, KeyboardAvoidingView,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { supabase, resolveStorageUrl } from '@/lib/supabase';
import { LinearGradient } from 'expo-linear-gradient';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { uploadImage } from '@/lib/imageUpload';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { Ic, Chevron, useDialog } from '@/components/design';

export default function CriarCupomScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    const dialog = useDialog();

    const { id: editId } = useLocalSearchParams<{ id?: string }>();
    const isEditing = !!editId;
    const [loading, setLoading] = useState(false);
    const [fetchingStore, setFetchingStore] = useState(true);
    const [storeId, setStoreId] = useState<string | null>(null);
    const [storeName, setStoreName] = useState<string>('');
    const [storeStatus, setStoreStatus] = useState<string>('pendente');

    const [selectedDate, setSelectedDate] = useState<Date>(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [dateChosen, setDateChosen] = useState(false);

    const [form, setForm] = useState({
        titulo: '',
        descricao_regras: '',
        desconto_percentual: '',
        valor_original: '',
        is_premium: false,
    });

    const [bannerUri, setBannerUri] = useState<string | null>(null);
    const [existingBannerUrl, setExistingBannerUrl] = useState<string | null>(null);

    const parseValor = (raw: string): number | null => {
        const normalized = raw.replace(/\./g, '').replace(',', '.').trim();
        if (!normalized) return null;
        const n = parseFloat(normalized);
        return Number.isFinite(n) && n > 0 ? n : null;
    };

    const descontoPct = parseInt(form.desconto_percentual) || 0;
    const valorOriginalNum = parseValor(form.valor_original);
    const valorFinal = valorOriginalNum !== null && descontoPct > 0
        ? valorOriginalNum * (1 - descontoPct / 100)
        : null;
    const economia = valorOriginalNum !== null && valorFinal !== null
        ? valorOriginalNum - valorFinal
        : null;

    useEffect(() => {
        async function loadStore() {
            try {
                const { data: { session } } = await supabase.auth.getSession();
                const user = session?.user;
                if (!user) return;

                const { data: storeData, error: storeError } = await supabase
                    .from('stores')
                    .select('id, nome, status_verificacao')
                    .eq('id_lojista', user.id)
                    .limit(1)
                    .maybeSingle();

                if (storeError) throw storeError;
                if (storeData) {
                    setStoreId(storeData.id);
                    setStoreName(storeData.nome);
                    setStoreStatus(storeData.status_verificacao || 'pendente');

                    if (editId) {
                        const { data: couponData, error: couponError } = await supabase
                            .from('coupons')
                            .select('titulo, descricao_regras, desconto_percentual, valor_original, data_validade, is_premium, banner_url, id_loja')
                            .eq('id', editId)
                            .maybeSingle();

                        if (couponError) throw couponError;
                        if (!couponData || couponData.id_loja !== storeData.id) {
                            dialog.show('Erro', 'Cupom não encontrado.');
                            return;
                        }

                        setForm({
                            titulo: couponData.titulo || '',
                            descricao_regras: couponData.descricao_regras || '',
                            desconto_percentual: String(couponData.desconto_percentual ?? ''),
                            valor_original: couponData.valor_original != null
                                ? String(couponData.valor_original).replace('.', ',')
                                : '',
                            is_premium: !!couponData.is_premium,
                        });
                        if (couponData.data_validade) {
                            setSelectedDate(new Date(couponData.data_validade));
                            setDateChosen(true);
                        }
                        if (couponData.banner_url) {
                            setExistingBannerUrl(couponData.banner_url);
                        }
                    }
                } else {
                    dialog.show('Erro', 'Loja não encontrada.');
                }
            } catch (error: any) {
                dialog.show('Erro', `Falha ao buscar loja: ${error?.message || 'Erro desconhecido'}`);
            } finally {
                setFetchingStore(false);
            }
        }
        loadStore();
    }, [editId]);

    const onDateChange = (event: DateTimePickerEvent, date?: Date) => {
        if (Platform.OS === 'android') {
            setShowDatePicker(false);
        }
        if (event.type === 'set' && date) {
            setSelectedDate(date);
            setDateChosen(true);
        }
    };

    const confirmIOSDate = () => {
        setDateChosen(true);
        setShowDatePicker(false);
    };

    const formatDate = (date: Date) => {
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    };

    const pickBannerImage = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            dialog.show('Aviso', 'Precisamos de acesso à galeria para selecionar uma imagem.');
            return;
        }
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [16, 9],
            quality: 0.85,
        });
        if (!result.canceled && result.assets[0]) {
            setBannerUri(result.assets[0].uri);
        }
    };

    const handleSubmit = async () => {
        if (!storeId) return;
        const valorOriginalParsed = parseValor(form.valor_original);
        if (!form.titulo || !form.desconto_percentual || valorOriginalParsed === null || !dateChosen) {
            dialog.show('Atenção', 'Preencha todos os campos obrigatórios.');
            return;
        }
        setLoading(true);
        try {
            const expiryDate = new Date(selectedDate);
            expiryDate.setHours(23, 59, 59, 999);

            let bannerUrlToSave: string | null = existingBannerUrl;
            if (bannerUri) {
                try {
                    bannerUrlToSave = await uploadImage({
                        uri: bannerUri,
                        bucket: 'coupon-banners',
                        path: `banners/${storeId}_${Date.now()}`,
                    });
                } catch (err: any) {
                    throw new Error('Falha ao enviar banner: ' + (err?.message || 'erro desconhecido'));
                }
            }

            const payload = {
                id_loja: storeId,
                titulo: form.titulo,
                descricao_regras: form.descricao_regras.trim() || null,
                desconto_percentual: parseInt(form.desconto_percentual),
                valor_original: valorOriginalParsed,
                data_validade: expiryDate.toISOString(),
                is_premium: form.is_premium,
                banner_url: bannerUrlToSave,
            };

            if (isEditing && editId) {
                const { error } = await supabase.from('coupons').update(payload).eq('id', editId);
                if (error) throw error;
                dialog.show('Atualizado', 'Seu cupom foi atualizado com sucesso.', [
                    { text: 'OK', onPress: () => router.back() },
                ]);
            } else {
                const { error } = await supabase.from('coupons').insert(payload);
                if (error) throw error;
                dialog.show('Sucesso', 'Seu cupom foi criado com sucesso.');
                setForm({ titulo: '', descricao_regras: '', desconto_percentual: '', valor_original: '', is_premium: false });
                setBannerUri(null);
                setExistingBannerUrl(null);
                setDateChosen(false);
                setSelectedDate(new Date());
            }
        } catch (error: any) {
            dialog.show('Erro', `Ocorreu um erro: ${error?.message || 'Erro desconhecido'}`);
        } finally {
            setLoading(false);
        }
    };

    if (fetchingStore) {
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
        marginBottom: 16,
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
                    }}>{isEditing ? 'Editar cupom' : 'Criar cupom'}</Text>
                </View>
            </View>

            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView
                    contentContainerStyle={{
                        paddingHorizontal: 20, paddingTop: 16,
                        paddingBottom: storeStatus === 'aprovada' ? 120 : 40,
                    }}
                    keyboardShouldPersistTaps="handled"
                >
                    {storeName && (
                        <View style={{
                            flexDirection: 'row', alignItems: 'center',
                            backgroundColor: palette.card,
                            borderRadius: 16, padding: 14, marginBottom: 16,
                            borderWidth: 1, borderColor: palette.line, gap: 10,
                        }}>
                            <View style={{
                                width: 32, height: 32, borderRadius: 10,
                                backgroundColor: accent + '15',
                                justifyContent: 'center', alignItems: 'center',
                            }}>
                                <Ic.Store size={16} color={accent} />
                            </View>
                            <Text style={{
                                fontSize: 13, color: palette.inkMuted, fontFamily: fonts.uiMedium,
                            }}>Loja:</Text>
                            <Text style={{
                                fontSize: 15, color: palette.ink, fontFamily: fonts.uiBold, flex: 1,
                            }} numberOfLines={1}>{storeName}</Text>
                        </View>
                    )}

                    {storeStatus !== 'aprovada' ? (
                        <View style={{
                            backgroundColor: palette.card, borderRadius: 18,
                            padding: 28, alignItems: 'center',
                            borderWidth: 1, borderColor: palette.line,
                            marginTop: 8,
                        }}>
                            <View style={{
                                width: 64, height: 64, borderRadius: 20,
                                backgroundColor: storeStatus === 'em_analise' ? tokens.amber + '22' : tokens.rose + '22',
                                alignItems: 'center', justifyContent: 'center',
                                marginBottom: 16,
                            }}>
                                {storeStatus === 'em_analise'
                                    ? <Ic.Bell size={28} color={tokens.amber} />
                                    : <Ic.Shield size={28} color={tokens.rose} />}
                            </View>
                            <Text style={{
                                fontSize: 20, fontFamily: fonts.display, color: palette.ink,
                                marginBottom: 8, textAlign: 'center', letterSpacing: -0.4,
                            }}>
                                {storeStatus === 'em_analise' ? 'Documentação em análise' : 'Credenciamento necessário'}
                            </Text>
                            <Text style={{
                                fontSize: 14, color: palette.inkMuted, textAlign: 'center',
                                marginBottom: 24, lineHeight: 20, fontFamily: fonts.ui,
                            }}>
                                {storeStatus === 'em_analise'
                                    ? 'Sua documentação foi enviada e está aguardando aprovação. Assim que validada, você poderá criar cupons.'
                                    : 'Sua loja precisa ser validada por nossa equipe para garantir segurança contra fraudes.'}
                            </Text>
                            <Pressable
                                onPress={() => router.push('/(lojista)/credenciamento')}
                                style={({ pressed }) => ({
                                    width: '100%', maxWidth: 300,
                                    borderRadius: 16, overflow: 'hidden',
                                    opacity: pressed ? 0.85 : 1,
                                    shadowColor: accent, shadowOpacity: 0.3,
                                    shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6,
                                })}
                            >
                                <LinearGradient
                                    colors={[accent, accent + 'cc']}
                                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                                    style={{ paddingVertical: 16, alignItems: 'center', justifyContent: 'center' }}
                                >
                                    <Text style={{
                                        color: '#fff', fontSize: 15, fontFamily: fonts.uiBold,
                                        letterSpacing: 0.3,
                                    }}>{storeStatus === 'rejeitada' ? 'Enviar novamente' : 'Iniciar credenciamento'}</Text>
                                </LinearGradient>
                            </Pressable>
                        </View>
                    ) : (
                        <View>
                            <Text style={labelStyle}>Banner do cupom (opcional)</Text>
                            <Pressable
                                onPress={pickBannerImage}
                                style={({ pressed }) => ({
                                    height: 160,
                                    borderRadius: 16,
                                    overflow: 'hidden',
                                    backgroundColor: dark ? 'rgba(255,255,255,0.04)' : accent + '10',
                                    borderWidth: 2, borderColor: accent + '44',
                                    borderStyle: 'dashed',
                                    marginBottom: 18,
                                    opacity: pressed ? 0.85 : 1,
                                })}
                            >
                                {bannerUri || existingBannerUrl ? (
                                    <>
                                        <Image
                                            source={{ uri: bannerUri ?? resolveStorageUrl(existingBannerUrl!) }}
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
                                            marginTop: 8, fontSize: 13, color: accent,
                                            fontFamily: fonts.uiBold,
                                        }}>Adicionar banner (16:9)</Text>
                                        <Text style={{
                                            marginTop: 2, fontSize: 11, color: palette.inkMuted,
                                            fontFamily: fonts.uiMedium,
                                        }}>Aparece no carrossel da tela inicial</Text>
                                    </View>
                                )}
                            </Pressable>

                            <Text style={labelStyle}>Título do cupom *</Text>
                            <TextInput
                                style={inputStyle}
                                placeholder="Ex: 20% OFF em peças"
                                placeholderTextColor={palette.inkMuted}
                                value={form.titulo}
                                onChangeText={(text) => setForm({ ...form, titulo: text })}
                            />

                            <Text style={labelStyle}>Regras / descrição</Text>
                            <TextInput
                                style={[inputStyle, { height: 96, textAlignVertical: 'top' }]}
                                placeholder="Regras de uso..."
                                placeholderTextColor={palette.inkMuted}
                                multiline
                                value={form.descricao_regras}
                                onChangeText={(text) => setForm({ ...form, descricao_regras: text })}
                            />

                            <View style={{ flexDirection: 'row', gap: 12 }}>
                                <View style={{ flex: 1 }}>
                                    <Text style={labelStyle}>Valor (R$) *</Text>
                                    <TextInput
                                        style={inputStyle}
                                        placeholder="99,90"
                                        placeholderTextColor={palette.inkMuted}
                                        keyboardType="decimal-pad"
                                        value={form.valor_original}
                                        onChangeText={(text) => setForm({ ...form, valor_original: text })}
                                    />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={labelStyle}>Desconto (%) *</Text>
                                    <TextInput
                                        style={inputStyle}
                                        placeholder="20"
                                        placeholderTextColor={palette.inkMuted}
                                        keyboardType="numeric"
                                        value={form.desconto_percentual}
                                        onChangeText={(text) => setForm({ ...form, desconto_percentual: text })}
                                    />
                                </View>
                            </View>

                            {valorFinal !== null && economia !== null && (
                                <View style={{
                                    backgroundColor: tokens.emerald + '15',
                                    borderWidth: 1, borderColor: tokens.emerald + '44',
                                    borderRadius: 14, padding: 14, marginBottom: 16,
                                }}>
                                    <View style={{
                                        flexDirection: 'row', justifyContent: 'space-between',
                                        alignItems: 'center',
                                    }}>
                                        <Text style={{
                                            color: palette.inkMuted, fontSize: 13, fontFamily: fonts.uiSemiBold,
                                        }}>Valor com desconto</Text>
                                        <Text style={{
                                            color: palette.ink, fontSize: 15, fontFamily: fonts.uiBold,
                                        }}>R$ {valorFinal.toFixed(2).replace('.', ',')}</Text>
                                    </View>
                                    <View style={{
                                        flexDirection: 'row', justifyContent: 'space-between',
                                        alignItems: 'center', marginTop: 6,
                                    }}>
                                        <Text style={{
                                            color: tokens.emeraldDeep, fontSize: 13, fontFamily: fonts.uiBold,
                                        }}>Cliente economiza</Text>
                                        <Text style={{
                                            color: tokens.emeraldDeep, fontSize: 16, fontFamily: fonts.displayBold,
                                            letterSpacing: -0.3,
                                        }}>R$ {economia.toFixed(2).replace('.', ',')}</Text>
                                    </View>
                                </View>
                            )}

                            <Text style={labelStyle}>Data de validade *</Text>
                            <Pressable
                                onPress={() => setShowDatePicker(true)}
                                style={({ pressed }) => ({
                                    flexDirection: 'row', alignItems: 'center',
                                    backgroundColor: palette.card,
                                    borderWidth: 1, borderColor: palette.line, borderRadius: 14,
                                    paddingHorizontal: 16, paddingVertical: 16, marginBottom: 16,
                                    gap: 12,
                                    opacity: pressed ? 0.85 : 1,
                                })}
                            >
                                <Ic.Calendar size={18} color={accent} />
                                <Text style={{
                                    flex: 1,
                                    color: dateChosen ? palette.ink : palette.inkMuted,
                                    fontSize: 15, fontFamily: fonts.uiSemiBold,
                                }}>
                                    {dateChosen ? formatDate(selectedDate) : 'Selecionar data'}
                                </Text>
                                <Chevron size={12} color={palette.inkMuted} />
                            </Pressable>

                            {showDatePicker && (
                                <View style={{
                                    backgroundColor: palette.card,
                                    borderRadius: 14, marginBottom: 16, overflow: 'hidden',
                                    borderWidth: 1, borderColor: palette.line,
                                }}>
                                    <DateTimePicker
                                        value={selectedDate}
                                        mode="date"
                                        display={Platform.OS === 'ios' ? 'inline' : 'calendar'}
                                        onChange={onDateChange}
                                        minimumDate={new Date()}
                                        locale="pt-BR"
                                        themeVariant={dark ? 'dark' : 'light'}
                                    />
                                    {Platform.OS === 'ios' && (
                                        <Pressable
                                            onPress={confirmIOSDate}
                                            style={({ pressed }) => ({
                                                backgroundColor: accent,
                                                margin: 12, borderRadius: 12,
                                                paddingVertical: 12, alignItems: 'center',
                                                opacity: pressed ? 0.85 : 1,
                                            })}
                                        >
                                            <Text style={{
                                                color: '#fff', fontFamily: fonts.uiBold, fontSize: 14,
                                            }}>Confirmar data</Text>
                                        </Pressable>
                                    )}
                                </View>
                            )}

                            <View style={{
                                flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                                marginVertical: 12, paddingVertical: 8,
                            }}>
                                <View style={{ flex: 1 }}>
                                    <Text style={{
                                        color: palette.ink, fontFamily: fonts.uiBold, fontSize: 14,
                                    }}>Cupom premium?</Text>
                                    <Text style={{
                                        color: palette.inkMuted, fontSize: 12, marginTop: 2,
                                        fontFamily: fonts.ui,
                                    }}>Exclusivo para assinantes do Clube</Text>
                                </View>
                                <Switch
                                    value={form.is_premium}
                                    onValueChange={(val) => setForm({ ...form, is_premium: val })}
                                    trackColor={{ false: palette.line, true: accent + '88' }}
                                    thumbColor={form.is_premium ? accent : palette.card}
                                />
                            </View>
                        </View>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>

            {storeStatus === 'aprovada' && (
                <View style={{
                    position: 'absolute', bottom: 0, left: 0, right: 0,
                    paddingHorizontal: 20, paddingBottom: insets.bottom + 16, paddingTop: 12,
                    backgroundColor: palette.bg,
                    borderTopWidth: 1, borderTopColor: palette.line + '33',
                }}>
                    <Pressable
                        onPress={handleSubmit}
                        disabled={loading}
                        style={({ pressed }) => ({
                            borderRadius: 16, overflow: 'hidden',
                            opacity: pressed || loading ? 0.85 : 1,
                            shadowColor: accent, shadowOpacity: 0.3,
                            shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6,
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
                            {loading ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <>
                                    <Ic.Check size={18} color="#fff" />
                                    <Text style={{
                                        color: '#fff', fontFamily: fonts.uiBold, fontSize: 15,
                                        letterSpacing: 0.3,
                                    }}>{isEditing ? 'Salvar alterações' : 'Criar cupom'}</Text>
                                </>
                            )}
                        </LinearGradient>
                    </Pressable>
                </View>
            )}
        </View>
    );
}
