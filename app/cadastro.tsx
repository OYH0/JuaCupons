import React, { useState } from 'react';
import {
    View, Text, TextInput, Pressable, ActivityIndicator,
    KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'expo-router';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { Ic, Chevron, useDialog } from '@/components/design';
import { formatCNPJ, formatCPF } from '@/lib/formatters';

type Step = 'nome' | 'cpf' | 'tipo' | 'loja_dados' | 'credenciais';

const CATEGORIAS_LOJA = [
    'Alimentação', 'Moda e Vestuário', 'Beleza e Cosméticos',
    'Mercado e Conveniência', 'Farmácia e Saúde', 'Serviços',
    'Tecnologia', 'Pet Shop', 'Casa e Decoração', 'Automotivo', 'Outros',
];

function validarCPF(cpf: string) {
    cpf = cpf.replace(/[^\d]+/g, '');
    if (cpf === '' || cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
    let soma = 0;
    for (let i = 1; i <= 9; i++) soma += parseInt(cpf.substring(i - 1, i)) * (11 - i);
    let resto = (soma * 10) % 11;
    if (resto === 10 || resto === 11) resto = 0;
    if (resto !== parseInt(cpf.substring(9, 10))) return false;
    soma = 0;
    for (let i = 1; i <= 10; i++) soma += parseInt(cpf.substring(i - 1, i)) * (12 - i);
    resto = (soma * 10) % 11;
    if (resto === 10 || resto === 11) resto = 0;
    if (resto !== parseInt(cpf.substring(10, 11))) return false;
    return true;
}

function validarCNPJ(cnpj: string) {
    cnpj = cnpj.replace(/[^\d]+/g, '');
    if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false;
    let tamanho = cnpj.length - 2;
    let numeros = cnpj.substring(0, tamanho);
    let digitos = cnpj.substring(tamanho);
    let soma = 0;
    let pos = tamanho - 7;
    for (let i = tamanho; i >= 1; i--) {
        soma += parseInt(numeros.charAt(tamanho - i)) * pos--;
        if (pos < 2) pos = 9;
    }
    let resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
    if (resultado !== parseInt(digitos.charAt(0))) return false;
    tamanho = tamanho + 1;
    numeros = cnpj.substring(0, tamanho);
    soma = 0;
    pos = tamanho - 7;
    for (let i = tamanho; i >= 1; i--) {
        soma += parseInt(numeros.charAt(tamanho - i)) * pos--;
        if (pos < 2) pos = 9;
    }
    resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
    if (resultado !== parseInt(digitos.charAt(1))) return false;
    return true;
}

const STEP_ORDER: Step[] = ['nome', 'cpf', 'tipo', 'loja_dados', 'credenciais'];

export default function CadastroScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    const dialog = useDialog();

    const [step, setStep] = useState<Step>('nome');
    const [form, setForm] = useState({
        nome: '', cpf: '', tipo_usuario: 'cliente',
        email: '', password: '',
        loja_nome: '', loja_cnpj: '', loja_categoria: '', loja_endereco: '',
    });
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const stepsForUser = form.tipo_usuario === 'lojista'
        ? STEP_ORDER
        : STEP_ORDER.filter(s => s !== 'loja_dados');
    const currentIndex = stepsForUser.indexOf(step);
    const progress = (currentIndex + 1) / stepsForUser.length;

    const handleContinueNome = () => {
        if (!form.nome.trim() || form.nome.trim().length < 3) {
            dialog.show('Aviso', 'Por favor, insira um nome válido.'); return;
        }
        setStep('cpf');
    };

    const handleContinueCpf = async () => {
        if (!form.cpf) { dialog.show('Aviso', 'O CPF é obrigatório.'); return; }
        if (!validarCPF(form.cpf)) { dialog.show('Aviso', 'O CPF informado é inválido.'); return; }
        setLoading(true);
        try {
            const cleanCpf = form.cpf.replace(/\D/g, '');
            const { data: exists, error } = await supabase.rpc('check_cpf_exists', { p_cpf: cleanCpf });
            if (error) throw error;
            if (exists) {
                dialog.show('Ops!', 'Já existe uma conta usando este CPF. Faça login ou recupere a senha.');
                return;
            }
            setStep('tipo');
        } catch {
            dialog.show('Erro', 'Não foi possível verificar esse CPF no momento.');
        } finally { setLoading(false); }
    };

    const handleContinueTipo = () => {
        if (form.tipo_usuario === 'lojista') setStep('loja_dados');
        else setStep('credenciais');
    };

    const handleContinueLoja = () => {
        if (!form.loja_nome.trim()) { dialog.show('Aviso', 'O nome da loja é obrigatório.'); return; }
        if (!form.loja_cnpj || !validarCNPJ(form.loja_cnpj)) {
            dialog.show('Aviso', 'O CNPJ informado é inválido.'); return;
        }
        if (!form.loja_categoria) { dialog.show('Aviso', 'Selecione a categoria da sua loja.'); return; }
        setStep('credenciais');
    };

    const handleRegister = async () => {
        if (!form.email.trim() || !form.email.includes('@')) {
            dialog.show('Aviso', 'Insira um e-mail válido.'); return;
        }
        if (!form.password || form.password.length < 6) {
            dialog.show('Aviso', 'A senha deve ter no mínimo 6 caracteres.'); return;
        }
        setLoading(true);
        try {
            const cleanCpf = form.cpf.replace(/\D/g, '');
            const { data: authData, error: authError } = await supabase.auth.signUp({
                email: form.email.trim(),
                password: form.password,
                options: {
                    data: {
                        nome: form.nome.trim(),
                        tipo_usuario: form.tipo_usuario,
                        cpf: cleanCpf,
                        ...(form.tipo_usuario === 'lojista' && {
                            loja_nome: form.loja_nome.trim(),
                            loja_cnpj: form.loja_cnpj.replace(/\D/g, ''),
                            loja_categoria: form.loja_categoria || null,
                            loja_endereco: form.loja_endereco.trim() || null,
                        }),
                    },
                },
            });
            if (authError) {
                if (authError.message.includes('cpf') || authError.message.includes('duplicate')) {
                    throw new Error('Já existe uma conta com este CPF. Faça login ou recupere sua senha.');
                }
                if (authError.message.includes('User already registered') || authError.message.includes('already exists')) {
                    throw new Error('Este e-mail já está cadastrado. Volte e faça o login.');
                }
                throw authError;
            }
            if (!authData.session) {
                dialog.show(
                    'Confirme seu e-mail',
                    'Enviamos um link de verificação. Confirme para liberar o acesso.',
                    [{ text: 'Entendi', onPress: () => router.replace('/login' as any) }],
                );
                return;
            }
            dialog.show('Bem-vindo!', 'Sua conta foi criada com sucesso.', [{
                text: 'Começar', onPress: () => {
                    if (form.tipo_usuario === 'lojista') router.replace('/(lojista)' as any);
                    else router.replace('/(tabs)' as any);
                },
            }]);
        } catch (err: any) {
            dialog.show('Erro no cadastro', err?.message || 'Não foi possível criar a conta.');
        } finally { setLoading(false); }
    };

    const goBack = () => {
        if (step === 'credenciais') {
            if (form.tipo_usuario === 'lojista') setStep('loja_dados');
            else setStep('tipo');
        } else if (step === 'loja_dados') setStep('tipo');
        else if (step === 'tipo') setStep('cpf');
        else if (step === 'cpf') setStep('nome');
        else router.back();
    };

    const handleNext = () => {
        if (step === 'nome') handleContinueNome();
        else if (step === 'cpf') handleContinueCpf();
        else if (step === 'tipo') handleContinueTipo();
        else if (step === 'loja_dados') handleContinueLoja();
        else handleRegister();
    };

    const inputBox = {
        borderRadius: 16, borderWidth: 1.5, borderColor: palette.line,
        backgroundColor: palette.card, paddingHorizontal: 16, paddingVertical: 12,
        marginBottom: 12,
    } as const;
    const label = {
        color: accent, fontSize: 11, fontFamily: fonts.uiBold,
        letterSpacing: 0.4, marginBottom: 4, textTransform: 'uppercase' as const,
    };
    const inputText = {
        color: palette.ink, fontFamily: fonts.ui, fontSize: 16, padding: 0,
    };

    return (
        <View style={{ flex: 1, backgroundColor: palette.bg }}>
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
                    {/* Header com back + progress bar */}
                    <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 20, paddingBottom: 16 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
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
                            <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: palette.line + '88', overflow: 'hidden' }}>
                                <View style={{ width: `${progress * 100}%`, height: '100%', backgroundColor: accent }} />
                            </View>
                            <Text style={{ fontFamily: fonts.uiBold, fontSize: 12, color: palette.inkMuted }}>
                                {currentIndex + 1}/{stepsForUser.length}
                            </Text>
                        </View>
                    </View>

                    <View style={{ paddingHorizontal: 24, paddingTop: 8, flex: 1 }}>
                        {step === 'nome' && (
                            <View>
                                <Text style={{ fontFamily: fonts.display, fontSize: 30, color: palette.ink, letterSpacing: -0.8, lineHeight: 34, marginBottom: 28 }}>
                                    Para começar,{'\n'}como podemos te chamar?
                                </Text>
                                <View style={inputBox}>
                                    <Text style={label}>Seu nome completo</Text>
                                    <TextInput
                                        style={inputText}
                                        placeholder="Ex: João Silva"
                                        placeholderTextColor={palette.inkMuted}
                                        autoCapitalize="words"
                                        autoFocus
                                        value={form.nome}
                                        onChangeText={(v) => setForm(f => ({ ...f, nome: v }))}
                                        onSubmitEditing={handleContinueNome}
                                        returnKeyType="next"
                                    />
                                </View>
                            </View>
                        )}

                        {step === 'cpf' && (
                            <View>
                                <Text style={{ fontFamily: fonts.display, fontSize: 30, color: palette.ink, letterSpacing: -0.8, lineHeight: 34, marginBottom: 28 }}>
                                    Agora o seu CPF.
                                </Text>
                                <View style={inputBox}>
                                    <Text style={label}>CPF</Text>
                                    <TextInput
                                        style={inputText}
                                        placeholder="000.000.000-00"
                                        placeholderTextColor={palette.inkMuted}
                                        keyboardType="numeric"
                                        maxLength={14}
                                        autoFocus
                                        value={form.cpf}
                                        onChangeText={(v) => setForm(f => ({ ...f, cpf: formatCPF(v) }))}
                                        onSubmitEditing={handleContinueCpf}
                                        returnKeyType="next"
                                    />
                                </View>
                                <Text style={{ color: palette.inkMuted, fontFamily: fonts.ui, fontSize: 12, lineHeight: 18, marginTop: 4 }}>
                                    Garante que sua conta não duplica. Não compartilhamos.
                                </Text>
                            </View>
                        )}

                        {step === 'tipo' && (
                            <View>
                                <Text style={{ fontFamily: fonts.display, fontSize: 30, color: palette.ink, letterSpacing: -0.8, lineHeight: 34, marginBottom: 28 }}>
                                    O que você quer{'\n'}fazer no app?
                                </Text>
                                {[
                                    {
                                        id: 'cliente', Icon: Ic.Ticket, color: accent,
                                        title: 'Caçar cupons',
                                        desc: 'Quero encontrar ofertas e resgatar descontos.',
                                    },
                                    {
                                        id: 'lojista', Icon: Ic.Store, color: tokens.amber,
                                        title: 'Sou lojista',
                                        desc: 'Quero criar minha loja e divulgar ofertas.',
                                    },
                                ].map(opt => {
                                    const active = form.tipo_usuario === opt.id;
                                    return (
                                        <Pressable
                                            key={opt.id}
                                            onPress={() => setForm(f => ({ ...f, tipo_usuario: opt.id }))}
                                            style={({ pressed }) => ({
                                                padding: 18, borderRadius: 18, marginBottom: 12,
                                                borderWidth: 2,
                                                borderColor: active ? opt.color : palette.line,
                                                backgroundColor: active
                                                    ? (dark ? opt.color + '22' : opt.color + '12')
                                                    : palette.card,
                                                opacity: pressed ? 0.85 : 1,
                                            })}
                                        >
                                            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                                                <View style={{
                                                    width: 40, height: 40, borderRadius: 12,
                                                    backgroundColor: active ? opt.color : opt.color + '22',
                                                    alignItems: 'center', justifyContent: 'center',
                                                    marginRight: 12,
                                                }}>
                                                    <opt.Icon size={22} color={active ? '#fff' : opt.color} filled={active} />
                                                </View>
                                                <Text style={{
                                                    fontFamily: fonts.display, fontSize: 18,
                                                    color: active ? opt.color : palette.ink, letterSpacing: -0.3,
                                                }}>{opt.title}</Text>
                                            </View>
                                            <Text style={{ color: palette.inkMuted, fontFamily: fonts.ui, fontSize: 13, marginLeft: 52 }}>
                                                {opt.desc}
                                            </Text>
                                        </Pressable>
                                    );
                                })}
                            </View>
                        )}

                        {step === 'loja_dados' && (
                            <View>
                                <Text style={{ fontFamily: fonts.display, fontSize: 30, color: palette.ink, letterSpacing: -0.8, lineHeight: 34, marginBottom: 24 }}>
                                    Sobre a sua loja
                                </Text>
                                <View style={inputBox}>
                                    <Text style={label}>Nome da loja</Text>
                                    <TextInput
                                        style={inputText}
                                        placeholder="Ex: Pizzaria do João"
                                        placeholderTextColor={palette.inkMuted}
                                        value={form.loja_nome}
                                        onChangeText={(v) => setForm(f => ({ ...f, loja_nome: v }))}
                                        returnKeyType="next"
                                    />
                                </View>
                                <View style={inputBox}>
                                    <Text style={label}>CNPJ</Text>
                                    <TextInput
                                        style={inputText}
                                        placeholder="00.000.000/0000-00"
                                        placeholderTextColor={palette.inkMuted}
                                        keyboardType="numeric"
                                        maxLength={18}
                                        value={form.loja_cnpj}
                                        onChangeText={(v) => setForm(f => ({ ...f, loja_cnpj: formatCNPJ(v) }))}
                                    />
                                </View>
                                <Text style={[label, { marginTop: 4, marginBottom: 8, color: palette.ink, fontSize: 12 }]}>
                                    Categoria comercial
                                </Text>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 4 }} style={{ marginBottom: 12 }}>
                                    {CATEGORIAS_LOJA.map(cat => {
                                        const active = form.loja_categoria === cat;
                                        return (
                                            <Pressable
                                                key={cat}
                                                onPress={() => setForm(f => ({ ...f, loja_categoria: cat }))}
                                                style={({ pressed }) => ({
                                                    paddingHorizontal: 14, paddingVertical: 8,
                                                    borderRadius: 999, borderWidth: 1,
                                                    borderColor: active ? tokens.amber : palette.line,
                                                    backgroundColor: active ? tokens.amber : palette.card,
                                                    opacity: pressed ? 0.85 : 1,
                                                })}
                                            >
                                                <Text style={{
                                                    fontFamily: fonts.uiSemiBold, fontSize: 13,
                                                    color: active ? '#fff' : palette.ink,
                                                }}>{cat}</Text>
                                            </Pressable>
                                        );
                                    })}
                                </ScrollView>
                                <View style={inputBox}>
                                    <Text style={label}>Endereço completo</Text>
                                    <TextInput
                                        style={inputText}
                                        placeholder="Rua, número, bairro, cidade"
                                        placeholderTextColor={palette.inkMuted}
                                        value={form.loja_endereco}
                                        onChangeText={(v) => setForm(f => ({ ...f, loja_endereco: v }))}
                                        returnKeyType="next"
                                    />
                                </View>
                            </View>
                        )}

                        {step === 'credenciais' && (
                            <View>
                                <Text style={{ fontFamily: fonts.display, fontSize: 30, color: palette.ink, letterSpacing: -0.8, lineHeight: 34, marginBottom: 8 }}>
                                    Quase lá!
                                </Text>
                                <Text style={{ color: palette.inkMuted, fontFamily: fonts.ui, fontSize: 14, marginBottom: 28 }}>
                                    Insira seu e-mail e crie uma senha.
                                </Text>
                                <View style={inputBox}>
                                    <Text style={label}>E-mail</Text>
                                    <TextInput
                                        style={inputText}
                                        placeholder="seu@email.com"
                                        placeholderTextColor={palette.inkMuted}
                                        autoCapitalize="none"
                                        keyboardType="email-address"
                                        autoFocus
                                        value={form.email}
                                        onChangeText={(v) => setForm(f => ({ ...f, email: v }))}
                                        returnKeyType="next"
                                    />
                                </View>
                                <View style={[inputBox, { flexDirection: 'row', alignItems: 'center' }]}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={label}>Senha (mín. 6)</Text>
                                        <TextInput
                                            style={inputText}
                                            placeholder="••••••••"
                                            placeholderTextColor={palette.inkMuted}
                                            secureTextEntry={!showPassword}
                                            value={form.password}
                                            onChangeText={(v) => setForm(f => ({ ...f, password: v }))}
                                            onSubmitEditing={handleRegister}
                                            returnKeyType="done"
                                        />
                                    </View>
                                    <Pressable onPress={() => setShowPassword(p => !p)} style={{ paddingLeft: 8 }}>
                                        <Ic.Eye size={20} color={palette.inkMuted} />
                                    </Pressable>
                                </View>
                            </View>
                        )}
                    </View>
                </ScrollView>

                <View style={{
                    paddingHorizontal: 24, paddingTop: 16,
                    paddingBottom: insets.bottom + 16,
                    borderTopWidth: 1, borderTopColor: palette.line + '55',
                }}>
                    <Pressable
                        onPress={handleNext}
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
                                {step === 'credenciais' ? 'Criar conta' : 'Continuar'}
                            </Text>
                        )}
                    </Pressable>
                </View>
            </KeyboardAvoidingView>
        </View>
    );
}
