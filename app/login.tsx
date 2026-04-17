import React, { useState, useRef } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    Image,
    Dimensions,
    Animated,
    ScrollView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

type Step = 'landing' | 'email' | 'password';

export default function LoginScreen() {
    const [step, setStep] = useState<Step>('landing');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const router = useRouter();
    const insets = useSafeAreaInsets();

    // ── Handlers ─────────────────────────────────────────────────────────────

    const handleContinueEmail = () => {
        if (!email.trim() || !email.includes('@')) {
            Alert.alert('Aviso', 'Por favor, insira um e-mail válido.');
            return;
        }
        setStep('password');
    };

    const handleLogin = async () => {
        if (!password) {
            Alert.alert('Aviso', 'Digite sua senha para continuar.');
            return;
        }
        setLoading(true);
        try {
            const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password,
            });

            if (authError) throw authError;

            if (authData.session) {
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('tipo_usuario')
                    .eq('id', authData.session.user.id)
                    .single();

                if (profile?.tipo_usuario === 'lojista') {
                    router.replace('/(lojista)');
                } else {
                    router.replace('/(tabs)');
                }
            }
        } catch (err: any) {
            console.error('Login Error:', err);
            
            let errorMsg = err?.message || 'Não foi possível entrar. Tente novamente.';
            if (errorMsg.includes('Email not confirmed')) {
                errorMsg = 'Preciamos que você verifique seu e-mail primeiro! Dá uma olhada na sua caixa de entrada e clique no link de confirmação para liberar o acesso.';
            } else if (errorMsg.includes('Invalid login credentials')) {
                errorMsg = 'E-mail ou senha incorretos.';
            }
            
            Alert.alert('Ops!', errorMsg);
        } finally {
            setLoading(false);
        }
    };

    const goBack = () => {
        if (step === 'password') setStep('email');
        else if (step === 'email') setStep('landing');
        else router.back();
    };

    // ── Render: Landing ───────────────────────────────────────────────────────

    if (step === 'landing') {
        return (
            <View className="flex-1 bg-teal-600">
                {/* Hero */}
                <Image
                    source={require('../assets/images/login_hero.png')}
                    className="w-full"
                    style={{ height: SCREEN_HEIGHT * 0.58 }}
                    resizeMode="cover"
                />

                {/* Bottom sheet */}
                <View
                    className="flex-1 bg-white rounded-t-3xl px-6 pt-8"
                    style={{ marginTop: -28 }}
                >
                    <Text className="text-gray-800 text-3xl font-black text-center mb-1">
                        JuaCupons
                    </Text>
                    <Text className="text-gray-500 text-base text-center mb-8">
                        Os melhores descontos da sua cidade 🎉
                    </Text>

                    <TouchableOpacity
                        className="bg-teal-600 py-4 rounded-2xl items-center mb-3"
                        onPress={() => setStep('email')}
                    >
                        <Text className="text-white font-bold text-lg">Já tenho uma conta</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        className="border-2 border-teal-600 py-4 rounded-2xl items-center mb-6"
                        onPress={() => router.push('/cadastro' as any)}
                    >
                        <Text className="text-teal-700 font-bold text-lg">Criar conta</Text>
                    </TouchableOpacity>

                    {__DEV__ && (
                        <View className="bg-teal-50 p-4 rounded-xl border border-teal-100">
                            <Text className="text-teal-800 font-bold text-center mb-1">Contas de Teste</Text>
                            <Text className="text-teal-700 text-center text-sm">cliente@juacupons.com</Text>
                            <Text className="text-teal-700 text-center text-sm">lojista@juacupons.com</Text>
                            <Text className="text-teal-600 text-center text-sm font-bold mt-1">Senha: dummy123</Text>
                        </View>
                    )}
                </View>
            </View>
        );
    }

    // ── Render: Email / Password steps ────────────────────────────────────────

    return (
        <SafeAreaView className="flex-1 bg-white">
            <KeyboardAvoidingView
                className="flex-1"
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    contentContainerStyle={{ flexGrow: 1 }}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Header */}
                    <View className="flex-row items-center px-5 pt-2 pb-4">
                        <TouchableOpacity
                            onPress={goBack}
                            className="w-10 h-10 rounded-full items-center justify-center"
                        >
                            <Ionicons name="chevron-back" size={26} color="#0d9488" />
                        </TouchableOpacity>
                    </View>

                    {/* Content */}
                    <View className="px-6 flex-1">
                        {step === 'email' ? (
                            <>
                                <Text className="text-gray-900 text-3xl font-black mb-8">
                                    Qual o seu{'\n'}e-mail?
                                </Text>

                                {/* Floating label input */}
                                <View className="border border-gray-300 rounded-xl px-4 pt-3 pb-3 mb-3">
                                    <Text className="text-xs text-teal-600 font-semibold mb-1">E-mail</Text>
                                    <TextInput
                                        className="text-gray-800 text-base"
                                        placeholder="seu@email.com"
                                        placeholderTextColor="#9ca3af"
                                        autoCapitalize="none"
                                        keyboardType="email-address"
                                        autoFocus
                                        value={email}
                                        onChangeText={setEmail}
                                        onSubmitEditing={handleContinueEmail}
                                        returnKeyType="next"
                                    />
                                </View>

                                <Text className="text-gray-400 text-xs mt-2 leading-5">
                                    O JuaCupons poderá enviar comunicações neste e-mail.{' '}
                                    Para cancelar, acesse "Configurações".
                                </Text>
                            </>
                        ) : (
                            <>
                                <Text className="text-gray-900 text-3xl font-black mb-2">
                                    Qual é sua senha?
                                </Text>
                                <Text className="text-gray-500 text-sm mb-8">{email}</Text>

                                {/* Floating label input */}
                                <View className="border border-gray-300 rounded-xl px-4 pt-3 pb-3 mb-3 flex-row items-center">
                                    <View className="flex-1">
                                        <Text className="text-xs text-teal-600 font-semibold mb-1">Senha</Text>
                                        <TextInput
                                            className="text-gray-800 text-base"
                                            placeholder="Digite sua senha"
                                            placeholderTextColor="#9ca3af"
                                            secureTextEntry={!showPassword}
                                            autoFocus
                                            value={password}
                                            onChangeText={setPassword}
                                            onSubmitEditing={handleLogin}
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

                                <TouchableOpacity>
                                    <Text className="text-teal-600 font-bold text-sm">Esqueci minha senha</Text>
                                </TouchableOpacity>
                            </>
                        )}
                    </View>
                </ScrollView>

                {/* Pinned bottom button */}
                <View className="px-6 pb-6 pt-4 border-t border-gray-100">
                    <TouchableOpacity
                        className={`py-4 rounded-2xl items-center ${loading ? 'bg-teal-400' : 'bg-teal-600'}`}
                        onPress={step === 'email' ? handleContinueEmail : handleLogin}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="white" />
                        ) : (
                            <Text className="text-white font-bold text-lg">
                                {step === 'email' ? 'Continuar' : 'Entrar'}
                            </Text>
                        )}
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
