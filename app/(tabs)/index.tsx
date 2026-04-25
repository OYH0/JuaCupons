import { View, Text, FlatList, ActivityIndicator, Alert, TouchableOpacity, Image, Dimensions, StyleSheet, NativeSyntheticEvent, NativeScrollEvent, Animated, ScrollView } from 'react-native';
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { supabase, resolveStorageUrl } from '@/lib/supabase';
import { useRouter, useFocusEffect } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { useCategories } from '@/hooks/use-categories';
import StoreListCard from '@/components/StoreListCard';
import { fetchCouponCounts } from '@/lib/couponCounts';
import { redeemCoupon } from '@/lib/redeemCoupon';

const CARD_GRADIENTS = [
  ['#064e3b', '#065f46', '#047857'] as const,
  ['#1e1b4b', '#312e81', '#4338ca'] as const,
  ['#4a0404', '#7f1d1d', '#b91c1c'] as const,
];

const PAGE_SIZE = 15;
const { width } = Dimensions.get('window');

interface Store {
  id: string;
  nome: string;
  logo_url: string | null;
  categoria: string | null;
  coupon_count?: number;
}

interface CouponOffer {
  id: string;
  titulo: string;
  data_validade: string;
  banner_url: string | null;
  stores: { nome: string; logo_url: string | null } | null;
}

export default function HomeScreen() {
  const [bannerOffers, setBannerOffers] = useState<CouponOffer[]>([]);
  const [nearbyStores, setNearbyStores] = useState<Store[]>([]);
  const [favoriteStores, setFavoriteStores] = useState<Store[]>([]);
  const [allStores, setAllStores] = useState<Store[]>([]);
  const [allStoresPage, setAllStoresPage] = useState(0);
  const [allStoresHasMore, setAllStoresHasMore] = useState(true);
  const [allStoresLoading, setAllStoresLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [locationName, setLocationName] = useState('Buscando localização...');
  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { categories } = useCategories();
  const isFetchingMore = useRef(false);
  const scrollY = useRef(new Animated.Value(0)).current;

  const topCategories = categories.slice(0, 4);
  const TRANSFORM_START = 30;
  const TRANSFORM_END = 110;

  const bigGridOpacity = scrollY.interpolate({
    inputRange: [0, TRANSFORM_START, TRANSFORM_END],
    outputRange: [1, 0.85, 0],
    extrapolate: 'clamp',
  });
  const bigGridScale = scrollY.interpolate({
    inputRange: [0, TRANSFORM_END],
    outputRange: [1, 0.85],
    extrapolate: 'clamp',
  });
  const bigGridTranslateY = scrollY.interpolate({
    inputRange: [0, TRANSFORM_END],
    outputRange: [0, -20],
    extrapolate: 'clamp',
  });
  const pillRowOpacity = scrollY.interpolate({
    inputRange: [TRANSFORM_START, TRANSFORM_END],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const pillRowTranslateY = scrollY.interpolate({
    inputRange: [TRANSFORM_START, TRANSFORM_END],
    outputRange: [-12, 0],
    extrapolate: 'clamp',
  });

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') { setLocationName('Juazeiro do Norte, CE'); return; }
      try {
        let location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        let geocode = await Location.reverseGeocodeAsync({ latitude: location.coords.latitude, longitude: location.coords.longitude });
        if (geocode?.length > 0) {
          const place = geocode[0];
          const city = place.city || place.subregion || place.district || 'Cidade Desconhecida';
          setLocationName(`${city}${place.region ? ', ' + place.region : ''}`);
        }
      } catch { setLocationName('Localização Indisponível'); }
    })();
  }, []);

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setCurrentUserId(session?.user?.id ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_evt, session) => {
      setCurrentUserId(session?.user?.id ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    async function fetchPublicData() {
      try {
        setErrorMsg(null);

        // Carrossel mostra apenas cupons com campanha de banner ativa e paga
        const nowIso = new Date().toISOString();
        const { data: campaignData, error: campaignError } = await supabase
          .from('banner_campaigns')
          .select('id_cupom, coupons:id_cupom (id, titulo, data_validade, banner_url, stores (nome, logo_url))')
          .eq('status', 'ativa')
          .lte('data_inicio', nowIso)
          .gte('data_fim', nowIso)
          .not('id_cupom', 'is', null)
          .limit(10);
        if (campaignError) throw campaignError;
        const activeBanners = (campaignData ?? [])
          .map((row: any) => row.coupons)
          .filter((c: any) => c && new Date(c.data_validade).getTime() > Date.now())
          .slice(0, 5);
        setBannerOffers(activeBanners as unknown as CouponOffer[]);

        const { data: storeData, error: storeError } = await supabase
          .from('stores')
          .select('id, nome, logo_url, categoria')
          .order('nome', { ascending: true })
          .limit(10);
        if (storeError) throw storeError;
        if (storeData) setNearbyStores(storeData);

        const now = new Date();
        const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString();
        const { count: expiringCount } = await supabase
          .from('coupons')
          .select('id', { count: 'exact', head: true })
          .lte('data_validade', threeDaysFromNow)
          .gte('data_validade', now.toISOString());
        setUnreadCount(expiringCount || 0);
      } catch (err: any) {
        setErrorMsg(err?.message || 'Ocorreu um erro ao carregar as ofertas.');
      } finally {
        setLoading(false);
      }
    }
    fetchPublicData();
  }, []);

  const fetchUserData = useCallback(async (userId: string) => {
    const { data: favData } = await supabase
      .from('store_favorites')
      .select('stores (id, nome, logo_url, categoria)')
      .eq('id_usuario', userId)
      .limit(10);
    const favStores = (favData ?? []).map((f: any) => f.stores).filter(Boolean) as Store[];
    setFavoriteStores(favStores);
  }, []);

  useEffect(() => {
    if (!currentUserId) {
      setFavoriteStores([]);
      return;
    }

    fetchUserData(currentUserId);

    const channel = supabase.channel(`home-user-${currentUserId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'store_favorites', filter: `id_usuario=eq.${currentUserId}` },
        () => fetchUserData(currentUserId)
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [currentUserId, fetchUserData]);

  useFocusEffect(
    useCallback(() => {
      if (currentUserId) fetchUserData(currentUserId);
    }, [currentUserId, fetchUserData])
  );

  const fetchMoreStores = useCallback(async () => {
    if (isFetchingMore.current || !allStoresHasMore || allStoresLoading) return;
    isFetchingMore.current = true;
    setAllStoresLoading(true);
    try {
      const from = allStoresPage * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      const { data, error } = await supabase
        .from('stores')
        .select('id, nome, logo_url, categoria')
        .order('nome', { ascending: true })
        .range(from, to);
      if (error) throw error;
      if (data) {
        const ids = data.map(s => s.id);
        const counts = await fetchCouponCounts(ids);
        const withCounts: Store[] = data.map(s => ({ ...s, coupon_count: counts[s.id] || 0 }));
        setAllStores(prev => [...prev, ...withCounts]);
        setAllStoresPage(prev => prev + 1);
        if (data.length < PAGE_SIZE) setAllStoresHasMore(false);
      }
    } catch { /* silently ignore */ } finally {
      setAllStoresLoading(false);
      isFetchingMore.current = false;
    }
  }, [allStoresPage, allStoresHasMore, allStoresLoading]);

  useEffect(() => { fetchMoreStores(); }, []);

  const bannerRef = useRef<FlatList>(null);
  const activeBannerIndexRef = useRef(0);

  const handleBannerScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / width);
    activeBannerIndexRef.current = idx;
    setActiveBannerIndex(idx);
  }, []);

  const bannerCountForEffect = Math.min(bannerOffers.length, 3);
  useEffect(() => {
    if (bannerCountForEffect <= 1) return;
    const timer = setInterval(() => {
      const next = (activeBannerIndexRef.current + 1) % bannerCountForEffect;
      bannerRef.current?.scrollToOffset({ offset: next * width, animated: true });
    }, 5000);
    return () => clearInterval(timer);
  }, [bannerCountForEffect]);

  const handleCategoryPress = (categoryName: string) => {
    router.push({ pathname: '/(tabs)/categorias', params: { filter: categoryName } } as any);
  };

  const handleStorePress = (storeId: string) => {
    router.push(('/loja/' + storeId) as any);
  };

  const handleRedeemCoupon = (couponId: string) =>
    redeemCoupon(couponId, {
      onRequireLogin: () => router.push('/login' as any),
      onRequireSubscription: () => router.push('/assinatura' as any),
    });

  const bannerCount = Math.min(bannerOffers.length, 3);

  const StoreLogoCard = ({ item, style }: { item: Store; style?: any }) => (
    <TouchableOpacity style={[s.nearbyCard, style]} activeOpacity={0.8} onPress={() => handleStorePress(item.id)}>
      <View style={s.nearbyLogoWrap}>
        {item.logo_url ? (
          <Image source={{ uri: resolveStorageUrl(item.logo_url) }} style={s.nearbyLogo} resizeMode="contain" />
        ) : (
          <View style={s.nearbyLogoPlaceholder}>
            <Text style={s.nearbyLogoLetter}>{item.nome?.charAt(0) || 'L'}</Text>
          </View>
        )}
      </View>
      <Text style={s.nearbyName} numberOfLines={1}>{item.nome || 'Loja'}</Text>
      <Text style={s.nearbyCategory} numberOfLines={1}>{item.categoria || 'Geral'}</Text>
    </TouchableOpacity>
  );

  const LOCATION_ROW_HEIGHT = 64;

  return (
    <View style={s.screen}>
      {/* FIXED LOCATION HEADER */}
      <View style={[s.fixedHeader, { paddingTop: insets.top }]}>
        <View style={s.locationRow}>
          <View style={s.locationPin}>
            <FontAwesome name="map-marker" size={18} color="#ffffff" />
          </View>
          <Text style={s.locationText} numberOfLines={1}>{locationName}</Text>
          <FontAwesome name="angle-down" size={18} color="#6b7280" style={{ marginLeft: 6 }} />
          <View style={{ flex: 1 }} />
          <TouchableOpacity
            onPress={() => { setUnreadCount(0); router.push('/notificacoes' as any); }}
            style={s.bellBtn}
            activeOpacity={0.7}
          >
            <FontAwesome name="bell" size={20} color="#0d9488" />
            {unreadCount > 0 && (
              <View style={s.notifBadge}>
                <Text style={s.notifBadgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* STICKY PILL ROW (fades in on scroll) */}
      <Animated.View
        pointerEvents="box-none"
        style={[
          s.stickyPillRow,
          {
            top: insets.top + LOCATION_ROW_HEIGHT,
            opacity: pillRowOpacity,
            transform: [{ translateY: pillRowTranslateY }],
          },
        ]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 10 }}
        >
          {topCategories.map(cat => (
            <TouchableOpacity
              key={cat.name}
              style={s.pillChip}
              activeOpacity={0.8}
              onPress={() => handleCategoryPress(cat.name)}
            >
              <FontAwesome name={cat.icon} size={13} color={cat.color} style={{ marginRight: 6 }} />
              <Text style={s.pillChipText} numberOfLines={1}>{cat.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </Animated.View>

      <Animated.ScrollView
        contentContainerStyle={{ paddingTop: insets.top + LOCATION_ROW_HEIGHT, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          {
            useNativeDriver: true,
            listener: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
              const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
              if (allStoresHasMore && layoutMeasurement.height + contentOffset.y >= contentSize.height - 300) {
                fetchMoreStores();
              }
            },
          }
        )}
      >
        {/* CATEGORIAS GRANDES - transformam ao scrollar */}
        <Animated.View
          style={[
            s.categoriesRow,
            {
              opacity: bigGridOpacity,
              transform: [{ scale: bigGridScale }, { translateY: bigGridTranslateY }],
            },
          ]}
        >
          {topCategories.map(cat => (
            <TouchableOpacity key={cat.name} style={s.categoryItem} activeOpacity={0.75} onPress={() => handleCategoryPress(cat.name)}>
              <LinearGradient colors={cat.gradient as any} style={s.categoryIcon}>
                <FontAwesome name={cat.icon} size={32} color={cat.color} />
              </LinearGradient>
              <Text style={s.categoryLabel} numberOfLines={2}>{cat.name}</Text>
            </TouchableOpacity>
          ))}
        </Animated.View>

        {/* CARROSSEL DE DESTAQUES */}
      {loading ? (
        <ActivityIndicator size="large" color="#14b8a6" style={{ marginTop: 24 }} />
      ) : errorMsg ? (
        <View style={s.errorBox}><Text style={s.errorText}>{errorMsg}</Text></View>
      ) : (
        <View style={{ marginTop: 24 }}>
          <FlatList
            ref={bannerRef}
            horizontal pagingEnabled showsHorizontalScrollIndicator={false}
            data={bannerOffers.slice(0, 3)}
            keyExtractor={(item) => item.id}
            onScroll={handleBannerScroll}
            scrollEventThrottle={16}
            renderItem={({ item, index }) => (
              <View style={{ width }}>
                <TouchableOpacity activeOpacity={0.9} onPress={() => handleRedeemCoupon(item.id)} style={{ marginHorizontal: 20 }}>
                  {item.banner_url ? (
                    <View style={s.heroCard}>
                      <Image source={{ uri: resolveStorageUrl(item.banner_url) }} style={s.heroBannerImg} resizeMode="cover" />
                      <LinearGradient
                        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.75)'] as any}
                        start={{ x: 0, y: 0.3 }}
                        end={{ x: 0, y: 1 }}
                        style={StyleSheet.absoluteFillObject}
                      />
                      <View style={s.heroBannerFooter}>
                        <View style={{ flex: 1 }}>
                          <Text style={s.heroBannerTitle} numberOfLines={1}>{item.titulo}</Text>
                          <Text style={s.heroBannerStore} numberOfLines={1}>{item.stores?.nome}</Text>
                          <Text style={s.heroBannerDate}>
                            Válido até {new Date(item.data_validade).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                          </Text>
                        </View>
                        {item.stores?.logo_url ? (
                          <Image source={{ uri: resolveStorageUrl(item.stores.logo_url) }} style={s.heroBannerLogo} />
                        ) : null}
                      </View>
                    </View>
                  ) : (
                    <LinearGradient colors={CARD_GRADIENTS[index % CARD_GRADIENTS.length] as any} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.heroCard}>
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
                          <Image source={{ uri: resolveStorageUrl(item.stores.logo_url) }} style={s.heroLogo} resizeMode="cover" />
                        ) : (
                          <View style={s.heroLogoPlaceholder}>
                            <Text style={s.heroLogoLetter}>{item.stores?.nome?.charAt(0) || 'L'}</Text>
                          </View>
                        )}
                      </View>
                    </LinearGradient>
                  )}
                </TouchableOpacity>
              </View>
            )}
          />
          <View style={s.dotsRow}>
            {Array.from({ length: bannerCount }).map((_, i) => (
              <View key={i} style={[s.dot, i === activeBannerIndex && s.dotActive]} />
            ))}
          </View>
        </View>
      )}

      {/* PERTO DE VOCÊ */}
      <Text style={s.sectionTitle}>Perto de Você</Text>
      {nearbyStores.length === 0 && !loading ? (
        <Text style={{ paddingHorizontal: 20, color: '#6b7280' }}>Nenhuma loja encontrada.</Text>
      ) : (
        <FlatList
          horizontal showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingLeft: 20, paddingBottom: 8 }}
          data={nearbyStores}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <StoreLogoCard item={item} />}
        />
      )}

      {/* SUAS FAVORITAS */}
      {favoriteStores.length > 0 && (
        <>
          <View style={s.sectionRow}>
            <Text style={s.sectionTitle}>Suas Favoritas</Text>
            <TouchableOpacity onPress={() => router.push({ pathname: '/(tabs)/lojas', params: { filter: 'Meus Favoritos' } } as any)}>
              <Text style={s.sectionLink}>Ver todas ›</Text>
            </TouchableOpacity>
          </View>
          <FlatList
            horizontal showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingLeft: 20, paddingBottom: 8 }}
            data={favoriteStores}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <StoreLogoCard item={item} />}
          />
        </>
      )}

      {/* TODAS AS LOJAS */}
      <View style={s.sectionRow}>
        <Text style={s.sectionTitle}>Todas as Lojas</Text>
        <TouchableOpacity onPress={() => router.push('/(tabs)/lojas' as any)}>
          <Text style={s.sectionLink}>Ver mais ›</Text>
        </TouchableOpacity>
      </View>
      <View style={s.storeListWrap}>
        {allStores.map(item => (
          <View key={item.id} style={{ marginBottom: 14 }}>
            <StoreListCard item={item} onPress={handleStorePress} />
          </View>
        ))}
      </View>
      {allStoresLoading && <ActivityIndicator size="small" color="#14b8a6" style={{ marginVertical: 16 }} />}
      {!allStoresHasMore && allStores.length > 0 && (
        <Text style={s.endText}>Todas as lojas foram carregadas</Text>
      )}

      </Animated.ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f8fafc' },
  fixedHeader: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    backgroundColor: '#f8fafc',
    zIndex: 20,
  },
  stickyPillRow: {
    position: 'absolute',
    left: 0, right: 0,
    backgroundColor: '#f8fafc',
    zIndex: 15,
    paddingTop: 2,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  pillChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  pillChipText: {
    color: '#334155',
    fontWeight: '700',
    fontSize: 13,
  },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  locationRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, height: 64 },
  locationPin: {
    width: 32, height: 32, borderRadius: 10, backgroundColor: '#14b8a6',
    justifyContent: 'center', alignItems: 'center', marginRight: 10,
    shadowColor: '#14b8a6', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 6, elevation: 4,
  },
  locationText: { color: '#1f2937', fontWeight: '700', fontSize: 17, letterSpacing: -0.2 },

  errorBox: { margin: 20, padding: 20, backgroundColor: '#fef2f2', borderRadius: 20, borderWidth: 1, borderColor: '#fecaca' },
  errorText: { color: '#dc2626', fontWeight: '700', textAlign: 'center' },

  heroCard: {
    height: 220, borderRadius: 28, overflow: 'hidden', flexDirection: 'row',
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.2, shadowRadius: 16, elevation: 12,
  },
  heroCardContent: { flex: 1, padding: 24, justifyContent: 'center' },
  heroTitle: { color: '#fbbf24', fontWeight: '900', fontSize: 38, lineHeight: 42, textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4 },
  heroStore: { color: '#ffffff', fontWeight: '800', fontSize: 26, marginTop: 4, textShadowColor: 'rgba(0,0,0,0.2)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
  heroValidLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '600', marginTop: 16, marginBottom: 4 },
  heroDate: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
  heroLogoWrap: { width: 120, backgroundColor: 'rgba(255,255,255,0.95)', justifyContent: 'center', alignItems: 'center', borderTopLeftRadius: 28, borderBottomLeftRadius: 28 },
  heroLogo: { width: '100%', height: '100%' },
  heroLogoPlaceholder: { width: 80, height: 80, borderRadius: 24, backgroundColor: '#f3f4f6', justifyContent: 'center', alignItems: 'center' },
  heroLogoLetter: { fontSize: 40, fontWeight: '900', color: '#9ca3af' },

  heroBannerImg: { width: '100%', height: '100%' },
  heroBannerFooter: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    paddingHorizontal: 20, paddingVertical: 16,
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  heroBannerTitle: {
    color: '#ffffff', fontWeight: '900', fontSize: 24, letterSpacing: -0.3,
    textShadowColor: 'rgba(0,0,0,0.4)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3,
  },
  heroBannerStore: {
    color: 'rgba(255,255,255,0.95)', fontWeight: '700', fontSize: 14, marginTop: 2,
  },
  heroBannerDate: {
    color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '600', marginTop: 4,
  },
  heroBannerLogo: {
    width: 48, height: 48, borderRadius: 14,
    backgroundColor: '#ffffff', borderWidth: 2, borderColor: 'rgba(255,255,255,0.6)',
  },

  dotsRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 16, gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#d1d5db' },
  dotActive: { width: 24, backgroundColor: '#14b8a6', borderRadius: 6 },

  categoriesRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, marginTop: 14, minHeight: 110 },
  categoryItem: { alignItems: 'center', width: (width - 48) / 4 },
  categoryIcon: {
    width: 72, height: 72, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginBottom: 8,
    shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.08, shadowRadius: 6, elevation: 3,
  },
  categoryLabel: { color: '#1f2937', fontSize: 12, fontWeight: '700', textAlign: 'center', letterSpacing: -0.2, lineHeight: 15 },

  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 20 },
  sectionTitle: { paddingHorizontal: 20, marginTop: 32, marginBottom: 16, fontSize: 22, fontWeight: '900', color: '#111827', letterSpacing: -0.5 },
  sectionLink: { color: '#0d9488', fontWeight: '700', fontSize: 14, marginTop: 16 },

  nearbyCard: { width: 140, marginRight: 14, alignItems: 'center' },
  nearbyLogoWrap: {
    width: 130, height: 130, backgroundColor: '#ffffff', borderRadius: 28, padding: 8,
    justifyContent: 'center', alignItems: 'center', marginBottom: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 4,
    borderWidth: 1, borderColor: '#f1f5f9',
  },
  nearbyLogo: { width: '100%', height: '100%', borderRadius: 20 },
  nearbyLogoPlaceholder: { width: 88, height: 88, backgroundColor: '#f1f5f9', borderRadius: 44, justifyContent: 'center', alignItems: 'center' },
  nearbyLogoLetter: { fontSize: 42, fontWeight: '900', color: '#cbd5e1' },
  nearbyName: { color: '#1f2937', fontWeight: '700', fontSize: 14, textAlign: 'center' },
  nearbyCategory: { color: '#6b7280', fontWeight: '600', fontSize: 11, textAlign: 'center', marginTop: 2 },

  storeListWrap: { paddingHorizontal: 16 },

  endText: { textAlign: 'center', color: '#94a3b8', fontSize: 13, fontWeight: '500', paddingVertical: 16 },

  notifBadge: {
    position: 'absolute', top: -6, right: -8, backgroundColor: '#ef4444',
    borderRadius: 10, minWidth: 18, height: 18, justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: 4, borderWidth: 2, borderColor: '#0f766e',
  },
  notifBadgeText: { color: '#ffffff', fontSize: 10, fontWeight: '800' },
});
