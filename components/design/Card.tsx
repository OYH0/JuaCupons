import React from 'react';
import { Pressable, View, ViewStyle, StyleProp } from 'react-native';
import { useDesignTheme } from '@/contexts/ThemeContext';

type CardProps = {
    children: React.ReactNode;
    onPress?: () => void;
    pad?: number;
    style?: StyleProp<ViewStyle>;
    radius?: number;
};

export function Card({ children, onPress, pad = 16, radius = 18, style }: CardProps) {
    const { palette } = useDesignTheme();
    const baseStyle: ViewStyle = {
        backgroundColor: palette.card,
        borderRadius: radius,
        padding: pad,
        borderWidth: 1,
        borderColor: palette.line,
    };
    if (onPress) {
        return (
            <Pressable onPress={onPress} style={({ pressed }) => [baseStyle, style, pressed && { opacity: 0.85 }]}>
                {children}
            </Pressable>
        );
    }
    return <View style={[baseStyle, style]}>{children}</View>;
}
