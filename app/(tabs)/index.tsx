import { View, Text, FlatList, ActivityIndicator, Alert, TouchableOpacity, Image, Dimensions, StyleSheet, Modal, NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import AnimatedHeaderLayout from '../../components/AnimatedHeaderLayout';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';

const categoryItems = [
  { id: '1', name: 'Supermercado', icon: 'shopping-cart', colors: ['#fff7ed', '#fed7aa'] as const, iconColor: '#ea580c' },
  { id: '2', name: 'Saúde', icon: 'heartbeat', colors: ['#f0fdfa', '#99f6e4'] as const, iconColor: '#0d9488' },
  { id: '3', name: 'Automotivo', icon: 'car', colors: ['#faf5ff', '#e9d5ff'] as const, iconColor: '#9333ea' },
  { id: '4', name: 'Padarias', icon: 'coffee', colors: ['#fefce8', '#fde68a'] as const, iconColor: '#ca8a04' },
];

const CARD_GRADIENTS = [
  ['#064e3b', '#065f46', '#047857'] as const,
  ['#1e1b4b', '#312e81', '#4338ca'] as const,
  ['#4a0404', '#7f1d1d', '#b91c1c'] as const,
];

const { width } = Dimensions.get('window');

interface Store {
  id: string;
  nome: string;
  logo_url: string | null;
  categoria: string | null;
}

interface CouponOffer {
  id: string;
  titulo: string;
  data_validade: string;
  stores: { nome: string; logo_url: string | null } | null;
}

interface Notification {
  id: string;
  type: 'expiring' | 'new';
  title: string;
  subtitle: string;
  icon: string;
  color: string;
}

export default function HomeScreen() {
  const [bannerOffers, setBannerOffers] = useState<CouponOffer[]>([]);
  const [nearbyStores, setNearbyStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [locationName, setLocationName] = useState('Buscando localização...');
  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const router = useRouter();
  const insets = useSafeAreaInsets();

  // Location detection
  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationName('Juazeiro do Norte, CE');
        return;
      }
      try {
        let location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        let geocode = await Location.reverseGeocodeAsync({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude
        });
        if (geocode && geocode.length > 0) {
          const place = geocode[0];
          const city = place.city || place.subregion || place.district || 'Cidade Desconhecida';
          const region = place.region ? place.region : '';
          setLocationName(`${city}${region ? ', ' + region : ''}`);
        } else {
          setLocationName('Localização Desconhecida');
        }
      } catch (error) {
        setLocationName('Localização Indisponível');
      }
    })();
  }, []);

  // Fetch Data
  useEffect(() => {
    async function fetchData() {
      try {
        setErrorMsg(null);

        // Banner: fetch cupons for carousel
        const { data: couponData, error: couponError } = await supabase
          .from('coupons')
          .select(`id, titulo, data_validade, stores (nome, logo_url)`)
          .gt('quantidade_disponivel', 0)
          .order('data_validade', { ascending: true })
          .limit(5);
        if (couponError) throw couponError;
        if (couponData) setBannerOffers(couponData as unknown as CouponOffer[]);

        // Nearby: fetch STORES (not coupons!)
        const { data: storeData, error: storeError } = await supabase
          .from('stores')
          .select('id, nome, logo_url, categoria')
          .order('nome', { ascending: true })
          .limit(10);
        if (storeError) throw storeError;
        if (storeData) setNearbyStores(storeData);

        // Notifications: expiring coupons (<= 3 days) + new coupons (last 7 days)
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
          .limit(5);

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
          .limit(5);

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
        setUnreadCount(notifs.length);

      } catch (err: any) {
        setErrorMsg(err?.message || 'Ocorreu um erro ao carregar as ofertas.');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  // Banner scroll handler for dots
  const handleBannerScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / width);
    setActiveBannerIndex(index);
  }, []);

  // Navigate to category filter
  const handleCategoryPress = (categoryName: string) => {
    router.push({ pathname: '/(tabs)/categorias', params: { filter: categoryName } } as any);
  };

  // Navigate to store page (not coupon redeem!)
  const handleStorePress = (storeId: string) => {
    router.push(('/loja/' + storeId) as any);
  };

  const handleRedeemCoupon = async (couponId: string) => {
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session) {
        Alert.alert('Acesso Restrito', 'Você precisa estar logado para resgatar este cupom.', [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Fazer Login', onPress: () => router.push('/login' as any) }
        ]);
        return;
      }
      const clientId = session.user.id;

      const { data: existing } = await supabase
        .from('user_coupons')
        .select('id')
        .eq('id_usuario', clientId)
        .eq('id_cupom', couponId)
        .limit(1);

      if (existing && existing.length > 0) {
        Alert.alert('Aviso', 'Você já pegou este cupom! Acesse a aba Meus Cupons.');
        return;
      }

      const randomCode = Math.random().toString(36).substring(2, 8).toUpperCase() + '-QR';
      const { error } = await supabase
        .from('user_coupons')
        .insert([{ id_usuario: clientId, id_cupom: couponId, codigo_qr: randomCode, status: 'disponivel' }]);
      if (error) throw error;
      Alert.alert('Maravilha! 🎉', 'O cupom foi pra sua carteira! Acesse a aba Meus Cupons.', [{ text: 'OK' }]);
    } catch (err: any) {
      Alert.alert('Aviso', 'Não foi possível resgatar. Este cupom já pode estar na sua carteira, ou houve erro de rede.');
    }
  };

  const bannerCount = Math.min(bannerOffers.length, 3);

  return (
    <AnimatedHeaderLayout
      title="JuaCupons"
      rightComponent={
        <TouchableOpacity onPress={() => { setUnreadCount(0); router.push('/notificacoes' as any); }}>
          <View>
            <FontAwesome name="bell" size={22} color="#ffffff" />
            {unreadCount > 0 && (
              <View style={s.notifBadge}>
                <Text style={s.notifBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
      }
    >
      {/* LOCALIZAÇÃO */}
      <View style={s.locationRow}>
        <View style={s.locationPin}>
          <FontAwesome name="map-marker" size={18} color="#ffffff" />
        </View>
        <Text style={s.locationText}>{locationName}</Text>
        <FontAwesome name="angle-down" size={18} color="#6b7280" style={{ marginLeft: 6 }} />
      </View>

      {/* CARROSSEL DE DESTAQUES */}
      {loading ? (
        <ActivityIndicator size="large" color="#14b8a6" style={{ marginTop: 24 }} />
      ) : errorMsg ? (
        <View style={s.errorBox}>
          <Text style={s.errorText}>{errorMsg}</Text>
        </View>
      ) : (
        <View>
          <FlatList
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            style={{ marginTop: 8 }}
            data={bannerOffers.slice(0, 3)}
            keyExtractor={(item) => item.id}
            onScroll={handleBannerScroll}
            scrollEventThrottle={16}
            renderItem={({ item, index }) => (
              <View style={{ width }}>
                <TouchableOpacity
                  activeOpacity={0.9}
                  onPress={() => handleRedeemCoupon(item.id)}
                  style={{ marginHorizontal: 20 }}
                >
                  <LinearGradient
                    colors={CARD_GRADIENTS[index % CARD_GRADIENTS.length] as unknown as string[]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={s.heroCard}
                  >
                    <View style={s.heroCardContent}>
                      <Text style={s.heroTitle} numberOfLines={1}>{item.titulo}</Text>
                      <Text style={s.heroStore} numberOfLines={1}>{item.stores?.nome}</Text>
                      <Text style={s.heroValidLabel}>Válido até</Text>
                      <Text style={s.heroDate}>
                        {new Date(item.data_validade).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </Text>
                    </View>
                    <View style={s.heroLogoWrap}>
                      {item.stores?.logo_url ? (
                        <Image source={{ uri: item.stores.logo_url }} style={s.heroLogo} resizeMode="cover" />
                      ) : (
                        <View style={s.heroLogoPlaceholder}>
                          <Text style={s.heroLogoLetter}>{item.stores?.nome?.charAt(0) || 'L'}</Text>
                        </View>
                      )}
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}
          />
          {/* Dots - SYNCED with scroll */}
          <View style={s.dotsRow}>
            {Array.from({ length: bannerCount }).map((_, i) => (
              <View key={i} style={[s.dot, i === activeBannerIndex && s.dotActive]} />
            ))}
          </View>
        </View>
      )}

      {/* CATEGORIAS */}
      <View style={s.categoriesRow}>
        {categoryItems.map(cat => (
          <TouchableOpacity
            key={cat.id}
            style={s.categoryItem}
            activeOpacity={0.75}
            onPress={() => handleCategoryPress(cat.name)}
          >
            <LinearGradient
              colors={cat.colors as unknown as string[]}
              style={s.categoryIcon}
            >
              <FontAwesome name={cat.icon as any} size={36} color={cat.iconColor} />
            </LinearGradient>
            <Text style={s.categoryLabel} numberOfLines={1} adjustsFontSizeToFit>
              {cat.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* PERTO DE VOCÊ */}
      <Text style={s.sectionTitle}>Perto de Você</Text>

      {loading ? (
        <ActivityIndicator size="large" color="#14b8a6" style={{ marginTop: 24 }} />
      ) : nearbyStores.length === 0 ? (
        <Text style={{ paddingHorizontal: 20, color: '#6b7280' }}>Nenhuma loja encontrada.</Text>
      ) : (
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingLeft: 20, paddingBottom: 20 }}
          data={nearbyStores}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={s.nearbyCard}
              activeOpacity={0.8}
              onPress={() => handleStorePress(item.id)}
            >
              <View style={s.nearbyLogoWrap}>
                {item.logo_url ? (
                  <Image source={{ uri: item.logo_url }} style={s.nearbyLogo} resizeMode="contain" />
                ) : (
                  <View style={s.nearbyLogoPlaceholder}>
                    <Text style={s.nearbyLogoLetter}>{item.nome?.charAt(0) || 'L'}</Text>
                  </View>
                )}
              </View>
              <Text style={s.nearbyName} numberOfLines={1}>
                {item.nome || 'Loja'}
              </Text>
              <Text style={s.nearbyCategory} numberOfLines={1}>
                {item.categoria || 'Geral'}
              </Text>
            </TouchableOpacity>
          )}
        />
      )}

    </AnimatedHeaderLayout>
  );
}

const s = StyleSheet.create({
  // Location
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 8,
  },
  locationPin: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#14b8a6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    shadowColor: '#14b8a6',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  locationText: {
    color: '#1f2937',
    fontWeight: '700',
    fontSize: 17,
    letterSpacing: -0.2,
  },

  // Error
  errorBox: {
    margin: 20,
    padding: 20,
    backgroundColor: '#fef2f2',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  errorText: {
    color: '#dc2626',
    fontWeight: '700',
    textAlign: 'center',
  },

  // Hero cards
  heroCard: {
    height: 220,
    borderRadius: 28,
    overflow: 'hidden',
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 12,
  },
  heroCardContent: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  heroTitle: {
    color: '#fbbf24',
    fontWeight: '900',
    fontSize: 38,
    lineHeight: 42,
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  heroStore: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 26,
    marginTop: 4,
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  heroValidLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 4,
  },
  heroDate: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  heroLogoWrap: {
    width: 120,
    backgroundColor: 'rgba(255,255,255,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    borderTopLeftRadius: 28,
    borderBottomLeftRadius: 28,
  },
  heroLogo: {
    width: '100%',
    height: '100%',
  },
  heroLogoPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 24,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroLogoLetter: {
    fontSize: 40,
    fontWeight: '900',
    color: '#9ca3af',
  },

  // Dots
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#d1d5db',
  },
  dotActive: {
    width: 24,
    backgroundColor: '#14b8a6',
    borderRadius: 6,
  },

  // Categories
  categoriesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginTop: 32,
  },
  categoryItem: {
    alignItems: 'center',
    width: (width - 48) / 4,
  },
  categoryIcon: {
    width: 76,
    height: 76,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  categoryLabel: {
    color: '#1f2937',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.2,
  },

  // Section
  sectionTitle: {
    paddingHorizontal: 20,
    marginTop: 32,
    marginBottom: 16,
    fontSize: 22,
    fontWeight: '900',
    color: '#111827',
    letterSpacing: -0.5,
  },

  // Nearby stores
  nearbyCard: {
    width: 140,
    marginRight: 14,
    alignItems: 'center',
  },
  nearbyLogoWrap: {
    width: 130,
    height: 130,
    backgroundColor: '#ffffff',
    borderRadius: 28,
    padding: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  nearbyLogo: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
  },
  nearbyLogoPlaceholder: {
    width: 88,
    height: 88,
    backgroundColor: '#f1f5f9',
    borderRadius: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  nearbyLogoLetter: {
    fontSize: 42,
    fontWeight: '900',
    color: '#cbd5e1',
  },
  nearbyName: {
    color: '#1f2937',
    fontWeight: '700',
    fontSize: 14,
    textAlign: 'center',
  },
  nearbyCategory: {
    color: '#6b7280',
    fontWeight: '600',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 2,
  },

  // Notification badge
  notifBadge: {
    position: 'absolute',
    top: -6,
    right: -8,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: '#0f766e',
  },
  notifBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },

  // Notification modal
  notifOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  notifSheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '75%',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
  },
  notifHandle: {
    width: 40,
    height: 5,
    backgroundColor: '#d1d5db',
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 16,
  },
  notifHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  notifTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1f2937',
  },
  notifEmpty: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  notifEmptyText: {
    color: '#9ca3af',
    fontSize: 15,
    fontWeight: '500',
  },
  notifItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  notifIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  notifItemTitle: {
    color: '#1f2937',
    fontWeight: '700',
    fontSize: 14,
    marginBottom: 2,
  },
  notifItemSub: {
    color: '#6b7280',
    fontSize: 12,
    fontWeight: '500',
  },
  notifTypeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginLeft: 10,
  },
  notifTypeText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
