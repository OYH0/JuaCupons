import React from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';

export interface CouponCardProps {
    storeName: string;
    discount: string;
    timeRemaining?: string;
    logoUrl?: string;
    onPress?: () => void;
}

export function CouponCard({ storeName, discount, timeRemaining, logoUrl, onPress }: CouponCardProps) {
    return (
        <View className="bg-white rounded-2xl shadow-sm mb-4 overflow-hidden border border-gray-100">
            <View className="flex-row items-center p-4">
                <View className="w-16 h-16 bg-gray-200 rounded-full mr-4 justify-center items-center">
                    {logoUrl ? (
                        <Image source={{ uri: logoUrl }} className="w-full h-full rounded-full" />
                    ) : (
                        <Text className="text-xl font-bold text-gray-400">{storeName.charAt(0)}</Text>
                    )}
                </View>
                <View className="flex-1">
                    <Text className="text-xl font-bold text-teal-700">{discount}</Text>
                    <Text className="text-lg text-gray-800 font-semibold">{storeName}</Text>
                    {timeRemaining ? (
                        <Text className="text-sm text-gray-500 mt-1">Expira em: {timeRemaining}</Text>
                    ) : (
                        <Text className="text-sm text-gray-500 mt-1">Válido enquanto durar o estoque</Text>
                    )}
                </View>
            </View>
            {/* Botão de Ação */}
            <TouchableOpacity
                className="bg-teal-500 py-3 rounded-xl flex-row justify-center items-center mt-3 mx-4 mb-4"
                onPress={onPress}
            >
                <Text className="text-white font-bold text-base">Resgatar Cupom</Text>
            </TouchableOpacity>
        </View>
    );
}
