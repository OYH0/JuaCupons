import React, { useRef } from 'react';
import { View, Text, Animated, Platform, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

interface AnimatedHeaderProps {
    title: string;
    rightComponent?: React.ReactNode;
    headerExtra?: React.ReactNode;
    children: React.ReactNode;
    bgColor?: string;
    maxHeight?: number;
}

// Animated wrapper for LinearGradient
const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);

export default function AnimatedHeaderLayout({
    title,
    rightComponent,
    headerExtra,
    children,
    maxHeight
}: AnimatedHeaderProps) {
    const insets = useSafeAreaInsets();
    const scrollY = useRef(new Animated.Value(0)).current;

    const HAS_EXTRA = !!headerExtra;
    const HEADER_MIN_HEIGHT = 65 + insets.top;
    const HEADER_MAX_HEIGHT = (maxHeight || (HAS_EXTRA ? 180 : 120)) + insets.top;
    const SCROLL_DISTANCE = HEADER_MAX_HEIGHT - HEADER_MIN_HEIGHT;

    const headerHeight = scrollY.interpolate({
        inputRange: [0, SCROLL_DISTANCE],
        outputRange: [HEADER_MAX_HEIGHT, HEADER_MIN_HEIGHT],
        extrapolate: 'clamp',
    });

    const titleScale = scrollY.interpolate({
        inputRange: [0, SCROLL_DISTANCE],
        outputRange: [1, 0.75],
        extrapolate: 'clamp',
    });

    const titleTranslateY = scrollY.interpolate({
        inputRange: [0, SCROLL_DISTANCE],
        outputRange: [25, 6],
        extrapolate: 'clamp',
    });

    const extraOpacity = scrollY.interpolate({
        inputRange: [0, SCROLL_DISTANCE * 0.6],
        outputRange: [1, 0],
        extrapolate: 'clamp',
    });

    return (
        <View style={{ flex: 1, backgroundColor: '#f8fafc' }}>
            <AnimatedLinearGradient
                colors={['#0f766e', '#0d9488', '#14b8a6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[
                    styles.header,
                    {
                        height: headerHeight,
                        paddingTop: insets.top,
                    }
                ]}
            >
                {/* Inner shadow overlay for depth */}
                <View style={styles.headerOverlay} />

                <View style={{ flex: 1, position: 'relative', zIndex: 1 }}>
                    <Animated.View
                        style={{
                            position: 'absolute',
                            left: 0,
                            right: 0,
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            transform: [{ translateY: titleTranslateY }]
                        }}
                    >
                        <Animated.View style={{ transform: [{ scale: titleScale }], transformOrigin: 'left center' }}>
                            <Text style={styles.title}>{title}</Text>
                        </Animated.View>

                        {rightComponent && (
                            <View style={styles.rightComponent}>
                                {rightComponent}
                            </View>
                        )}
                    </Animated.View>

                    {headerExtra && (
                        <Animated.View style={[styles.extraContainer, { opacity: extraOpacity }]}>
                            {headerExtra}
                        </Animated.View>
                    )}
                </View>
            </AnimatedLinearGradient>

            <Animated.ScrollView
                contentContainerStyle={{ paddingTop: HEADER_MAX_HEIGHT, paddingBottom: 120 }}
                showsVerticalScrollIndicator={false}
                onScroll={Animated.event(
                    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
                    { useNativeDriver: false }
                )}
                scrollEventThrottle={16}
            >
                {children}
            </Animated.ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    header: {
        borderBottomLeftRadius: 28,
        borderBottomRightRadius: 28,
        paddingHorizontal: 20,
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 10,
        justifyContent: 'flex-start',
        overflow: 'hidden',
        // Deep shadow
        shadowColor: '#0d9488',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
        elevation: 15,
    },
    headerOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.03)',
        borderBottomLeftRadius: 28,
        borderBottomRightRadius: 28,
    },
    title: {
        color: '#ffffff',
        fontSize: 38,
        fontWeight: '800',
        letterSpacing: -0.5,
        textShadowColor: 'rgba(0,0,0,0.15)',
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 4,
    },
    rightComponent: {
        backgroundColor: 'rgba(255,255,255,0.15)',
        borderRadius: 14,
        padding: 10,
    },
    extraContainer: {
        position: 'absolute',
        bottom: 10,
        left: 0,
        right: 0,
    },
});
