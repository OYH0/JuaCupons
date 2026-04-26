import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { Ic, Chevron } from './icons';

type TopLocationProps = {
    city?: string;
    onPress?: () => void;
    onBell?: () => void;
    hasUnread?: boolean;
};

export function TopLocation({
    city = 'Juazeiro do Norte, CE',
    onPress,
    onBell,
    hasUnread = true,
}: TopLocationProps) {
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    return (
        <View style={{
            flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
            paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8,
        }}>
            <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={{
                    width: 36, height: 36, borderRadius: 10,
                    backgroundColor: dark ? `${accent}26` : `${accent}15`,
                    alignItems: 'center', justifyContent: 'center',
                }}>
                    <Ic.Pin size={18} color={accent} />
                </View>
                <View style={{ marginLeft: 10 }}>
                    <Text style={{
                        fontSize: 10, fontFamily: fonts.uiMedium,
                        color: palette.inkMuted, letterSpacing: 0.4,
                        textTransform: 'uppercase',
                    }}>Você está em</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                        <Text style={{
                            fontSize: 14, fontFamily: fonts.uiSemiBold,
                            color: palette.ink, marginRight: 4,
                        }}>{city}</Text>
                        <Chevron size={12} color={palette.ink} dir="down" />
                    </View>
                </View>
            </Pressable>

            <Pressable onPress={onBell} style={{
                width: 40, height: 40, borderRadius: 12,
                backgroundColor: palette.card,
                borderWidth: 1, borderColor: palette.line,
                alignItems: 'center', justifyContent: 'center',
            }}>
                <Ic.Bell size={18} color={palette.ink} />
                {hasUnread ? (
                    <View style={{
                        position: 'absolute', top: 8, right: 8,
                        width: 8, height: 8, borderRadius: 4,
                        backgroundColor: tokens.rose,
                        borderWidth: 1.5, borderColor: palette.card,
                    }} />
                ) : null}
            </Pressable>
        </View>
    );
}
