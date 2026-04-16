import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { supabase } from '@/lib/supabase';
import { Session } from '@supabase/supabase-js';

export default function EditarPerfilScreen() {
    const [session, setSession] = useState<Session | null>(null);
    const [nome, setNome] = useState('');
    const [cpf, setCpf] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const router = useRouter();
    const insets = useSafeAreaInsets();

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
                Alert.alert('Erro', e?.message || 'Falha ao carregar perfil.');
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
            Alert.alert('Sucesso', 'Seu perfil foi atualizado.', [
                { text: 'OK', onPress: () => router.back() }
            ]);
        } catch (err: any) {
            Alert.alert('Erro', err?.message || 'Não foi possível atualizar.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <View style={s.container}>
            <View style={[s.header, { paddingTop: insets.top + 16 }]}>
                <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
                    <FontAwesome name="arrow-left" size={20} color="#ffffff" />
                </TouchableOpacity>
                <Text style={s.headerTitle}>Meus Dados</Text>
                <View style={{ width: 40 }} />
            </View>

            {loading ? (
                <View style={s.centerBox}>
                    <ActivityIndicator size="large" color="#0d9488" />
                </View>
            ) : (
                <View style={{ padding: 24 }}>
                    <Text style={s.label}>Nome Completo</Text>
                    <TextInput
                        style={s.input}
                        value={nome}
                        onChangeText={setNome}
                        placeholder="Ex: João da Silva"
                        placeholderTextColor="#94a3b8"
                    />

                    <Text style={s.label}>CPF</Text>
                    <View style={s.readOnlyBox}>
                        <Text style={s.readOnlyText}>{cpf ? cpf.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4') : ''}</Text>
                    </View>

                    <Text style={s.label}>Email</Text>
                    <View style={s.readOnlyBox}>
                        <Text style={s.readOnlyText}>{session?.user?.email}</Text>
                    </View>

                    <Text style={s.info}>
                        Para alterar sua senha ou endereço de email permanentemente, por favor contate o suporte ou acesse as configurações avançadas.
                    </Text>

                    <TouchableOpacity 
                        style={[s.saveBtn, saving && { opacity: 0.7 }]} 
                        onPress={handleSave}
                        disabled={saving}
                        activeOpacity={0.8}
                    >
                        {saving ? (
                            <ActivityIndicator color="#ffffff" />
                        ) : (
                            <Text style={s.saveBtnText}>Salvar Alterações</Text>
                        )}
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );
}

const s = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#ffffff' },
    header: { 
        backgroundColor: '#0d9488', 
        flexDirection: 'row', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 4,
        zIndex: 10,
    },
    backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'flex-start' },
    headerTitle: { fontSize: 18, fontWeight: '700', color: '#ffffff' },
    centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    label: { color: '#64748b', fontWeight: '600', fontSize: 13, marginBottom: 8, marginTop: 16 },
    input: {
        backgroundColor: '#f8fafc',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: '#e2e8f0',
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 16,
        color: '#1e293b',
        fontWeight: '600'
    },
    readOnlyBox: {
        backgroundColor: '#f1f5f9',
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingVertical: 14,
    },
    readOnlyText: { color: '#64748b', fontSize: 16, fontWeight: '500' },
    info: { color: '#94a3b8', fontSize: 13, marginTop: 24, lineHeight: 20 },
    saveBtn: {
        backgroundColor: '#0d9488',
        borderRadius: 16,
        paddingVertical: 16,
        alignItems: 'center',
        marginTop: 32,
        shadowColor: '#0d9488',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    saveBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 16 }
});
