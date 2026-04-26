import { Tabs } from 'expo-router';
import React from 'react';
import { View, Pressable, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ic } from '@/components/design';
import { useDesignTheme } from '@/contexts/ThemeContext';

type TabKey = 'index' | 'categorias' | 'lojas' | 'wallet' | 'profile';

const ITEMS: { key: TabKey; label: string; Icon: (typeof Ic)['Home']; primary?: boolean; badge?: boolean }[] = [
  { key: 'index', label: 'Início', Icon: Ic.Home },
  { key: 'categorias', label: 'Categorias', Icon: Ic.Grid },
  { key: 'lojas', label: 'Lojas', Icon: Ic.Store, primary: true },
  { key: 'wallet', label: 'Cupons', Icon: Ic.Ticket, badge: true },
  { key: 'profile', label: 'Perfil', Icon: Ic.User },
];

function CustomTabBar({ state, navigation }: any) {
  const { tokens, dark, accent, palette } = useDesignTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, {
      backgroundColor: dark ? 'rgba(14,14,14,0.94)' : 'rgba(247,244,238,0.94)',
      borderTopColor: palette.line,
      paddingBottom: Math.max(insets.bottom, 16) + 8,
    }]}>
      {state.routes
        .filter((r: any) => ITEMS.some(i => i.key === r.name))
        .map((route: any) => {
          const item = ITEMS.find(i => i.key === route.name)!;
          const idx = state.routes.findIndex((r: any) => r.name === route.name);
          const isFocused = state.index === idx;
          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!isFocused && !event.defaultPrevented) navigation.navigate(route.name);
          };

          if (item.primary) {
            return (
              <Pressable key={route.key} onPress={onPress} style={[styles.fab, {
                backgroundColor: accent,
                shadowColor: accent,
                transform: [{ scale: isFocused ? 1.05 : 1 }],
              }]}>
                <item.Icon size={26} color="#fff" />
              </Pressable>
            );
          }

          const color = isFocused ? accent : (dark ? '#8A807A' : tokens.inkMuted);
          return (
            <Pressable key={route.key} onPress={onPress} style={styles.tabItem}>
              <View>
                <item.Icon size={22} color={color} filled={isFocused} />
                {item.badge ? (
                  <View style={[styles.badge, { borderColor: dark ? tokens.darkBg : tokens.cream, backgroundColor: tokens.rose }]} />
                ) : null}
              </View>
              <Text style={{ color, fontSize: 10, fontFamily: 'Inter_500Medium', marginTop: 4 }}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <CustomTabBar {...props} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="categorias" />
      <Tabs.Screen name="lojas" />
      <Tabs.Screen name="wallet" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    paddingTop: 8,
    borderTopWidth: 1,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  fab: {
    width: 58, height: 58, borderRadius: 20,
    alignItems: 'center', justifyContent: 'center',
    marginTop: -20,
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  badge: {
    position: 'absolute',
    top: -2, right: -2,
    width: 8, height: 8, borderRadius: 4,
    borderWidth: 1.5,
  },
});
