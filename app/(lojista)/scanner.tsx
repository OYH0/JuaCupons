import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, Button, Alert } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { supabase } from '@/lib/supabase';

const COOLDOWN_MS = 30_000;
const MAX_ATTEMPTS = 3;

type RedeemResult = {
    user_coupon_id: string;
    coupon_title: string;
    customer_name: string;
};

const ERROR_MESSAGES: Record<string, string> = {
    not_authenticated: 'Sua sessão expirou. Faça login novamente.',
    coupon_not_found: 'QR inválido. Este cupom não foi encontrado.',
    coupon_already_used: 'Este cupom já foi resgatado ou expirou.',
    coupon_expired: 'Cupom expirado.',
    not_owner: 'Este cupom não pertence à sua loja.',
};

function friendlyError(raw?: string): string {
    if (!raw) return 'Erro desconhecido ao validar cupom.';
    for (const key of Object.keys(ERROR_MESSAGES)) {
        if (raw.includes(key)) return ERROR_MESSAGES[key];
    }
    return raw;
}

export default function ScannerScreen() {
    const [permission, requestPermission] = useCameraPermissions();
    const [scanned, setScanned] = useState(false);
    const attempts = useRef(0);
    const cooldownUntil = useRef(0);

    if (!permission) return <View />;

    if (!permission.granted) {
        return (
            <View className="flex-1 justify-center items-center p-5 bg-white">
                <Text className="text-center text-lg mb-4">
                    Precisamos da permissão da câmera para ler o QR Code do cliente.
                </Text>
                <Button onPress={requestPermission} title="Conceder Permissão" />
            </View>
        );
    }

    const resetScanner = () => {
        setScanned(false);
    };

    const handleBarcodeScanned = async ({ data }: { type: string; data: string }) => {
        if (Date.now() < cooldownUntil.current) {
            Alert.alert(
                'Aguarde',
                'Muitas falhas consecutivas. Tente novamente em instantes.',
                [{ text: 'OK', onPress: resetScanner }]
            );
            return;
        }

        setScanned(true);

        try {
            const { data: result, error } = await supabase.rpc('redeem_user_coupon', {
                p_codigo_qr: data,
            });

            if (error) throw error;

            attempts.current = 0;
            const row = (result as RedeemResult[] | null)?.[0];
            const title = row?.coupon_title ? ` (${row.coupon_title})` : '';
            Alert.alert('Sucesso!', `Cupom validado e resgatado${title}.`, [
                { text: 'OK', onPress: resetScanner },
            ]);
        } catch (error: any) {
            const msg = friendlyError(error?.message);
            const isTransient =
                !error?.message ||
                /network|fetch|timeout|connection/i.test(error.message);

            if (isTransient) {
                attempts.current += 1;
                if (attempts.current >= MAX_ATTEMPTS) {
                    attempts.current = 0;
                    cooldownUntil.current = Date.now() + COOLDOWN_MS;
                    Alert.alert(
                        'Pausa automática',
                        `Falhas consecutivas de rede. Scanner pausado por ${
                            COOLDOWN_MS / 1000
                        }s.`,
                        [{ text: 'OK', onPress: resetScanner }]
                    );
                    return;
                }
            } else {
                attempts.current = 0;
            }

            Alert.alert('Ops!', msg, [{ text: 'Tentar Novamente', onPress: resetScanner }]);
        }
    };

    return (
        <View className="flex-1 bg-black">
            <CameraView
                style={StyleSheet.absoluteFillObject}
                facing="back"
                onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            >
                <View className="flex-1 bg-transparent justify-center items-center">
                    <View className="w-64 h-64 border-2 border-teal-500 rounded-lg justify-center items-center flex">
                        <View className="bg-black/30 w-full h-full absolute" />
                    </View>
                    <Text className="text-white text-center mt-6 font-bold text-lg bg-black/60 px-4 py-2 rounded-full overflow-hidden">
                        Aponte para o QR Code
                    </Text>
                </View>
            </CameraView>
        </View>
    );
}
