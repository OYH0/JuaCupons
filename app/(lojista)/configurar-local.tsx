import { supabase } from '@/lib/supabase';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import MapView, { MapPressEvent, Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import AnimatedHeaderLayout from '../../components/AnimatedHeaderLayout';

type PinConfig = { icon: string; color: string };

const PIN_PRESETS: { icon: any; color: string; label: string }[] = [
    { icon: 'map-marker', color: '#ef4444', label: 'Vermelho' },
    { icon: 'map-marker', color: '#0d9488', label: 'Verde' },
    { icon: 'shopping-bag', color: '#f59e0b', label: 'Sacola' },
    { icon: 'cutlery', color: '#8b5cf6', label: 'Garfo' },
    { icon: 'heart', color: '#ec4899', label: 'Coração' },
    { icon: 'star', color: '#eab308', label: 'Estrela' },
];

const DEFAULT_PIN: PinConfig = { icon: 'map-marker', color: '#ef4444' };

export default function ConfigurarLocalScreen() {
    const router = useRouter();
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
            Alert.alert('Atenção', 'Digite um endereço para buscar.');
            return;
        }
        setSearching(true);
        try {
            const results = await Location.geocodeAsync(address);
            if (results.length === 0) {
                Alert.alert('Nada encontrado', 'Tente um endereço mais completo (rua, número, cidade).');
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
        } catch (err: any) {
            Alert.alert('Erro', 'Não foi possível buscar este endereço.');
        } finally {
            setSearching(false);
        }
    };

    const handleMapPress = (e: MapPressEvent) => {
        setCoord(e.nativeEvent.coordinate);
    };

    const handleSave = async () => {
        if (!coord || !storeId) {
            Alert.alert('Atenção', 'Busque um endereço ou toque no mapa para definir a localização.');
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
            Alert.alert('Erro', 'Não foi possível salvar a localização.');
        } else {
            Alert.alert('Sucesso', 'Localização salva!', [
                { text: 'OK', onPress: () => router.back() }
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

    return (
        <AnimatedHeaderLayout
            title="Localização"
            showHeader
            footer={
                <TouchableOpacity
                    style={[s.saveBtn, (!coord || saving) && s.saveBtnDisabled]}
                    activeOpacity={0.8}
                    onPress={handleSave}
                    disabled={saving || !coord || loading}
                >
                    {saving ? <ActivityIndicator color="#fff" /> : <Text style={s.saveBtnText}>Salvar Endereço no Mapa</Text>}
                </TouchableOpacity>
            }
        >
            <View style={s.section}>
                <Text style={s.instruction}>
                    Digite o endereço da sua loja ou toque no mapa para posicionar o pin.
                </Text>

                <View style={s.searchRow}>
                    <FontAwesome name="search" size={16} color="#94a3b8" style={{ marginLeft: 14 }} />
                    <TextInput
                        style={s.searchInput}
                        placeholder="Rua, número, bairro, cidade"
                        placeholderTextColor="#94a3b8"
                        value={address}
                        onChangeText={setAddress}
                        onSubmitEditing={handleSearch}
                        returnKeyType="search"
                    />
                    <TouchableOpacity style={s.searchBtn} onPress={handleSearch} disabled={searching}>
                        {searching ? <ActivityIndicator color="#fff" size="small" /> : (
                            <Text style={s.searchBtnText}>Buscar</Text>
                        )}
                    </TouchableOpacity>
                </View>
            </View>

            {loading ? (
                <View style={s.mapContainer}><ActivityIndicator size="large" color="#0d9488" /></View>
            ) : (
                <View style={s.mapContainer}>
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
                                <View style={s.markerPin}>
                                    <View style={[s.pulseCircle, { backgroundColor: pin.color + '66' }]} />
                                    <FontAwesome name={pin.icon as any} size={44} color={pin.color} />
                                </View>
                            </Marker>
                        )}
                    </MapView>
                </View>
            )}

            <View style={s.section}>
                <Text style={s.pinLabel}>Personalize o pin da sua loja</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 4 }}>
                    {PIN_PRESETS.map((preset) => {
                        const active = pin.icon === preset.icon && pin.color === preset.color;
                        return (
                            <TouchableOpacity
                                key={`${preset.icon}-${preset.color}`}
                                style={[s.pinOption, active && { borderColor: preset.color, backgroundColor: preset.color + '14' }]}
                                onPress={() => setPin({ icon: preset.icon, color: preset.color })}
                                activeOpacity={0.85}
                            >
                                <FontAwesome name={preset.icon as any} size={22} color={preset.color} />
                                <Text style={[s.pinOptionText, active && { color: preset.color }]}>{preset.label}</Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
            </View>
        </AnimatedHeaderLayout>
    );
}

const s = StyleSheet.create({
    section: { paddingHorizontal: 20, paddingVertical: 16 },
    instruction: { fontSize: 14, color: '#475569', marginBottom: 12, lineHeight: 20, fontWeight: '500' },
    searchRow: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: '#ffffff', borderRadius: 14,
        borderWidth: 1, borderColor: '#e2e8f0',
    },
    searchInput: {
        flex: 1, paddingHorizontal: 12, paddingVertical: 12,
        fontSize: 14, color: '#1f2937', fontWeight: '600',
    },
    searchBtn: {
        backgroundColor: '#0d9488',
        paddingHorizontal: 16, paddingVertical: 12,
        borderTopRightRadius: 14, borderBottomRightRadius: 14,
        justifyContent: 'center', alignItems: 'center',
        minWidth: 78,
    },
    searchBtnText: { color: '#fff', fontWeight: '800', fontSize: 13 },
    mapContainer: {
        width: '100%', height: 340, overflow: 'hidden',
    },
    pinLabel: { fontSize: 14, fontWeight: '800', color: '#1f2937', marginBottom: 8 },
    pinOption: {
        flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        backgroundColor: '#ffffff',
        borderWidth: 2, borderColor: '#e2e8f0',
        borderRadius: 14,
        paddingHorizontal: 14, paddingVertical: 10,
        marginRight: 10,
        minWidth: 78,
    },
    pinOptionText: { color: '#64748b', fontWeight: '700', fontSize: 11, marginTop: 4 },
    saveBtn: {
        marginTop: 16, backgroundColor: '#0d9488',
        paddingVertical: 16, borderRadius: 18, alignItems: 'center',
        elevation: 6, shadowColor: '#0d9488', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8,
    },
    saveBtnDisabled: { backgroundColor: '#cbd5e1', elevation: 0, shadowOpacity: 0 },
    saveBtnText: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
    markerPin: { alignItems: 'center', justifyContent: 'center' },
    pulseCircle: { position: 'absolute', width: 22, height: 22, borderRadius: 11, bottom: 6 },
});
