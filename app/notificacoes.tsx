import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, ActivityIndicator, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import FontAwesome from '@expo/vector-icons/FontAwesome';

interface Notification {
  id: string;
  type: 'expiring' | 'new';
  title: string;
  subtitle: string;
  icon: string;
  color: string;
}

export default function NotificacoesScreen() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    async function loadNotifications() {
      try {
        const now = new Date();
        const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString();
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
        const notifs: Notification[] = [];

        const { data: expiringCoupons } = await supabase
          .from('coupons')
          .select('id, titulo, data_validade, stores (nome)')
          .gt('quantidade_disponivel', 0)
          .lte('data_validade', threeDaysFromNow)
          .gte('data_validade', now.toISOString())
          .limit(10);

        if (expiringCoupons) {
          expiringCoupons.forEach((c: any) => {
            const daysLeft = Math.ceil((new Date(c.data_validade).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
            notifs.push({
              id: `exp-${c.id}`,
              type: 'expiring',
              title: `${c.titulo} expira ${daysLeft <= 0 ? 'hoje' : `em ${daysLeft} dia${daysLeft > 1 ? 's' : ''}`}!`,
              subtitle: c.stores?.nome || 'Loja parceira',
              icon: 'clock-o',
              color: '#f59e0b',
            });
          });
        }

        const { data: newCoupons } = await supabase
          .from('coupons')
          .select('id, titulo, stores (nome)')
          .gt('quantidade_disponivel', 0)
          .limit(10); // Ignoring created_at because of previous bug

        if (newCoupons) {
          newCoupons.forEach((c: any) => {
            notifs.push({
              id: `new-${c.id}`,
              type: 'new',
              title: `Novo cupom: ${c.titulo}`,
              subtitle: c.stores?.nome || 'Loja parceira',
              icon: 'tag',
              color: '#0d9488',
            });
          });
        }

        setNotifications(notifs);
      } catch (e) {
        console.log('Error notifs', e);
      } finally {
        setLoading(false);
      }
    }
    loadNotifications();
  }, []);

  return (
    <View style={s.container}>
      <View style={[s.header, { paddingTop: insets.top + 16 }]}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <FontAwesome name="arrow-left" size={20} color="#ffffff" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Notificações</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={s.centerBox}>
          <ActivityIndicator size="large" color="#0d9488" />
        </View>
      ) : notifications.length === 0 ? (
        <View style={s.emptyBox}>
          <FontAwesome name="bell-slash-o" size={48} color="#cbd5e1" />
          <Text style={s.emptyText}>Você não tem novas notificações.</Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: 20 }}
          renderItem={({ item }) => (
            <View style={s.card}>
              <View style={[s.iconWrap, { backgroundColor: item.color + '15' }]}>
                <FontAwesome name={item.icon as any} size={22} color={item.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.title}>{item.title}</Text>
                <Text style={s.subtitle}>{item.subtitle}</Text>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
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
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'flex-start' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#ffffff' },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyBox: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 },
  emptyText: { color: '#64748b', fontSize: 16, fontWeight: '500' },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#f1f5f9'
  },
  iconWrap: {
    width: 48, height: 48, borderRadius: 16,
    justifyContent: 'center', alignItems: 'center', marginRight: 16
  },
  title: { fontSize: 15, fontWeight: '700', color: '#1e293b', marginBottom: 4 },
  subtitle: { fontSize: 13, color: '#64748b', fontWeight: '500' }
});
