import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function LojistaLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#0d9488',
        tabBarInactiveTintColor: '#9ca3af',
        tabBarStyle: {
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: (Platform.OS === 'ios' ? 88 : 68) + insets.bottom,
          paddingBottom: (Platform.OS === 'ios' ? 28 : 12) + insets.bottom,
          paddingTop: 12,
          paddingHorizontal: 40,
          backgroundColor: '#ffffff',
          borderTopWidth: 0,
          elevation: 12,
        },
        tabBarShowLabel: true,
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
          title: 'Minha Loja',
          tabBarIcon: ({ color, focused }) => (
            <View style={focused ? styles.activeIconWrap : styles.inactiveIconWrap}>
              <FontAwesome name="line-chart" size={22} color={color} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="scanner"
        options={{
          title: '', // Empty title to hide label physically
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.centralButton, focused && styles.centralButtonActive]}>
              <FontAwesome name="camera" size={24} color="#ffffff" />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="criar-cupom"
        options={{ href: null, tabBarStyle: { display: 'none' } }}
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
      <Tabs.Screen
        name="configurar-local"
        options={{ href: null, tabBarStyle: { display: 'none' } }}
      />
      <Tabs.Screen
        name="configurar-loja"
        options={{ href: null, tabBarStyle: { display: 'none' } }}
      />
      <Tabs.Screen
        name="credenciamento"
        options={{ href: null, tabBarStyle: { display: 'none' } }}
      />
      <Tabs.Screen
        name="notificacoes"
        options={{ href: null, tabBarStyle: { display: 'none' } }}
      />
      <Tabs.Screen
        name="publicidade"
        options={{ href: null, tabBarStyle: { display: 'none' } }}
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
    width: 62,
    height: 62,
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
});

