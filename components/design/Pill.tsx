import React from 'react';
import { Pressable, Text, View, ViewStyle, StyleProp } from 'react-native';
import { useDesignTheme } from '@/contexts/ThemeContext';

type PillProps = {
    children: React.ReactNode;
    active?: boolean;
    onPress?: () => void;
    icon?: React.ReactNode;
    style?: StyleProp<ViewStyle>;
};

export function Pill({ children, active, onPress, icon, style }: PillProps) {
    const { tokens, dark, palette, fonts } = useDesignTheme();
    // Active: light on dark / dark on light pra contraste forte.
    // Inactive (dark mode): card neutro com line mais clara — no light fica como antes.
    const bg = active
        ? (dark ? tokens.cream : tokens.ink)
        : (dark ? 'rgba(255,255,255,0.06)' : palette.card);
    const fg = active
        ? (dark ? tokens.ink : tokens.cream)
        : palette.ink;
    const borderColor = active
        ? (dark ? tokens.cream : tokens.ink)
        : (dark ? 'rgba(255,255,255,0.14)' : palette.line);
    return (
        <Pressable onPress={onPress} style={({ pressed }) => [{
            flexDirection: 'row', alignItems: 'center',
            paddingHorizontal: 14, paddingVertical: 8,
            borderRadius: 999,
            backgroundColor: bg,
            borderWidth: 1, borderColor,
            opacity: pressed ? 0.85 : 1,
        }, style]}>
            {icon ? <View style={{ marginRight: 6 }}>{icon}</View> : null}
            <Text style={{ color: fg, fontSize: 13, fontFamily: fonts.uiMedium }}>
                {children}
            </Text>
        </Pressable>
    );
}
