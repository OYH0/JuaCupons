import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert, Switch, StyleSheet, Platform, Image } from 'react-native';
import { supabase } from '@/lib/supabase';
import AnimatedHeaderLayout from '../../components/AnimatedHeaderLayout';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { LinearGradient } from 'expo-linear-gradient';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';

export default function CriarCupomScreen() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [fetchingStore, setFetchingStore] = useState(true);
    const [storeId, setStoreId] = useState<string | null>(null);
    const [storeName, setStoreName] = useState<string>('');
    const [storeStatus, setStoreStatus] = useState<string>('pendente');

    // Date picker state
    const [selectedDate, setSelectedDate] = useState<Date>(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [dateChosen, setDateChosen] = useState(false);

    // Banner image state
    const [bannerUri, setBannerUri] = useState<string | null>(null);

    const [form, setForm] = useState({
        titulo: '',
        descricao_regras: '',
        desconto_percentual: '',
        quantidade_total: '',
        is_premium: false,
    });

    useEffect(() => {
        async function loadStore() {
            try {
                const { data: { user }, error: authError } = await supabase.auth.getUser();
                if (authError) throw authError;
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
    }, []);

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
            Alert.alert('Permissão Necessária', 'Precisamos de acesso à galeria para selecionar uma imagem.');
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

    const handleSubmit = async () => {
        if (!storeId) return;
        if (!form.titulo || !form.desconto_percentual || !form.quantidade_total || !dateChosen) {
            Alert.alert('Atenção', 'Preencha todos os campos obrigatórios.');
            return;
        }
        setLoading(true);
        try {
            let uploadedBannerUrl: string | null = null;

            // Upload banner if selected
            if (bannerUri) {
                const ext = bannerUri.split('.').pop() || 'jpg';
                const fileName = `banners/${storeId}_${Date.now()}.${ext}`;
                const response = await fetch(bannerUri);
                const blob = await response.blob();

                const { data: uploadData, error: uploadError } = await supabase.storage
                    .from('coupon-banners')
                    .upload(fileName, blob, { contentType: `image/${ext}` });

                if (uploadError) {
                    console.warn('Banner upload failed:', uploadError.message);
                } else if (uploadData) {
                    const { data: urlData } = supabase.storage
                        .from('coupon-banners')
                        .getPublicUrl(uploadData.path);
                    uploadedBannerUrl = urlData.publicUrl;
                }
            }

            // Forçar a expiração do cupom para o último minuto do dia selecionado
            const expiryDate = new Date(selectedDate);
            expiryDate.setHours(23, 59, 59, 999);

            const { error } = await supabase.from('coupons').insert({
                id_loja: storeId,
                titulo: form.titulo,
                descricao_regras: form.descricao_regras.trim() || null,
                desconto_percentual: parseInt(form.desconto_percentual),
                quantidade_total: parseInt(form.quantidade_total),
                quantidade_disponivel: parseInt(form.quantidade_total),
                data_validade: expiryDate.toISOString(),
                is_premium: form.is_premium,
                ...(uploadedBannerUrl ? { banner_url: uploadedBannerUrl } : {}),
            });
            if (error) throw error;
            Alert.alert('Sucesso! 🎉', 'Seu cupom foi criado com sucesso.');
            setForm({ titulo: '', descricao_regras: '', desconto_percentual: '', quantidade_total: '', is_premium: false });
            setDateChosen(false);
            setSelectedDate(new Date());
            setBannerUri(null);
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

    return (
        <AnimatedHeaderLayout title="Criar Cupom" maxHeight={110}>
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
                        <View style={{ flex: 1 }}>
                            <FieldLabel text="Qtd Total *" />
                            <TextInput
                                style={s.input}
                                placeholder="50"
                                placeholderTextColor="#9ca3af"
                                keyboardType="numeric"
                                value={form.quantidade_total}
                                onChangeText={(text) => setForm({ ...form, quantidade_total: text })}
                            />
                        </View>
                    </View>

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

                    {/* BANNER IMAGE */}
                    <FieldLabel text="Banner do Cupom" />
                    {bannerUri ? (
                        <View style={s.bannerPreviewWrap}>
                            <Image source={{ uri: bannerUri }} style={s.bannerPreview} resizeMode="cover" />
                            <TouchableOpacity
                                style={s.bannerRemoveBtn}
                                onPress={() => setBannerUri(null)}
                                activeOpacity={0.8}
                            >
                                <FontAwesome name="times" size={14} color="#ffffff" />
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <TouchableOpacity style={s.bannerUploadBtn} onPress={pickBannerImage} activeOpacity={0.7}>
                            <View style={s.bannerUploadIconWrap}>
                                <FontAwesome name="image" size={28} color="#0d9488" />
                            </View>
                            <Text style={s.bannerUploadTitle}>Adicionar Banner</Text>
                            <Text style={s.bannerUploadHint}>Toque para selecionar uma imagem da galeria</Text>
                        </TouchableOpacity>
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
                                    <Text style={s.submitText}>Criar Cupom</Text>
                                </>
                            )}
                        </LinearGradient>
                    </TouchableOpacity>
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
        backgroundColor: '#ffffff',
        borderRadius: 24,
        padding: 24,
        elevation: 4,
    },
    fieldLabel: {
        color: '#374151',
        fontWeight: '700',
        fontSize: 14,
        marginBottom: 8,
    },
    input: {
        backgroundColor: '#f8fafc',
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
        backgroundColor: '#f8fafc',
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

    // Banner
    bannerUploadBtn: {
        backgroundColor: '#f0fdfa',
        borderWidth: 2,
        borderColor: '#99f6e4',
        borderStyle: 'dashed',
        borderRadius: 16,
        paddingVertical: 28,
        alignItems: 'center',
        marginBottom: 16,
    },
    bannerUploadIconWrap: {
        width: 56,
        height: 56,
        borderRadius: 16,
        backgroundColor: '#ccfbf1',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    bannerUploadTitle: {
        color: '#0d9488',
        fontWeight: '700',
        fontSize: 15,
        marginBottom: 4,
    },
    bannerUploadHint: {
        color: '#6b7280',
        fontSize: 12,
    },
    bannerPreviewWrap: {
        borderRadius: 16,
        overflow: 'hidden',
        marginBottom: 16,
        position: 'relative',
    },
    bannerPreview: {
        width: '100%',
        height: 160,
        borderRadius: 16,
    },
    bannerRemoveBtn: {
        position: 'absolute',
        top: 10,
        right: 10,
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(0,0,0,0.55)',
        justifyContent: 'center',
        alignItems: 'center',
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
});
