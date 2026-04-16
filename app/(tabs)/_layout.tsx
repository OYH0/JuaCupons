import { Tabs } from 'expo-router';
import React from 'react';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { View, Platform, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#0d9488', // teal-600 mais vivo
        tabBarInactiveTintColor: '#9ca3af', // gray-400
        tabBarStyle: {
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: (Platform.OS === 'ios' ? 88 : 68) + insets.bottom,
          paddingBottom: (Platform.OS === 'ios' ? 28 : 12) + insets.bottom,
          paddingTop: 12,
          backgroundColor: '#ffffff',
          borderTopWidth: 0,
          elevation: 12,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          letterSpacing: 0.3,
          marginTop: 2,
        },
        tabBarItemStyle: {
          paddingTop: 2,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? styles.activeIconWrap : styles.inactiveIconWrap}>
              <FontAwesome name="home" size={22} color={color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="categorias"
        options={{
          title: 'Categorias',
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? styles.activeIconWrap : styles.inactiveIconWrap}>
              <FontAwesome name="heart-o" size={20} color={color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="lojas"
        options={{
          title: 'Lojas',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.centralButton, focused && styles.centralButtonActive]}>
              <FontAwesome name="list-alt" size={24} color="#ffffff" />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="wallet"
        options={{
          title: 'Meus Cupons',
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? styles.activeIconWrap : styles.inactiveIconWrap}>
              <View>
                <FontAwesome name="ticket" size={20} color={color} />
                <View style={styles.badge} />
              </View>
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? styles.activeIconWrap : styles.inactiveIconWrap}>
              <FontAwesome name="user-o" size={20} color={color} />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  activeIconWrap: {
    width: 48,
    height: 32,
    backgroundColor: 'rgba(13, 148, 136, 0.12)',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inactiveIconWrap: {
    width: 48,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centralButton: {
    top: Platform.OS === 'ios' ? -18 : -16,
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: '#0d9488',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
  },
  centralButtonActive: {
    backgroundColor: '#0f766e',
    transform: [{ scale: 1.05 }],
  },
  badge: {
    position: 'absolute',
    right: -3,
    top: -3,
    backgroundColor: '#ef4444',
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
});
