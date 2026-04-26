import React from 'react';
import { View, Text, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useDesignTheme } from '@/contexts/ThemeContext';

type StoreLogoProps = {
    initials: string;
    color: string;
    size?: number;
    radius?: number;
    style?: ViewStyle;
};

export function StoreLogo({ initials, color, size = 52, radius = 14, style }: StoreLogoProps) {
    const { fonts } = useDesignTheme();
    return (
        <LinearGradient
            colors={[color, `${color}dd`]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={[{
                width: size, height: size, borderRadius: radius,
                alignItems: 'center', justifyContent: 'center',
                shadowColor: color, shadowOpacity: 0.2,
                shadowRadius: 12, shadowOffset: { width: 0, height: 4 },
                elevation: 4,
            }, style]}
        >
            <Text style={{
                color: '#fff',
                fontFamily: fonts.displayBold,
                fontSize: Math.round(size * 0.42),
                letterSpacing: -0.8,
            }}>
                {initials}
            </Text>
        </LinearGradient>
    );
}
