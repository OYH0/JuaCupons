import { supabase } from '@/lib/supabase';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator, Pressable, ScrollView, Text, TextInput, View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView, { MapPressEvent, Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { Ic, Chevron, useDialog } from '@/components/design';

type PinIconKey = 'Pin' | 'Cart' | 'Coffee' | 'Heart' | 'Star' | 'Sparkle';
type PinConfig = { icon: PinIconKey; color: string };

const PIN_PRESETS: { icon: PinIconKey; color: string; label: string }[] = [
    { icon: 'Pin', color: '#ef4444', label: 'Vermelho' },
    { icon: 'Pin', color: '#1F9D6B', label: 'Verde' },
    { icon: 'Cart', color: '#F5B324', label: 'Sacola' },
    { icon: 'Coffee', color: '#6B4C93', label: 'Café' },
    { icon: 'Heart', color: '#E85A7A', label: 'Coração' },
    { icon: 'Star', color: '#eab308', label: 'Estrela' },
];

const DEFAULT_PIN: PinConfig = { icon: 'Pin', color: '#ef4444' };

export default function ConfigurarLocalScreen() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { tokens, dark, accent, palette, fonts } = useDesignTheme();
    const dialog = useDialog();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [searching, setSearching] = useState(false);
    const [coord, setCoord] = useState<{ latitude: number, longitude: number } | null>(null);
    const [storeId, setStoreId] = useState<string | null>(null);
    const [address, setAddress] = useState('');
    const [pin, setPin] = useState<PinConfig>(DEFAULT_PIN);
    const mapRef = useRef<MapView>(null);

    useEffect(() => {
        async function load() {
            setLoading(true);
            const { data: { session } } = await supabase.auth.getSession();
            if (session?.user) {
                const { data } = await supabase
                    .from('stores')
                    .select('id, latitude, longitude, endereco, pin_config')
                    .eq('id_lojista', session.user.id)
                    .limit(1)
                    .maybeSingle();

                if (data) {
                    setStoreId(data.id);
                    if (data.latitude && data.longitude) {
                        setCoord({ latitude: data.latitude, longitude: data.longitude });
                    }
                    if (data.endereco) setAddress(data.endereco);
                    if (data.pin_config) setPin({ ...DEFAULT_PIN, ...data.pin_config });
                }
            }
            setLoading(false);
        }
        load();
    }, []);

    const handleSearch = async () => {
        if (!address.trim()) {
            dialog.show('Atenção', 'Digite um endereço para buscar.');
            return;
        }
        setSearching(true);
        try {
            const results = await Location.geocodeAsync(address);
            if (results.length === 0) {
                dialog.show('Nada encontrado', 'Tente um endereço mais completo (rua, número, cidade).');
                return;
            }
            const first = results[0];
            const next = { latitude: first.latitude, longitude: first.longitude };
            setCoord(next);
            mapRef.current?.animateToRegion({
                ...next,
                latitudeDelta: 0.005,
                longitudeDelta: 0.005,
            }, 600);
        } catch {
            dialog.show('Erro', 'Não foi possível buscar este endereço.');
        } finally {
            setSearching(false);
        }
    };

    const handleMapPress = (e: MapPressEvent) => {
        setCoord(e.nativeEvent.coordinate);
    };

    const handleSave = async () => {
        if (!coord || !storeId) {
            dialog.show('Atenção', 'Busque um endereço ou toque no mapa para definir a localização.');
            return;
        }
        setSaving(true);
        const { error } = await supabase
            .from('stores')
            .update({
                latitude: coord.latitude,
                longitude: coord.longitude,
                endereco: address.trim() || null,
                pin_config: pin,
            })
            .eq('id', storeId);

        setSaving(false);
        if (error) {
            dialog.show('Erro', 'Não foi possível salvar a localização.');
        } else {
            dialog.show('Sucesso', 'Localização salva!', [
                { text: 'OK', onPress: () => router.back() },
            ]);
        }
    };

    const initialRegion = coord ? {
        latitude: coord.latitude,
        longitude: coord.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
    } : {
        latitude: -7.213601,
        longitude: -39.317511,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
    };

    const PinIcon = Ic[pin.icon];

    return (
        <View style={{ flex: 1, backgroundColor: palette.bg }}>
            <StatusBar style={dark ? 'light' : 'dark'} />

            <View style={{
                paddingTop: insets.top, backgroundColor: palette.bg,
                borderBottomWidth: 1, borderBottomColor: palette.line + '33',
            }}>
                <View style={{
                    flexDirection: 'row', alignItems: 'center',
                    paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16, gap: 12,
                }}>
                    <Pressable
                        onPress={() => router.back()}
                        style={({ pressed }) => ({
                            width: 40, height: 40, borderRadius: 12,
                            backgroundColor: palette.card,
                            borderWidth: 1, borderColor: palette.line,
                            alignItems: 'center', justifyContent: 'center',
                            opacity: pressed ? 0.7 : 1,
                        })}
                    >
                        <Chevron size={18} color={palette.ink} dir="left" />
                    </Pressable>
                    <Text style={{
                        fontFamily: fonts.display, fontSize: 24, color: palette.ink,
                        letterSpacing: -0.6, flex: 1,
                    }}>Localização</Text>
                </View>
            </View>

            <ScrollView
                contentContainerStyle={{ paddingBottom: 120 }}
                keyboardShouldPersistTaps="handled"
            >
                <View style={{ paddingHorizontal: 20, paddingTop: 16 }}>
                    <Text style={{
                        fontSize: 13, color: palette.inkMuted, marginBottom: 12,
                        lineHeight: 20, fontFamily: fonts.uiMedium,
                    }}>
                        Digite o endereço da sua loja ou toque no mapa para posicionar o pin.
                    </Text>

                    <View style={{
                        flexDirection: 'row', alignItems: 'center',
                        backgroundColor: palette.card, borderRadius: 14,
                        borderWidth: 1, borderColor: palette.line,
                        paddingLeft: 14,
                    }}>
                        <Ic.Search size={16} color={palette.inkMuted} />
                        <TextInput
                            style={{
                                flex: 1, paddingHorizontal: 10, paddingVertical: 12,
                                fontSize: 14, color: palette.ink, fontFamily: fonts.uiSemiBold,
                            }}
                            placeholder="Rua, número, bairro, cidade"
                            placeholderTextColor={palette.inkMuted}
                            value={address}
                            onChangeText={setAddress}
                            onSubmitEditing={handleSearch}
                            returnKeyType="search"
                        />
                        <Pressable
                            onPress={handleSearch}
                            disabled={searching}
                            style={({ pressed }) => ({
                                backgroundColor: accent,
                                paddingHorizontal: 16, paddingVertical: 12,
                                borderTopRightRadius: 13, borderBottomRightRadius: 13,
                                justifyContent: 'center', alignItems: 'center',
                                minWidth: 78,
                                opacity: pressed ? 0.85 : 1,
                            })}
                        >
                            {searching
                                ? <ActivityIndicator color="#fff" size="small" />
                                : <Text style={{
                                    color: '#fff', fontFamily: fonts.uiBold, fontSize: 13,
                                }}>Buscar</Text>}
                        </Pressable>
                    </View>
                </View>

                {loading ? (
                    <View style={{ width: '100%', height: 340, justifyContent: 'center', alignItems: 'center' }}>
                        <ActivityIndicator size="large" color={accent} />
                    </View>
                ) : (
                    <View style={{ width: '100%', height: 340, overflow: 'hidden', marginTop: 16 }}>
                        <MapView
                            ref={mapRef}
                            style={{ width: '100%', height: '100%' }}
                            initialRegion={initialRegion}
                            onPress={handleMapPress}
                            provider={PROVIDER_GOOGLE}
                        >
                            {coord && (
                                <Marker
                                    coordinate={coord}
                                    draggable
                                    onDragEnd={(e) => setCoord(e.nativeEvent.coordinate)}
                                >
                                    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                                        <View style={{
                                            position: 'absolute', width: 22, height: 22,
                                            borderRadius: 11, bottom: 6, backgroundColor: pin.color + '66',
                                        }} />
                                        <PinIcon size={44} color={pin.color} filled />
                                    </View>
                                </Marker>
                            )}
                        </MapView>
                    </View>
                )}

                <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>
                    <Text style={{
                        fontSize: 11, fontFamily: fonts.uiBold, color: accent,
                        letterSpacing: 0.4, textTransform: 'uppercase', marginBottom: 12,
                    }}>Personalize o pin da sua loja</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 4, gap: 10 }}>
                        {PIN_PRESETS.map((preset) => {
                            const active = pin.icon === preset.icon && pin.color === preset.color;
                            const Pico = Ic[preset.icon];
                            return (
                                <Pressable
                                    key={`${preset.icon}-${preset.color}`}
                                    onPress={() => setPin({ icon: preset.icon, color: preset.color })}
                                    style={({ pressed }) => ({
                                        flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                                        backgroundColor: active ? preset.color + '14' : palette.card,
                                        borderWidth: 2, borderColor: active ? preset.color : palette.line,
                                        borderRadius: 14,
                                        paddingHorizontal: 14, paddingVertical: 10,
                                        minWidth: 78,
                                        opacity: pressed ? 0.85 : 1,
                                    })}
                                >
                                    <Pico size={22} color={preset.color} filled />
                                    <Text style={{
                                        color: active ? preset.color : palette.inkMuted,
                                        fontFamily: fonts.uiBold, fontSize: 11, marginTop: 4,
                                    }}>{preset.label}</Text>
                                </Pressable>
                            );
                        })}
                    </ScrollView>
                </View>
            </ScrollView>

            <View style={{
                position: 'absolute', bottom: 0, left: 0, right: 0,
                paddingHorizontal: 20, paddingBottom: insets.bottom + 16, paddingTop: 12,
                backgroundColor: palette.bg,
                borderTopWidth: 1, borderTopColor: palette.line + '33',
            }}>
                <Pressable
                    onPress={handleSave}
                    disabled={saving || !coord || loading}
                    style={({ pressed }) => ({
                        backgroundColor: !coord ? palette.line : accent,
                        paddingVertical: 16, borderRadius: 16, alignItems: 'center',
                        opacity: pressed ? 0.85 : 1,
                        shadowColor: accent,
                        shadowOpacity: !coord ? 0 : 0.3,
                        shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6,
                    })}
                >
                    {saving
                        ? <ActivityIndicator color="#fff" />
                        : <Text style={{
                            color: '#fff', fontSize: 15, fontFamily: fonts.uiBold,
                            letterSpacing: 0.2,
                        }}>Salvar endereço no mapa</Text>}
                </Pressable>
            </View>
        </View>
    );
}
