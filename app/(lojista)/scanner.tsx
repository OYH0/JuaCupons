import React, { useState } from 'react';
import { View, Text, StyleSheet, Button, Alert } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { supabase } from '@/lib/supabase';

export default function ScannerScreen() {
    const [permission, requestPermission] = useCameraPermissions();
    const [scanned, setScanned] = useState(false);

    if (!permission) {
        return <View />;
    }

    if (!permission.granted) {
        return (
            <View className="flex-1 justify-center items-center p-5 bg-white">
                <Text className="text-center text-lg mb-4">Precisamos da permissão da câmera para ler o QR Code do cliente.</Text>
                <Button onPress={requestPermission} title="Conceder Permissão" />
            </View>
        );
    }

    const handleBarcodeScanned = async ({ data }: { type: string; data: string }) => {
        setScanned(true);

        try {
            // Atualiza status do cupom na base, garantindo que pegamos o retorno com .select()
            const { data: updatedCoupon, error } = await supabase
                .from('user_coupons')
                .update({ status: 'resgatado', data_resgate: new Date().toISOString() })
                .eq('codigo_qr', data)
                .eq('status', 'disponivel')
                .select();

            if (error) throw error;

            if (!updatedCoupon || updatedCoupon.length === 0) {
                Alert.alert(
                    'Ops!',
                    'Cupom inválido, já resgatado ou não pertence à sua loja.',
                    [{ text: 'Tentar Novamente', onPress: () => setScanned(false) }]
                );
            } else {
                Alert.alert(
                    'Sucesso!',
                    'Cupom validado e resgatado com sucesso!',
                    [{ text: 'OK', onPress: () => setScanned(false) }]
                );
            }
        } catch (error: any) {
            console.error("Erro ao validar cupom (Scanner):", error?.message || error);
            Alert.alert(
                'Erro de Conexão',
                `Não foi possível processar a validação agora: ${error?.message || "Erro desconhecido"}`,
                [{ text: 'Tentar Novamente', onPress: () => setScanned(false) }]
            );
        }
    };

    return (
        <View className="flex-1 bg-black">
            <CameraView
                style={StyleSheet.absoluteFillObject}
                facing="back"
                onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
                barcodeScannerSettings={{
                    barcodeTypes: ['qr'],
                }}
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
