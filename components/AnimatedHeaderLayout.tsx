import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useRouter } from 'expo-router';

interface AnimatedHeaderProps {
    title?: string;
    rightComponent?: React.ReactNode;
    headerExtra?: React.ReactNode;
    children: React.ReactNode;
    bgColor?: string;
    maxHeight?: number;
    noTopInset?: boolean;
    showHeader?: boolean;
    footer?: React.ReactNode;
    onEndReached?: () => void;
}

export default function AnimatedHeaderLayout({
    title,
    rightComponent,
    children,
    noTopInset,
    showHeader,
    footer,
    onEndReached,
}: AnimatedHeaderProps) {
    const insets = useSafeAreaInsets();
    const router = useRouter();

    return (
        <View style={styles.container}>
            {showHeader && (
                <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.sideSlot}>
                        <FontAwesome name="arrow-left" size={20} color="#ffffff" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>{title}</Text>
                    <View style={styles.sideSlot}>{rightComponent}</View>
                </View>
            )}
            <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{
                    paddingTop: showHeader || noTopInset ? 0 : insets.top,
                    paddingBottom: footer ? 24 : 120,
                }}
                showsVerticalScrollIndicator={false}
                onScroll={onEndReached ? ({ nativeEvent: { layoutMeasurement, contentOffset, contentSize } }) => {
                    if (layoutMeasurement.height + contentOffset.y >= contentSize.height - 300) {
                        onEndReached();
                    }
                } : undefined}
                scrollEventThrottle={onEndReached ? 16 : 0}
            >
                {children}
            </ScrollView>
            {footer && (
                <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 12 }]}>
                    {footer}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8fafc',
    },
    header: {
        backgroundColor: '#0d9488',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 4,
        zIndex: 10,
    },
    sideSlot: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#ffffff',
    },
    footer: {
        paddingHorizontal: 20,
        paddingTop: 12,
        backgroundColor: '#f8fafc',
        borderTopWidth: 1,
        borderTopColor: '#e2e8f0',
    },
});
