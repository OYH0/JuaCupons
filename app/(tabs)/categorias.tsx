import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Dimensions, ActivityIndicator } from 'react-native';
import { supabase } from '@/lib/supabase';
import AnimatedHeaderLayout from '../../components/AnimatedHeaderLayout';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2;

const CATEGORY_COLORS = [
    ['#0f766e', '#14b8a6'],
    ['#1e40af', '#3b82f6'],
    ['#9333ea', '#a855f7'],
    ['#b91c1c', '#ef4444'],
    ['#ca8a04', '#eab308'],
    ['#c2410c', '#f97316'],
];

const CATEGORY_ICONS: Record<string, string> = {
    'Supermercado': 'shopping-cart',
    'Saúde': 'heartbeat',
    'Automotivo': 'car',
    'Educação': 'book',
    'Estética': 'scissors',
    'Beleza': 'paint-brush',
    'Gastronomia': 'cutlery',
    'Restaurante': 'cutlery',
    'Serviços': 'wrench',
    'Tecnologia': 'laptop',
    'Moda': 'shopping-bag',
    'Pet': 'paw',
    'Padaria': 'coffee',
    'Padarias': 'coffee',
};

interface CategoriaData {
    name: string;
    count: number;
}

export default function CategoriasScreen() {
    const router = useRouter();
    const [categorias, setCategorias] = useState<CategoriaData[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchCategories = async () => {
            setLoading(true);
            try {
                // Fetch categories from active stores to show count
                const { data, error } = await supabase.from('stores').select('categoria');
                if (error) throw error;

                const counts: Record<string, number> = {};
                if (data) {
                    data.forEach(item => {
                        const cat = item.categoria || 'Geral';
                        counts[cat] = (counts[cat] || 0) + 1;
                    });
                }

                // Create sorted array
                const catArray = Object.keys(counts).map(k => ({
                    name: k,
                    count: counts[k]
                })).sort((a, b) => b.count - a.count);

                setCategorias(catArray);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        fetchCategories();
    }, []);

    const renderCategory = (item: CategoriaData, index: number) => {
        const gradientColors = CATEGORY_COLORS[index % CATEGORY_COLORS.length];
        const iconName = CATEGORY_ICONS[item.name] || 'tag';

        return (
            <TouchableOpacity 
                key={item.name}
                style={styles.card}
                activeOpacity={0.8}
                onPress={() => router.push(`/lojas?filter=${encodeURIComponent(item.name)}`)}
            >
                <LinearGradient
                    colors={gradientColors as unknown as string[]}
                    style={styles.cardGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                >
                    <View style={styles.iconContainer}>
                        <FontAwesome name={iconName as any} size={24} color={gradientColors[0]} />
                    </View>
                    <Text style={styles.cardTitle} numberOfLines={1}>{item.name}</Text>
                    <Text style={styles.cardSubtitle}>
                        {item.count} loja{item.count > 1 ? 's' : ''}
                    </Text>
                </LinearGradient>
            </TouchableOpacity>
        );
    };

    return (
        <AnimatedHeaderLayout title="Categorias">
            {loading ? (
                <View style={styles.centerBox}>
                    <ActivityIndicator size="large" color="#0d9488" />
                </View>
            ) : categorias.length === 0 ? (
                <View style={styles.centerBox}>
                    <FontAwesome name="folder-open-o" size={48} color="#d1d5db" />
                    <Text style={styles.emptyText}>Nenhuma categoria encontrada.</Text>
                </View>
            ) : (
                <View style={styles.gridContainer}>
                    <View style={styles.grid}>
                        {categorias.map((item, index) => renderCategory(item, index))}
                    </View>
                </View>
            )}
        </AnimatedHeaderLayout>
    );
}

const styles = StyleSheet.create({
    centerBox: {
        marginTop: 60,
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    emptyText: {
        marginTop: 16,
        color: '#9ca3af',
        fontSize: 16,
        fontWeight: '500',
        textAlign: 'center',
    },
    gridContainer: {
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 100,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
    },
    card: {
        width: CARD_WIDTH,
        height: 130,
        borderRadius: 24,
        marginBottom: 16,
        overflow: 'hidden',
        elevation: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
    },
    cardGradient: {
        flex: 1,
        padding: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    iconContainer: {
        width: 48,
        height: 48,
        backgroundColor: '#ffffff',
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
        elevation: 3,
    },
    cardTitle: {
        color: '#ffffff',
        fontSize: 15,
        fontWeight: '800',
        textAlign: 'center',
        marginBottom: 4,
    },
    cardSubtitle: {
        color: 'rgba(255, 255, 255, 0.85)',
        fontSize: 12,
        fontWeight: '600',
    },
});
