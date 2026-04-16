import { supabase } from '@/lib/supabase';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapView, { MapPressEvent, Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import AnimatedHeaderLayout from '../../components/AnimatedHeaderLayout';

export default function ConfigurarLocalScreen() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [coord, setCoord] = useState<{ latitude: number, longitude: number } | null>(null);
    const [storeId, setStoreId] = useState<string | null>(null);

    useEffect(() => {
        async function loadStoreLocation() {
            setLoading(true);
            const { data: { session } } = await supabase.auth.getSession();
            if (session?.user) {
                const { data, error } = await supabase
                    .from('stores')
                    .select('id, latitude, longitude')
                    .eq('id_lojista', session.user.id)
                    .limit(1)
                    .maybeSingle();

                if (data) {
                    setStoreId(data.id);
                    if (data.latitude && data.longitude) {
                        setCoord({ latitude: data.latitude, longitude: data.longitude });
                    }
                }
            }
            setLoading(false);
        }
        loadStoreLocation();
    }, []);

    const handleMapPress = (e: MapPressEvent) => {
        setCoord(e.nativeEvent.coordinate);
    };

    const handleSave = async () => {
        if (!coord || !storeId) {
            Alert.alert("Atenção", "Toque no mapa para definir a localização.");
            return;
        }
        setSaving(true);
        const { error } = await supabase
            .from('stores')
            .update({ latitude: coord.latitude, longitude: coord.longitude })
            .eq('id', storeId);

        setSaving(false);
        if (error) {
            Alert.alert("Erro", "Não foi possível salvar a localização.");
        } else {
            Alert.alert("Sucesso", "Localização salva na rede JuaCupons!", [
                { text: "OK", onPress: () => router.back() }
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
        longitude: -39.317511, // Juazeiro
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
    };

    return (
        <AnimatedHeaderLayout
            title="Localização"
            rightComponent={
                <TouchableOpacity onPress={() => router.back()}>
                    <FontAwesome name="times" size={24} color="#fff" />
                </TouchableOpacity>
            }
        >
            <View style={s.content}>
                <Text style={s.instruction}>
                    Navegue pelo mapa e dê um toque exatamente no telhado da sua loja para fixar nosso exclusivo Pino JuaCupons! Com isso, clientes ao redor te acharão facilmente.
                </Text>

                {loading ? (
                    <View style={s.mapContainer}><ActivityIndicator size="large" color="#0d9488" /></View>
                ) : (
                    <View style={s.mapContainer}>
                        <MapView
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
                                        <View style={s.pulseCircle} />
                                        <FontAwesome name="map-marker" size={48} color="#ef4444" />
                                    </View>
                                </Marker>
                            )}
                        </MapView>
                    </View>
                )}

                <TouchableOpacity
                    style={[s.saveBtn, (!coord || saving) && s.saveBtnDisabled]}
                    activeOpacity={0.8}
                    onPress={handleSave}
                    disabled={saving || !coord || loading}
                >
                    {saving ? <ActivityIndicator color="#fff" /> : <Text style={s.saveBtnText}>Salvar Endereço no Mapa</Text>}
                </TouchableOpacity>
            </View>
        </AnimatedHeaderLayout>
    );
}

const s = StyleSheet.create({
    content: { padding: 20 },
    instruction: { fontSize: 15, color: '#475569', marginBottom: 16, lineHeight: 22, fontWeight: '500' },
    mapContainer: { width: '100%', height: 420, borderRadius: 28, overflow: 'hidden', borderWidth: 4, borderColor: '#ffffff', marginBottom: 20, elevation: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 10 },
    saveBtn: { backgroundColor: '#0d9488', paddingVertical: 18, borderRadius: 20, alignItems: 'center', elevation: 8, shadowColor: '#0d9488', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10 },
    saveBtnDisabled: { backgroundColor: '#cbd5e1', elevation: 0, shadowOpacity: 0 },
    saveBtnText: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
    markerPin: { alignItems: 'center', justifyContent: 'center' },
    pulseCircle: { position: 'absolute', width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(239, 68, 68, 0.4)', bottom: 6 }
});
