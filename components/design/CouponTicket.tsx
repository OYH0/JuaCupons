import React from 'react';
import { Pressable, Text, View, ViewStyle } from 'react-native';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { Ic, Chevron } from './icons';

export type CouponTicketData = {
    id: string;
    title: string;
    desc?: string;
    off: string;          // ex: "50% OFF"
    code: string;
    until?: string;       // ex: "30/04"
    when?: string;        // for redeemed
    ticket?: string;      // for redeemed
};

type CouponTicketProps = {
    coupon: CouponTicketData;
    onPress?: () => void;
    redeemed?: boolean;
    style?: ViewStyle;
};

export function CouponTicket({ coupon, onPress, redeemed, style }: CouponTicketProps) {
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    const bg = palette.card;
    const offBadge = coupon.off.includes('50') ? tokens.purple : tokens.emerald;

    const Wrapper: any = onPress ? Pressable : View;

    return (
        <Wrapper onPress={onPress} style={[{
            flexDirection: 'row', position: 'relative',
            opacity: redeemed ? 0.85 : 1,
        }, style]}>
            {/* Main card */}
            <View style={{
                flex: 1, padding: 16,
                backgroundColor: bg,
                borderWidth: 1, borderColor: palette.line, borderRightWidth: 0,
                borderTopLeftRadius: 16, borderBottomLeftRadius: 16,
            }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 }}>
                    <View style={{
                        paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6,
                        backgroundColor: offBadge,
                    }}>
                        <Text style={{
                            color: '#fff', fontSize: 11, fontFamily: fonts.uiBold, letterSpacing: 0.3,
                        }}>{coupon.off}</Text>
                    </View>
                    <View style={{ flex: 1 }} />
                    {!redeemed && coupon.until ? (
                        <Text style={{ fontSize: 10, color: palette.inkMuted }}>Válido até {coupon.until}</Text>
                    ) : null}
                </View>
                <Text style={{
                    fontFamily: fonts.display, fontSize: 22, color: palette.ink,
                    letterSpacing: -0.5, lineHeight: 24, marginBottom: 6,
                }}>{coupon.title}</Text>
                {coupon.desc ? (
                    <Text style={{ fontSize: 12, color: palette.inkMuted, lineHeight: 17 }}>{coupon.desc}</Text>
                ) : null}
                {redeemed ? (
                    <View style={{
                        marginTop: 12, paddingHorizontal: 12, paddingVertical: 8,
                        borderRadius: 10,
                        backgroundColor: tokens.emeraldSoft,
                        flexDirection: 'row', alignItems: 'center', gap: 6,
                    }}>
                        <Ic.Check size={14} color={tokens.emeraldDeep} />
                        <Text style={{ fontSize: 12, fontFamily: fonts.uiSemiBold, color: tokens.emeraldDeep }}>
                            Resgatado em {coupon.when}
                        </Text>
                    </View>
                ) : (
                    <View style={{
                        marginTop: 14, paddingHorizontal: 16, paddingVertical: 12,
                        borderRadius: 12, backgroundColor: accent,
                        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
                        shadowColor: accent, shadowOpacity: 0.27,
                        shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 4,
                    }}>
                        <Text style={{ color: '#fff', fontFamily: fonts.uiSemiBold, fontSize: 13 }}>
                            Resgatar cupom
                        </Text>
                        <Chevron size={14} color="#fff" />
                    </View>
                )}
            </View>

            {/* Perforated stub */}
            <View style={{
                width: 36,
                backgroundColor: bg,
                borderWidth: 1, borderColor: palette.line, borderLeftWidth: 0,
                borderTopRightRadius: 16, borderBottomRightRadius: 16,
                alignItems: 'center', justifyContent: 'center',
                overflow: 'hidden',
            }}>
                {/* dashed divider — dots stacked since RN borderStyle dashed needs full border */}
                <View style={{ position: 'absolute', left: 0, top: 8, bottom: 8, justifyContent: 'space-between' }}>
                    {Array.from({ length: 12 }).map((_, i) => (
                        <View key={i} style={{ width: 1.5, height: 4, backgroundColor: palette.line }} />
                    ))}
                </View>
                {/* notches */}
                <View style={{
                    position: 'absolute', left: -6, top: -6, width: 12, height: 12,
                    borderRadius: 6, backgroundColor: palette.bg,
                    borderWidth: 1, borderColor: palette.line,
                }} />
                <View style={{
                    position: 'absolute', left: -6, bottom: -6, width: 12, height: 12,
                    borderRadius: 6, backgroundColor: palette.bg,
                    borderWidth: 1, borderColor: palette.line,
                }} />
                {/* vertical code */}
                <Text style={{
                    fontFamily: fonts.mono, fontSize: 9,
                    color: palette.inkMuted, letterSpacing: 2,
                    textTransform: 'uppercase',
                    transform: [{ rotate: '-90deg' }],
                    width: 80, textAlign: 'center',
                }}>
                    {redeemed ? `TICKET ${coupon.ticket}` : coupon.code}
                </Text>
            </View>
        </Wrapper>
    );
}
