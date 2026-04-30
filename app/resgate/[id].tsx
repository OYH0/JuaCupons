import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator, Pressable, ScrollView, StatusBar, Text, View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import { redeemCoupon } from '@/lib/redeemCoupon';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { Card, CouponTicket, StoreLogo, Ic, Chevron, useDialog } from '@/components/design';

interface Coupon {
    id: string;
    titulo: string;
    descricao_regras: string;
    data_validade: string;
    desconto_percentual: number | null;
    valor_original: number | null;
    id_loja: string;
    stores: { id: string; nome: string; endereco: string | null; logo_url: string | null } | null;
}

function initialsOf(name: string | null | undefined): string {
    if (!name) return 'JC';
    const w = name.trim().split(/\s+/);
    return (w.length >= 2 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toUpperCase();
}

function colorForId(id: string): string {
    const palette = ['#6B4C93', '#1F9D6B', '#F5B324', '#E85A7A', '#3B6DE0', '#4E3470'];
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    return palette[h % palette.length];
}

type Step = 'confirm' | 'qr' | 'success';

export default function RedeemScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    const dialog = useDialog();

    const [coupon, setCoupon] = useState<Coupon | null>(null);
    const [qrValue, setQrValue] = useState<string | null>(null);
    const [step, setStep] = useState<Step>('confirm');
    const [loading, setLoading] = useState(true);
    const [seconds, setSeconds] = useState(180);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        (async () => {
            try {
                const { data, error } = await supabase
                    .from('coupons')
                    .select('id, titulo, descricao_regras, data_validade, desconto_percentual, valor_original, id_loja, stores (id, nome, endereco, logo_url)')
                    .eq('id', id)
                    .single();
                if (error) throw error;
                setCoupon(data as unknown as Coupon);
            } catch (err: any) {
                dialog.show('Erro', err?.message || 'Cupom não encontrado.');
                router.back();
            } finally {
                setLoading(false);
            }
        })();
    }, [id]);

    useEffect(() => {
        if (step !== 'qr') return;
        const t = setInterval(() => setSeconds(s => Math.max(0, s - 1)), 1000);
        return () => clearInterval(t);
    }, [step]);

    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(seconds % 60).padStart(2, '0');

    const handleGenerateQR = async () => {
        if (!coupon || submitting) return;
        setSubmitting(true);
        const result = await redeemCoupon(coupon.id, {
            onRequireLogin: () => router.replace('/login' as any),
            onRequireSubscription: () => router.replace('/assinatura' as any),
        });
        setSubmitting(false);

        if (result === 'success' || result === 'duplicate') {
            const { data: { session } } = await supabase.auth.getSession();
            if (session?.user) {
                const { data: uc } = await supabase
                    .from('user_coupons')
                    .select('codigo_qr')
                    .eq('id_usuario', session.user.id)
                    .eq('id_cupom', coupon.id)
                    .order('data_resgate', { ascending: false, nullsFirst: false })
                    .limit(1)
                    .maybeSingle();
                if (uc?.codigo_qr) {
                    setQrValue(uc.codigo_qr);
                    setStep('qr');
                }
            }
        }
    };

    if (loading || !coupon) {
        return (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.bg }}>
                <ActivityIndicator size="large" color={accent} />
            </View>
        );
    }

    const store = coupon.stores;
    const storeColor = store ? colorForId(store.id) : accent;
    const storeInitials = initialsOf(store?.nome);
    const off = coupon.desconto_percentual ? `${coupon.desconto_percentual}% OFF` : 'OFERTA';
    const savings = coupon.valor_original && coupon.desconto_percentual
        ? (Number(coupon.valor_original) * Number(coupon.desconto_percentual)) / 100
        : 0;
    const points = 25;
    const untilDate = new Date(coupon.data_validade).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

    if (step === 'success') {
        return (
            <View style={{ flex: 1, backgroundColor: tokens.emeraldDeep, alignItems: 'center', justifyContent: 'center', padding: 24, position: 'relative', overflow: 'hidden' }}>
                <StatusBar barStyle="light-content" />
                {/* Confetti */}
                {Array.from({ length: 22 }).map((_, i) => {
                    const colors = [tokens.amber, tokens.rose, tokens.emeraldSoft, '#fff'];
                    return (
                        <View key={i} style={{
                            position: 'absolute',
                            left: `${(i * 37) % 100}%`,
                            top: `${(i * 53) % 100}%`,
                            width: 6 + (i % 3) * 3, height: 6 + (i % 3) * 3,
                            backgroundColor: colors[i % colors.length],
                            borderRadius: i % 2 ? 999 : 2,
                            transform: [{ rotate: `${i * 37}deg` }],
                            opacity: 0.85,
                        }} />
                    );
                })}
                <View style={{
                    width: 90, height: 90, borderRadius: 45,
                    backgroundColor: 'rgba(255,255,255,0.15)',
                    alignItems: 'center', justifyContent: 'center', marginBottom: 24,
                }}>
                    <View style={{
                        width: 64, height: 64, borderRadius: 32,
                        backgroundColor: '#fff',
                        alignItems: 'center', justifyContent: 'center',
                    }}>
                        <Ic.Check size={36} color={tokens.emeraldDeep} />
                    </View>
                </View>
                <Text style={{ color: '#fff', fontSize: 12, fontFamily: fonts.uiBold, letterSpacing: 1.4, textTransform: 'uppercase', opacity: 0.85 }}>
                    Resgate concluído
                </Text>
                <Text style={{
                    color: '#fff', fontFamily: fonts.displayBold, fontSize: 44, letterSpacing: -1, lineHeight: 46,
                    marginTop: 8, marginBottom: 12, textAlign: 'center',
                }}>
                    {savings > 0
                        ? `Economizou R$ ${savings.toFixed(2).replace('.', ',')}!`
                        : 'Cupom resgatado!'}
                </Text>
                <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 14, fontFamily: fonts.ui, lineHeight: 20, maxWidth: 280, textAlign: 'center' }}>
                    Você ganhou <Text style={{ fontFamily: fonts.uiBold, color: '#fff' }}>+{points} Jua Points</Text>. Continue usando cupons e suba de nível.
                </Text>
                <Pressable
                    onPress={() => router.replace('/(tabs)' as any)}
                    style={({ pressed }) => ({
                        marginTop: 40, paddingHorizontal: 40, paddingVertical: 14, borderRadius: 14,
                        backgroundColor: '#fff', opacity: pressed ? 0.9 : 1,
                    })}
                >
                    <Text style={{ color: tokens.emeraldDeep, fontFamily: fonts.uiBold, fontSize: 14 }}>Voltar para início</Text>
                </Pressable>
                <Pressable
                    onPress={() => router.replace('/(tabs)/wallet' as any)}
                    style={{ marginTop: 12, padding: 10 }}
                >
                    <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, fontFamily: fonts.uiMedium }}>Ver meus cupons</Text>
                </Pressable>
            </View>
        );
    }

    if (step === 'qr' && qrValue) {
        return (
            <View style={{ flex: 1, backgroundColor: palette.bg, paddingTop: insets.top }}>
                <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 20, paddingBottom: 12, alignItems: 'center' }}>
                    <Pressable
                        onPress={() => setStep('confirm')}
                        style={{
                            width: 40, height: 40, borderRadius: 12,
                            backgroundColor: palette.card,
                            borderWidth: 1, borderColor: palette.line,
                            alignItems: 'center', justifyContent: 'center',
                        }}
                    >
                        <Chevron size={18} color={palette.ink} dir="left" />
                    </Pressable>
                    <View style={{
                        flexDirection: 'row', alignItems: 'center', gap: 6,
                        paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999,
                        backgroundColor: tokens.rose,
                    }}>
                        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#fff' }} />
                        <Text style={{ color: '#fff', fontSize: 12, fontFamily: fonts.uiSemiBold }}>
                            Expira em {mm}:{ss}
                        </Text>
                    </View>
                </View>

                <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
                    <View style={{ paddingHorizontal: 20, alignItems: 'center', marginTop: 8 }}>
                        <Text style={{
                            fontSize: 12, color: palette.inkMuted, fontFamily: fonts.uiBold,
                            letterSpacing: 1, textTransform: 'uppercase',
                        }}>Mostre este código</Text>
                        <Text style={{
                            fontFamily: fonts.display, fontSize: 26, color: palette.ink,
                            letterSpacing: -0.4, marginTop: 6, textAlign: 'center',
                        }} numberOfLines={2}>
                            {coupon.titulo}
                        </Text>
                    </View>

                    {/* QR ticket */}
                    <View style={{ paddingHorizontal: 20, paddingTop: 24 }}>
                        <View style={{
                            backgroundColor: '#fff', borderRadius: 24, padding: 24,
                            borderWidth: 2, borderColor: accent,
                            shadowColor: accent, shadowOpacity: 0.2, shadowRadius: 32, shadowOffset: { width: 0, height: 12 }, elevation: 12,
                            position: 'relative', alignItems: 'center',
                        }}>
                            {/* corner markers */}
                            {[
                                { top: 14, left: 14, borderTopWidth: 3, borderLeftWidth: 3 },
                                { top: 14, right: 14, borderTopWidth: 3, borderRightWidth: 3 },
                                { bottom: 14, left: 14, borderBottomWidth: 3, borderLeftWidth: 3 },
                                { bottom: 14, right: 14, borderBottomWidth: 3, borderRightWidth: 3 },
                            ].map((s, i) => (
                                <View key={i} style={[{ position: 'absolute', width: 16, height: 16, borderColor: accent }, s as any]} />
                            ))}

                            <View style={{ marginTop: 16 }}>
                                <QRCode value={qrValue} size={220} backgroundColor="#fff" color={tokens.ink} />
                            </View>

                            <View style={{
                                marginTop: 16, paddingTop: 16, alignItems: 'center', alignSelf: 'stretch',
                                borderTopWidth: 1, borderColor: tokens.line, borderStyle: 'dashed',
                            }}>
                                <Text style={{ fontSize: 11, color: tokens.inkMuted, letterSpacing: 0.6, textTransform: 'uppercase' }}>
                                    Código do cupom
                                </Text>
                                <Text style={{
                                    fontFamily: fonts.mono, fontSize: 18, color: tokens.ink,
                                    letterSpacing: 4, marginTop: 4,
                                }}>
                                    {qrValue.slice(0, 12).toUpperCase()}
                                </Text>
                            </View>
                        </View>

                        {store ? (
                            <Text style={{
                                textAlign: 'center', fontSize: 12, color: palette.inkMuted,
                                marginTop: 16, lineHeight: 18, fontFamily: fonts.ui,
                            }}>
                                {store.nome}{store.endereco ? ` · ${store.endereco}` : ''}{'\n'}
                                Desconto: <Text style={{ color: accent, fontFamily: fonts.uiBold }}>{off}</Text>
                            </Text>
                        ) : null}
                    </View>

                    <View style={{ paddingHorizontal: 20, paddingTop: 24 }}>
                        <Pressable
                            onPress={() => setStep('success')}
                            style={({ pressed }) => ({
                                paddingVertical: 14, borderRadius: 14,
                                backgroundColor: tokens.emerald,
                                flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
                                opacity: pressed ? 0.85 : 1,
                            })}
                        >
                            <Ic.Check size={18} color="#fff" />
                            <Text style={{ color: '#fff', fontSize: 14, fontFamily: fonts.uiBold }}>Marcar como usado</Text>
                        </Pressable>
                    </View>
                </ScrollView>
            </View>
        );
    }

    // Confirm step
    return (
        <View style={{ flex: 1, backgroundColor: palette.bg, paddingTop: insets.top }}>
            <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 20, paddingBottom: 12 }}>
                <Pressable
                    onPress={() => router.back()}
                    style={{
                        width: 40, height: 40, borderRadius: 12,
                        backgroundColor: palette.card,
                        borderWidth: 1, borderColor: palette.line,
                        alignItems: 'center', justifyContent: 'center',
                    }}
                >
                    <Ic.Close size={18} color={palette.ink} />
                </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }} showsVerticalScrollIndicator={false}>
                <View style={{ paddingHorizontal: 20 }}>
                    <Text style={{
                        fontSize: 12, fontFamily: fonts.uiBold, color: accent,
                        letterSpacing: 1.2, textTransform: 'uppercase', marginBottom: 6,
                    }}>Confirmar resgate</Text>
                    <Text style={{
                        fontFamily: fonts.displayBold, fontSize: 36, color: palette.ink,
                        letterSpacing: -0.8, lineHeight: 38,
                    }}>
                        Pronto para{'\n'}economizar?
                    </Text>
                </View>

                <View style={{ padding: 20 }}>
                    <CouponTicket
                        coupon={{
                            id: coupon.id,
                            title: coupon.titulo,
                            desc: coupon.descricao_regras,
                            off, code: coupon.id.slice(0, 10).toUpperCase(),
                            until: untilDate,
                        }}
                    />
                </View>

                {store ? (
                    <View style={{ paddingHorizontal: 20 }}>
                        <Card>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                                <StoreLogo initials={storeInitials} color={storeColor} size={44} radius={12} />
                                <View style={{ flex: 1 }}>
                                    <Text style={{ fontSize: 14, fontFamily: fonts.uiSemiBold, color: palette.ink }}>{store.nome}</Text>
                                    {store.endereco ? (
                                        <Text style={{ fontSize: 11, color: palette.inkMuted }}>{store.endereco}</Text>
                                    ) : null}
                                </View>
                            </View>
                            <View style={{
                                flexDirection: 'row', gap: 12, paddingTop: 14,
                                borderTopWidth: 1, borderColor: palette.line, borderStyle: 'dashed',
                            }}>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ fontSize: 10, color: palette.inkMuted, textTransform: 'uppercase', letterSpacing: 0.4, fontFamily: fonts.uiMedium }}>
                                        Economia
                                    </Text>
                                    <Text style={{ fontFamily: fonts.displayBold, fontSize: 22, color: accent, letterSpacing: -0.5 }}>
                                        {savings > 0 ? `R$ ${savings.toFixed(2).replace('.', ',')}` : off}
                                    </Text>
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ fontSize: 10, color: palette.inkMuted, textTransform: 'uppercase', letterSpacing: 0.4, fontFamily: fonts.uiMedium }}>
                                        Pontos ganhos
                                    </Text>
                                    <Text style={{ fontFamily: fonts.displayBold, fontSize: 22, color: palette.ink, letterSpacing: -0.5 }}>
                                        +{points} pts
                                    </Text>
                                </View>
                            </View>
                        </Card>
                    </View>
                ) : null}

                <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>
                    <View style={{
                        padding: 14, borderRadius: 14,
                        backgroundColor: tokens.amberSoft, borderWidth: 1, borderColor: tokens.amber + '44',
                    }}>
                        <Text style={{ fontFamily: fonts.ui, fontSize: 12, color: tokens.inkSoft, lineHeight: 18 }}>
                            <Text style={{ fontFamily: fonts.uiBold, color: tokens.ink }}>Como usar:</Text>{' '}
                            Mostre o QR Code ao atendente no momento do pagamento. Válido apenas nesta unidade até {untilDate}.
                        </Text>
                    </View>
                </View>

                <View style={{ paddingHorizontal: 20, paddingTop: 24 }}>
                    <Pressable
                        onPress={handleGenerateQR}
                        disabled={submitting}
                        style={({ pressed }) => ({
                            paddingVertical: 16, borderRadius: 14,
                            backgroundColor: tokens.ink,
                            flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
                            opacity: pressed || submitting ? 0.85 : 1,
                            shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6,
                        })}
                    >
                        {submitting
                            ? <ActivityIndicator size="small" color={tokens.cream} />
                            : <Ic.QR size={18} color={tokens.cream} />}
                        <Text style={{ color: tokens.cream, fontSize: 15, fontFamily: fonts.uiSemiBold }}>
                            {submitting ? 'Gerando...' : 'Gerar QR Code de resgate'}
                        </Text>
                    </Pressable>
                </View>
            </ScrollView>
        </View>
    );
}
