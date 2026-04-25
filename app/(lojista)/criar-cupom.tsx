import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert, Switch, StyleSheet, Platform, Image } from 'react-native';
import { supabase, resolveStorageUrl } from '@/lib/supabase';
import AnimatedHeaderLayout from '../../components/AnimatedHeaderLayout';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { LinearGradient } from 'expo-linear-gradient';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { uploadImage } from '@/lib/imageUpload';

export default function CriarCupomScreen() {
    const router = useRouter();
    const { id: editId } = useLocalSearchParams<{ id?: string }>();
    const isEditing = !!editId;
    const [loading, setLoading] = useState(false);
    const [fetchingStore, setFetchingStore] = useState(true);
    const [storeId, setStoreId] = useState<string | null>(null);
    const [storeName, setStoreName] = useState<string>('');
    const [storeStatus, setStoreStatus] = useState<string>('pendente');

    // Date picker state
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
                            Alert.alert('Erro', 'Cupom não encontrado.');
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
                    Alert.alert('Erro', 'Loja não encontrada.');
                }
            } catch (error: any) {
                Alert.alert('Erro', `Falha ao buscar loja: ${error?.message || 'Erro desconhecido'}`);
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
            Alert.alert('Aviso', 'Precisamos de acesso à galeria para selecionar uma imagem.');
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
            Alert.alert('Atenção', 'Preencha todos os campos obrigatórios.');
            return;
        }
        setLoading(true);
        try {
            // Forçar a expiração do cupom para o último minuto do dia selecionado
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
                Alert.alert('Atualizado! ✅', 'Seu cupom foi atualizado com sucesso.', [
                    { text: 'OK', onPress: () => router.back() },
                ]);
            } else {
                const { error } = await supabase.from('coupons').insert(payload);
                if (error) throw error;
                Alert.alert('Sucesso! 🎉', 'Seu cupom foi criado com sucesso.');
                setForm({ titulo: '', descricao_regras: '', desconto_percentual: '', valor_original: '', is_premium: false });
                setBannerUri(null);
                setExistingBannerUrl(null);
                setDateChosen(false);
                setSelectedDate(new Date());
            }
        } catch (error: any) {
            Alert.alert('Erro', `Ocorreu um erro: ${error?.message || 'Erro desconhecido'}`);
        } finally {
            setLoading(false);
        }
    };

    if (fetchingStore) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', backgroundColor: '#f8fafc' }}>
                <ActivityIndicator size="large" color="#0d9488" />
            </View>
        );
    }

    const footer = storeStatus === 'aprovada' ? (
        <TouchableOpacity
            style={[s.submitBtn, loading && { opacity: 0.7 }]}
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.85}
        >
            <LinearGradient
                colors={['#0d9488', '#0f766e'] as any}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={s.submitGradient}
            >
                {loading ? (
                    <ActivityIndicator color="white" />
                ) : (
                    <>
                        <FontAwesome name="check-circle" size={20} color="#ffffff" style={{ marginRight: 10 }} />
                        <Text style={s.submitText}>{isEditing ? 'Salvar Alterações' : 'Criar Cupom'}</Text>
                    </>
                )}
            </LinearGradient>
        </TouchableOpacity>
    ) : null;

    return (
        <AnimatedHeaderLayout title={isEditing ? 'Editar Cupom' : 'Criar Cupom'} showHeader footer={footer}>
            <View style={{ paddingHorizontal: 20, marginTop: 16, paddingBottom: 24 }}>
                {storeName && (
                    <View style={[s.headerInfo, s.overlappingCard]}>
                        <View style={s.headerIcon}>
                            <FontAwesome name="plus-circle" size={16} color="#0d9488" />
                        </View>
                        <Text style={s.headerLabel}>Loja: </Text>
                        <Text style={s.headerValueDark}>{storeName}</Text>
                    </View>
                )}

                {storeStatus !== 'aprovada' ? (
                    <View style={[s.formCard, { alignItems: 'center', paddingVertical: 40 }]}>
                        <FontAwesome name={storeStatus === 'em_analise' ? 'clock-o' : 'lock'} size={48} color={storeStatus === 'em_analise' ? '#f59e0b' : '#9ca3af'} style={{ marginBottom: 16 }} />
                        <Text style={{ fontSize: 20, fontWeight: '800', color: '#1f2937', marginBottom: 8, textAlign: 'center' }}>
                            {storeStatus === 'em_analise' ? 'Documentação em Análise' : 'Credenciamento Necessário'}
                        </Text>
                        <Text style={{ fontSize: 15, color: '#6b7280', textAlign: 'center', marginBottom: 24, lineHeight: 22 }}>
                            {storeStatus === 'em_analise' 
                                ? 'Sua documentação foi enviada e está aguardando aprovação. Assim que for validada, você poderá criar cupons.'
                                : 'Sua loja precisa ser validada por nossa equipe para garantir segurança contra fraudes na plataforma.'}
                        </Text>
                        <TouchableOpacity 
                            style={[s.submitBtn, { width: '100%', maxWidth: 300 }]}
                            onPress={() => router.push('/(lojista)/credenciamento')}
                            activeOpacity={0.8}
                        >
                            <LinearGradient colors={['#0d9488', '#0f766e'] as any} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={s.submitGradient}>
                                <Text style={s.submitText}>{storeStatus === 'rejeitada' ? 'Enviar Novamente' : 'Iniciar Credenciamento'}</Text>
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <View style={s.formCard}>
                        <FieldLabel text="Banner do Cupom (opcional)" />
                        <TouchableOpacity style={s.bannerPicker} onPress={pickBannerImage} activeOpacity={0.85}>
                            {bannerUri || existingBannerUrl ? (
                                <>
                                    <Image
                                        source={{ uri: bannerUri ?? resolveStorageUrl(existingBannerUrl!) }}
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
                                    <Text style={s.bannerSubHint}>Aparece no carrossel da tela inicial</Text>
                                </View>
                            )}
                        </TouchableOpacity>

                        <FieldLabel text="Título do Cupom *" />
                        <TextInput
                            style={s.input}
                            placeholder="Ex: 20% OFF em Peças"
                            placeholderTextColor="#9ca3af"
                            value={form.titulo}
                            onChangeText={(text) => setForm({ ...form, titulo: text })}
                        />

                    <FieldLabel text="Regras / Descrição" />
                    <TextInput
                        style={[s.input, { height: 96, textAlignVertical: 'top' }]}
                        placeholder="Regras de uso..."
                        placeholderTextColor="#9ca3af"
                        multiline
                        value={form.descricao_regras}
                        onChangeText={(text) => setForm({ ...form, descricao_regras: text })}
                    />

                    <View style={{ flexDirection: 'row', gap: 12 }}>
                        <View style={{ flex: 1 }}>
                            <FieldLabel text="Valor do Produto (R$) *" />
                            <TextInput
                                style={s.input}
                                placeholder="99,90"
                                placeholderTextColor="#9ca3af"
                                keyboardType="decimal-pad"
                                value={form.valor_original}
                                onChangeText={(text) => setForm({ ...form, valor_original: text })}
                            />
                        </View>
                        <View style={{ flex: 1 }}>
                            <FieldLabel text="Desconto (%) *" />
                            <TextInput
                                style={s.input}
                                placeholder="20"
                                placeholderTextColor="#9ca3af"
                                keyboardType="numeric"
                                value={form.desconto_percentual}
                                onChangeText={(text) => setForm({ ...form, desconto_percentual: text })}
                            />
                        </View>
                    </View>

                    {valorFinal !== null && economia !== null && (
                        <View style={s.previewBox}>
                            <View style={s.previewRow}>
                                <Text style={s.previewLabel}>Valor com desconto</Text>
                                <Text style={s.previewValue}>R$ {valorFinal.toFixed(2).replace('.', ',')}</Text>
                            </View>
                            <View style={[s.previewRow, { marginTop: 4 }]}>
                                <Text style={s.previewLabelGreen}>Cliente economiza</Text>
                                <Text style={s.previewValueGreen}>R$ {economia.toFixed(2).replace('.', ',')}</Text>
                            </View>
                        </View>
                    )}

                    {/* DATE PICKER */}
                    <FieldLabel text="Data de Validade *" />
                    <TouchableOpacity
                        style={s.dateButton}
                        onPress={() => setShowDatePicker(true)}
                        activeOpacity={0.7}
                    >
                        <FontAwesome name="calendar" size={18} color="#0d9488" style={{ marginRight: 12 }} />
                        <Text style={[s.dateButtonText, !dateChosen && { color: '#9ca3af' }]}>
                            {dateChosen ? formatDate(selectedDate) : 'Selecionar data'}
                        </Text>
                        <FontAwesome name="chevron-right" size={12} color="#9ca3af" />
                    </TouchableOpacity>

                    {showDatePicker && (
                        <View style={s.pickerContainer}>
                            <DateTimePicker
                                value={selectedDate}
                                mode="date"
                                display={Platform.OS === 'ios' ? 'inline' : 'calendar'}
                                onChange={onDateChange}
                                minimumDate={new Date()}
                                locale="pt-BR"
                                themeVariant="light"
                            />
                            {Platform.OS === 'ios' && (
                                <TouchableOpacity style={s.confirmDateBtn} onPress={confirmIOSDate} activeOpacity={0.8}>
                                    <Text style={s.confirmDateText}>Confirmar Data</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    )}

                    <View style={s.switchRow}>
                        <View>
                            <Text style={s.switchLabel}>Cupom Premium?</Text>
                            <Text style={s.switchHint}>Exclusivo para assinantes do Clube</Text>
                        </View>
                        <Switch
                            value={form.is_premium}
                            onValueChange={(val) => setForm({ ...form, is_premium: val })}
                            trackColor={{ false: "#e2e8f0", true: "#5eead4" }}
                            thumbColor={form.is_premium ? "#0d9488" : "#f8fafc"}
                        />
                    </View>

                </View>
                )}
            </View>
        </AnimatedHeaderLayout>
    );
}

function FieldLabel({ text }: { text: string }) {
    return <Text style={s.fieldLabel}>{text}</Text>;
}

const s = StyleSheet.create({
    headerInfo: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff',
        borderRadius: 16, padding: 14, marginBottom: 16, borderWidth: 1, borderColor: '#f1f5f9',
    },
    overlappingCard: {
        elevation: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 10,
    },
    headerIcon: {
        width: 32, height: 32, borderRadius: 10, backgroundColor: '#f0fdfa',
        justifyContent: 'center', alignItems: 'center', marginRight: 10,
    },
    headerLabel: { fontSize: 15, color: '#64748b', fontWeight: '500' },
    headerValueDark: { fontSize: 16, color: '#0f172a', fontWeight: '800' },
    headerValue: {
        color: '#ffffff',
        fontSize: 14,
        fontWeight: '800',
    },
    formCard: {
        backgroundColor: 'transparent',
    },
    fieldLabel: {
        color: '#374151',
        fontWeight: '700',
        fontSize: 14,
        marginBottom: 8,
    },
    input: {
        backgroundColor: '#ffffff',
        borderWidth: 1.5,
        borderColor: '#e2e8f0',
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 14,
        marginBottom: 16,
        color: '#1f2937',
        fontSize: 15,
        fontWeight: '500',
    },

    // Date picker
    dateButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        borderWidth: 1.5,
        borderColor: '#e2e8f0',
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 16,
        marginBottom: 16,
    },
    dateButtonText: {
        flex: 1,
        color: '#1f2937',
        fontSize: 15,
        fontWeight: '600',
    },
    pickerContainer: {
        backgroundColor: '#f8fafc',
        borderRadius: 16,
        marginBottom: 16,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#e2e8f0',
    },
    confirmDateBtn: {
        backgroundColor: '#0d9488',
        margin: 12,
        borderRadius: 12,
        paddingVertical: 12,
        alignItems: 'center',
    },
    confirmDateText: {
        color: '#ffffff',
        fontWeight: '700',
        fontSize: 15,
    },

    // Switch
    switchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginVertical: 12,
        paddingVertical: 8,
    },
    switchLabel: {
        color: '#374151',
        fontWeight: '700',
        fontSize: 15,
    },
    switchHint: {
        color: '#9ca3af',
        fontSize: 12,
        marginTop: 2,
    },

    // Submit
    submitBtn: {
        marginTop: 8,
        borderRadius: 18,
        overflow: 'hidden',
        elevation: 6,
    },
    submitGradient: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 18,
        borderRadius: 18,
    },
    submitText: {
        color: '#ffffff',
        fontWeight: '800',
        fontSize: 17,
        letterSpacing: 0.3,
    },

    // Banner picker
    bannerPicker: {
        height: 160,
        borderRadius: 16,
        overflow: 'hidden',
        backgroundColor: '#f0fdfa',
        borderWidth: 2, borderColor: '#ccfbf1', borderStyle: 'dashed',
        marginBottom: 16,
    },
    bannerImage: { width: '100%', height: '100%' },
    bannerPlaceholder: {
        flex: 1, justifyContent: 'center', alignItems: 'center',
    },
    bannerHint: {
        marginTop: 8, fontSize: 13, color: '#0d9488', fontWeight: '700',
    },
    bannerSubHint: {
        marginTop: 2, fontSize: 11, color: '#64748b', fontWeight: '500',
    },
    bannerEditBtn: {
        position: 'absolute', bottom: 10, right: 10,
        width: 32, height: 32, borderRadius: 16,
        backgroundColor: '#0d9488',
        justifyContent: 'center', alignItems: 'center',
        borderWidth: 2, borderColor: '#fff',
    },

    previewBox: {
        backgroundColor: '#f0fdfa',
        borderWidth: 1, borderColor: '#ccfbf1',
        borderRadius: 14, padding: 14, marginBottom: 16,
    },
    previewRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    previewLabel: { color: '#475569', fontSize: 13, fontWeight: '600' },
    previewValue: { color: '#0f172a', fontSize: 15, fontWeight: '800' },
    previewLabelGreen: { color: '#047857', fontSize: 13, fontWeight: '700' },
    previewValueGreen: { color: '#047857', fontSize: 16, fontWeight: '900' },
});
