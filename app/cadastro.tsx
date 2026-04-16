import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

type Step = 'nome' | 'cpf' | 'tipo' | 'loja_dados' | 'credenciais';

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

function formatarCPF(v: string) {
    v = v.replace(/\D/g, "");
    v = v.replace(/(\d{3})(\d)/, "$1.$2");
    v = v.replace(/(\d{3})(\d)/, "$1.$2");
    v = v.replace(/(\d{3})(\d{1,2})$/, "$1-$2");
    return v;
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

function formatarCNPJ(v: string) {
    v = v.replace(/\D/g, "");
    v = v.replace(/^(\d{2})(\d)/, "$1.$2");
    v = v.replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3");
    v = v.replace(/\.(\d{3})(\d)/, ".$1/$2");
    v = v.replace(/(\d{4})(\d)/, "$1-$2");
    return v;
}

export default function CadastroScreen() {
    const [step, setStep] = useState<Step>('nome');
    const [form, setForm] = useState({
        nome: '',
        cpf: '',
        tipo_usuario: 'cliente',
        email: '',
        password: '',
        loja_nome: '',
        loja_cnpj: '',
        loja_categoria: '',
        loja_endereco: '',
    });
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const router = useRouter();

    const handleContinueNome = () => {
        if (!form.nome.trim() || form.nome.trim().length < 3) {
            Alert.alert('Aviso', 'Por favor, insira um nome válido.');
            return;
        }
        setStep('cpf');
    };

    const handleContinueCpf = async () => {
        if (!form.cpf) {
            Alert.alert('Aviso', 'O CPF é obrigatório.');
            return;
        }
        if (!validarCPF(form.cpf)) {
            Alert.alert('Aviso', 'O CPF informado é inválido.');
            return;
        }

        setLoading(true);
        try {
            const cleanCpf = form.cpf.replace(/\D/g, '');
            const { data: exists, error } = await supabase.rpc('check_cpf_exists', { p_cpf: cleanCpf });
            if (error) throw error;
            if (exists) {
                Alert.alert('Ops!', 'Já existe uma conta usando este CPF. Por favor, faça login ou recupere sua senha.');
                return;
            }
            setStep('tipo');
        } catch (err: any) {
            Alert.alert('Erro', 'Não foi possível verificar esse CPF no momento.');
        } finally {
            setLoading(false);
        }
    };

    const handleContinueTipo = () => {
        if (form.tipo_usuario === 'lojista') {
            setStep('loja_dados');
        } else {
            setStep('credenciais');
        }
    };

    const handleContinueLoja = () => {
        if (!form.loja_nome.trim()) {
            Alert.alert('Aviso', 'O nome da loja é obrigatório.');
            return;
        }
        if (!form.loja_cnpj || !validarCNPJ(form.loja_cnpj)) {
            Alert.alert('Aviso', 'O CNPJ informado é inválido.');
            return;
        }
        if (!form.loja_categoria) {
            Alert.alert('Aviso', 'Selecione a categoria da sua loja.');
            return;
        }
        setStep('credenciais');
    };

    const handleRegister = async () => {
        if (!form.email.trim() || !form.email.includes('@')) {
            Alert.alert('Aviso', 'Insira um e-mail válido.');
            return;
        }
        if (!form.password || form.password.length < 6) {
            Alert.alert('Aviso', 'A senha deve ter no mínimo 6 caracteres.');
            return;
        }

        setLoading(true);
        try {
            // 1. Cadastro no Auth com Metadata completo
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
                        })
                    }
                }
            });

            if (authError) {
                if (authError.message.includes('cpf') || authError.message.includes('duplicate')) {
                    throw new Error('Já existe uma conta usando este CPF. Por favor, faça login ou recupere sua senha.');
                }
                if (authError.message.includes('User already registered') || authError.message.includes('already exists')) {
                    throw new Error('Este e-mail já está cadastrado em nosso sistema. Volte e faça o login!');
                }
                throw authError;
            }

            // Se confirm-email for obrigatório, authData.session é nulo
            if (!authData.session) {
                Alert.alert(
                    'Confirmar E-mail 📧', 
                    'Falta pouco! Enviamos um link de verificação para o seu e-mail. Por favor, acesse-o para ativar sua conta e liberar o acesso.', 
                    [{ text: 'Entendi', onPress: () => router.replace('/login' as any) }]
                );
                return;
            }

            // 3. Redirecionamento 
            Alert.alert('Bem-vindo!', 'Sua conta foi criada com sucesso! 🎉', [
                {
                    text: 'Começar', onPress: () => {
                        if (form.tipo_usuario === 'lojista') {
                            router.replace('/(lojista)' as any);
                        } else {
                            router.replace('/(tabs)' as any);
                        }
                    }
                }
            ]);

        } catch (err: any) {
            console.error('Register Error:', err);
            Alert.alert('Erro no Cadastro', err?.message || 'Não foi possível criar a conta. Tente novamente.');
        } finally {
            setLoading(false);
        }
    };

    const goBack = () => {
        if (step === 'credenciais') {
            if (form.tipo_usuario === 'lojista') setStep('loja_dados');
            else setStep('tipo');
        }
        else if (step === 'loja_dados') setStep('tipo');
        else if (step === 'tipo') setStep('cpf');
        else if (step === 'cpf') setStep('nome');
        else router.back();
    };

    return (
        <SafeAreaView className="flex-1 bg-white">
            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
                    
                    {/* Cabeçalho nativo da tela  */}
                    <View className="flex-row items-center px-5 pt-2 pb-4">
                        <TouchableOpacity onPress={goBack} className="w-10 h-10 rounded-full items-center justify-center">
                            <Ionicons name="chevron-back" size={26} color="#0d9488" />
                        </TouchableOpacity>
                    </View>

                    {/* Conteúdo Dinâmico */}
                    <View className="px-6 flex-1">
                        
                        {/* Passo 1 - Nome */}
                        {step === 'nome' && (
                            <View className="flex-1 justify-center">
                                <Text className="text-gray-900 text-3xl font-black mb-8 leading-10">
                                    Para começar,{'\n'}como podemos te chamar?
                                </Text>

                                <View className="border border-gray-300 rounded-xl px-4 pt-3 pb-3 mb-3">
                                    <Text className="text-xs text-teal-600 font-semibold mb-1">Seu Nome Complete</Text>
                                    <TextInput
                                        className="text-gray-800 text-base"
                                        placeholder="Ex: João Silva"
                                        placeholderTextColor="#9ca3af"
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

                        {/* Passo 1.5 - CPF */}
                        {step === 'cpf' && (
                            <View className="flex-1 justify-center">
                                <Text className="text-gray-900 text-3xl font-black mb-8 leading-10">
                                    Agora o seu CPF,{'\n'}segurança acima de tudo:
                                </Text>

                                <View className="border border-gray-300 rounded-xl px-4 pt-3 pb-3 mb-3">
                                    <Text className="text-xs text-teal-600 font-semibold mb-1">Seu CPF (Exclusivo)</Text>
                                    <TextInput
                                        className="text-gray-800 text-base"
                                        placeholder="000.000.000-00"
                                        placeholderTextColor="#9ca3af"
                                        keyboardType="numeric"
                                        maxLength={14}
                                        autoFocus
                                        value={form.cpf}
                                        onChangeText={(v) => setForm(f => ({ ...f, cpf: formatarCPF(v) }))}
                                        onSubmitEditing={handleContinueCpf}
                                        returnKeyType="next"
                                    />
                                </View>
                                <Text className="text-gray-500 text-xs px-2 mt-2">
                                    O CPF garantirá que sua conta não será duplicada. Não compartilhamos essa informação.
                                </Text>
                            </View>
                        )}

                        {/* Passo 2 - Tipo de Conta */}
                        {step === 'tipo' && (
                            <View className="flex-1 justify-center">
                                <Text className="text-gray-900 text-3xl font-black mb-8 leading-10">
                                    O que você quer{'\n'}fazer no app?
                                </Text>

                                <TouchableOpacity 
                                    className={`p-5 rounded-2xl mb-4 border-2 ${form.tipo_usuario === 'cliente' ? 'border-teal-600 bg-teal-50' : 'border-gray-200 bg-white'}`}
                                    onPress={() => setForm(f => ({ ...f, tipo_usuario: 'cliente' }))}
                                    activeOpacity={0.8}
                                >
                                    <View className="flex-row items-center mb-2">
                                        <Ionicons name="ticket" size={24} color={form.tipo_usuario === 'cliente' ? '#0d9488' : '#9ca3af'} />
                                        <Text className={`text-xl font-bold ml-3 ${form.tipo_usuario === 'cliente' ? 'text-teal-800' : 'text-gray-700'}`}>Caçar Cupons</Text>
                                    </View>
                                    <Text className="text-gray-500 text-sm">Quero encontrar ofertas e resgatar descontos na minha cidade.</Text>
                                </TouchableOpacity>

                                <TouchableOpacity 
                                    className={`p-5 rounded-2xl border-2 ${form.tipo_usuario === 'lojista' ? 'border-amber-500 bg-amber-50' : 'border-gray-200 bg-white'}`}
                                    onPress={() => setForm(f => ({ ...f, tipo_usuario: 'lojista' }))}
                                    activeOpacity={0.8}
                                >
                                    <View className="flex-row items-center mb-2">
                                        <Ionicons name="storefront" size={24} color={form.tipo_usuario === 'lojista' ? '#f59e0b' : '#9ca3af'} />
                                        <Text className={`text-xl font-bold ml-3 ${form.tipo_usuario === 'lojista' ? 'text-amber-700' : 'text-gray-700'}`}>Sou Lojista</Text>
                                    </View>
                                    <Text className="text-gray-500 text-sm">Quero criar minha loja e divulgar ofertas para clientes.</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                        {/* Passo 2.5 - Dados da Loja */}
                        {step === 'loja_dados' && (
                            <View className="flex-1">
                                <Text className="text-gray-900 text-3xl font-black mb-6 leading-10">
                                    Sobre a sua Loja
                                </Text>

                                <View className="border border-gray-300 rounded-xl px-4 pt-3 pb-3 mb-3">
                                    <Text className="text-xs text-teal-600 font-semibold mb-1">Nome da Loja</Text>
                                    <TextInput
                                        className="text-gray-800 text-base"
                                        placeholder="Ex: Pizzaria do João"
                                        placeholderTextColor="#9ca3af"
                                        value={form.loja_nome}
                                        onChangeText={(v) => setForm(f => ({ ...f, loja_nome: v }))}
                                        returnKeyType="next"
                                    />
                                </View>

                                <View className="border border-gray-300 rounded-xl px-4 pt-3 pb-3 mb-3">
                                    <Text className="text-xs text-teal-600 font-semibold mb-1">CNPJ</Text>
                                    <TextInput
                                        className="text-gray-800 text-base"
                                        placeholder="00.000.000/0000-00"
                                        placeholderTextColor="#9ca3af"
                                        keyboardType="numeric"
                                        maxLength={18}
                                        value={form.loja_cnpj}
                                        onChangeText={(v) => setForm(f => ({ ...f, loja_cnpj: formatarCNPJ(v) }))}
                                    />
                                </View>

                                <View className="mb-4">
                                    <Text className="text-gray-600 text-sm font-semibold mb-2 ml-1">Categoria Comercial</Text>
                                    <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row">
                                        {CATEGORIAS_LOJA.map(cat => (
                                            <TouchableOpacity 
                                                key={cat}
                                                onPress={() => setForm(f => ({ ...f, loja_categoria: cat }))}
                                                className={`mr-2 px-4 py-2 rounded-full border ${form.loja_categoria === cat ? 'bg-amber-500 border-amber-600' : 'bg-gray-50 border-gray-200'}`}
                                            >
                                                <Text className={`${form.loja_categoria === cat ? 'text-white font-bold' : 'text-gray-600'}`}>{cat}</Text>
                                            </TouchableOpacity>
                                        ))}
                                    </ScrollView>
                                </View>

                                <View className="border border-gray-300 rounded-xl px-4 pt-3 pb-3 mb-8">
                                    <Text className="text-xs text-teal-600 font-semibold mb-1">Endereço Completo</Text>
                                    <TextInput
                                        className="text-gray-800 text-base"
                                        placeholder="Rua, Número, Bairro, Cidade"
                                        placeholderTextColor="#9ca3af"
                                        value={form.loja_endereco}
                                        onChangeText={(v) => setForm(f => ({ ...f, loja_endereco: v }))}
                                        returnKeyType="next"
                                    />
                                </View>
                            </View>
                        )}


                        {/* Passo 3 - Email e Senha */}
                        {step === 'credenciais' && (
                            <View className="flex-1 justify-center">
                                <Text className="text-gray-900 text-3xl font-black mb-2">
                                    Quase lá!
                                </Text>
                                <Text className="text-gray-500 text-sm mb-8">
                                    Insira seu melhor e-mail e crie uma senha segura.
                                </Text>

                                <View className="border border-gray-300 rounded-xl px-4 pt-3 pb-3 mb-4">
                                    <Text className="text-xs text-teal-600 font-semibold mb-1">E-mail</Text>
                                    <TextInput
                                        className="text-gray-800 text-base"
                                        placeholder="seu@email.com"
                                        placeholderTextColor="#9ca3af"
                                        autoCapitalize="none"
                                        keyboardType="email-address"
                                        autoFocus
                                        value={form.email}
                                        onChangeText={(v) => setForm(f => ({ ...f, email: v }))}
                                        returnKeyType="next"
                                    />
                                </View>

                                <View className="border border-gray-300 rounded-xl px-4 pt-3 pb-3 mb-3 flex-row items-center">
                                    <View className="flex-1">
                                        <Text className="text-xs text-teal-600 font-semibold mb-1">Senha (Mín. 6 letras)</Text>
                                        <TextInput
                                            className="text-gray-800 text-base"
                                            placeholder="••••••••"
                                            placeholderTextColor="#9ca3af"
                                            secureTextEntry={!showPassword}
                                            value={form.password}
                                            onChangeText={(v) => setForm(f => ({ ...f, password: v }))}
                                            onSubmitEditing={handleRegister}
                                            returnKeyType="done"
                                        />
                                    </View>
                                    <TouchableOpacity onPress={() => setShowPassword(p => !p)} className="pl-2">
                                        <Ionicons
                                            name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                                            size={22}
                                            color="#9ca3af"
                                        />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        )}

                    </View>
                </ScrollView>

                {/* Botão Inferior Fixo e Protegido pelo AvoidKeyboard */}
                <View className="px-6 pb-6 pt-4 border-t border-gray-100">
                    <TouchableOpacity
                        className={`py-4 rounded-2xl items-center ${loading ? 'bg-teal-400' : 'bg-teal-600'}`}
                        onPress={() => {
                            if (step === 'nome') handleContinueNome();
                            else if (step === 'cpf') handleContinueCpf();
                            else if (step === 'tipo') handleContinueTipo();
                            else if (step === 'loja_dados') handleContinueLoja();
                            else handleRegister();
                        }}
                        disabled={loading}
                        activeOpacity={0.8}
                    >
                        {loading ? (
                            <ActivityIndicator color="white" />
                        ) : (
                            <Text className="text-white font-bold text-lg">
                                {step === 'credenciais' ? 'Criar Conta Agora' : 'Continuar'}
                            </Text>
                        )}
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
