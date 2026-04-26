import {
  View, Text, ScrollView, ActivityIndicator, Pressable, Image,
  StyleSheet, FlatList, NativeSyntheticEvent, NativeScrollEvent, Dimensions,
} from 'react-native';
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { supabase, resolveStorageUrl } from '@/lib/supabase';
import { useRouter, useFocusEffect } from 'expo-router';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import Svg, { Defs, Pattern, Rect, Circle as SvgCircle } from 'react-native-svg';
import { useCategories } from '@/hooks/use-categories';
import { useProfile } from '@/hooks/use-profile';
import { useUserStats } from '@/hooks/use-user-stats';
import { fetchCouponCounts } from '@/lib/couponCounts';
import { useDesignTheme } from '@/contexts/ThemeContext';
import { Card, StoreLogo, TopLocation, StoreRow, Ic, Chevron } from '@/components/design';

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

function initialsOf(name: string | null | undefined): string {
  if (!name) return 'JC';
  const words = name.trim().split(/\s+/);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return words[0].slice(0, 2).toUpperCase();
}

function colorForId(id: string): string {
  const palette = ['#6B4C93', '#1F9D6B', '#F5B324', '#E85A7A', '#3B6DE0', '#4E3470'];
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return palette[h % palette.length];
}

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { tokens, dark, accent, palette, fonts } = useDesignTheme();
  const { categories } = useCategories();
  const { profile, session } = useProfile();
  const { totalSaved, redeemedCount, tier } = useUserStats(session?.user?.id);

  const [bannerOffers, setBannerOffers] = useState<CouponOffer[]>([]);
  const [nearbyStores, setNearbyStores] = useState<Store[]>([]);
  const [favoriteStores, setFavoriteStores] = useState<Store[]>([]);
  const [allStores, setAllStores] = useState<Store[]>([]);
  const [allStoresPage, setAllStoresPage] = useState(0);
  const [allStoresHasMore, setAllStoresHasMore] = useState(true);
  const [allStoresLoading, setAllStoresLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [locationName, setLocationName] = useState('Juazeiro do Norte, CE');
  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  const isFetchingMore = useRef(false);

  // Location
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      try {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const geo = await Location.reverseGeocodeAsync({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
        if (geo?.length > 0) {
          const place = geo[0];
          const city = place.city || place.subregion || place.district || 'Cidade Desconhecida';
          setLocationName(`${city}${place.region ? ', ' + place.region : ''}`);
        }
      } catch { /* keep default */ }
    })();
  }, []);

  // Public data
  useEffect(() => {
    (async () => {
      try {
        setErrorMsg(null);
        const nowIso = new Date().toISOString();
        const { data: campaignData } = await supabase
          .from('banner_campaigns')
          .select('id_cupom, coupons:id_cupom (id, titulo, data_validade, banner_url, stores (nome, logo_url))')
          .eq('status', 'ativa')
          .lte('data_inicio', nowIso)
          .gte('data_fim', nowIso)
          .not('id_cupom', 'is', null)
          .limit(10);
        const banners = (campaignData ?? [])
          .map((row: any) => row.coupons)
          .filter((c: any) => c && new Date(c.data_validade).getTime() > Date.now())
          .slice(0, 5);
        setBannerOffers(banners as unknown as CouponOffer[]);

        const { data: storeData } = await supabase
          .from('stores')
          .select('id, nome, logo_url, categoria')
          .order('nome', { ascending: true })
          .limit(10);
        if (storeData) {
          const counts = await fetchCouponCounts(storeData.map(s => s.id));
          setNearbyStores(storeData.map(s => ({ ...s, coupon_count: counts[s.id] || 0 })) as Store[]);
        }

        const now = new Date();
        const threeDaysFromNow = new Date(now.getTime() + 3 * 86400000).toISOString();
        const { count } = await supabase
          .from('coupons')
          .select('id', { count: 'exact', head: true })
          .lte('data_validade', threeDaysFromNow)
          .gte('data_validade', now.toISOString());
        setUnreadCount(count || 0);
      } catch (err: any) {
        setErrorMsg(err?.message || 'Erro ao carregar.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Favorites
  const fetchFavorites = useCallback(async (userId: string) => {
    const { data: favData } = await supabase
      .from('store_favorites')
      .select('stores (id, nome, logo_url, categoria)')
      .eq('id_usuario', userId)
      .limit(10);
    setFavoriteStores((favData ?? []).map((f: any) => f.stores).filter(Boolean) as Store[]);
  }, []);

  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId) {
      setFavoriteStores([]);
      return;
    }
    fetchFavorites(userId);
    const channel = supabase.channel(`home-fav-${userId}`)
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'store_favorites', filter: `id_usuario=eq.${userId}` },
        () => fetchFavorites(userId))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [session?.user?.id, fetchFavorites]);

  useFocusEffect(useCallback(() => {
    const userId = session?.user?.id;
    if (userId) fetchFavorites(userId);
  }, [session?.user?.id, fetchFavorites]));

  // All stores pagination
  const fetchMoreStores = useCallback(async () => {
    if (isFetchingMore.current || !allStoresHasMore || allStoresLoading) return;
    isFetchingMore.current = true;
    setAllStoresLoading(true);
    try {
      const from = allStoresPage * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      const { data } = await supabase
        .from('stores')
        .select('id, nome, logo_url, categoria')
        .order('nome', { ascending: true })
        .range(from, to);
      if (data) {
        const counts = await fetchCouponCounts(data.map(s => s.id));
        setAllStores(prev => [...prev, ...data.map(s => ({ ...s, coupon_count: counts[s.id] || 0 } as Store))]);
        setAllStoresPage(p => p + 1);
        if (data.length < PAGE_SIZE) setAllStoresHasMore(false);
      }
    } catch { /* swallow */ } finally {
      setAllStoresLoading(false);
      isFetchingMore.current = false;
    }
  }, [allStoresPage, allStoresHasMore, allStoresLoading]);

  useEffect(() => { fetchMoreStores(); }, []);

  // Featured banner rotation
  const bannerRef = useRef<FlatList>(null);
  const activeBannerIndexRef = useRef(0);
  const handleBannerScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / (width - 40));
    activeBannerIndexRef.current = idx;
    setActiveBannerIndex(idx);
  }, []);
  const bannerCount = Math.min(bannerOffers.length, 3);
  useEffect(() => {
    if (bannerCount <= 1) return;
    const t = setInterval(() => {
      const next = (activeBannerIndexRef.current + 1) % bannerCount;
      bannerRef.current?.scrollToOffset({ offset: next * (width - 40), animated: true });
    }, 5000);
    return () => clearInterval(t);
  }, [bannerCount]);

  const handleCategoryPress = (categoryName: string) =>
    router.push({ pathname: '/(tabs)/categorias', params: { filter: categoryName } } as any);
  const handleStorePress = (storeId: string) => router.push(('/loja/' + storeId) as any);
  const handleNotifications = () => { setUnreadCount(0); router.push('/notificacoes' as any); };

  const userName = profile?.nome?.split(' ')[0] ?? 'visitante';

  const featured = bannerOffers[0];
  const featuredColor = featured ? colorForId(featured.id) : tokens.amber;
  const featuredInitials = featured ? initialsOf(featured.stores?.nome) : 'JC';
  const featuredUntil = featured
    ? new Date(featured.data_validade).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
    : '';

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      {/* sticky header */}
      <View style={{
        paddingTop: insets.top, backgroundColor: palette.bg,
        borderBottomWidth: 1, borderBottomColor: palette.line + '33',
      }}>
        <TopLocation
          city={locationName}
          onBell={handleNotifications}
          hasUnread={unreadCount > 0}
        />
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        onScroll={(e) => {
          const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
          if (allStoresHasMore && layoutMeasurement.height + contentOffset.y >= contentSize.height - 300) fetchMoreStores();
        }}
        scrollEventThrottle={400}
      >
        {/* Greeting */}
        <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 20 }}>
          <Text style={{ fontFamily: fonts.display, fontSize: 32, color: palette.ink, letterSpacing: -0.5, lineHeight: 34 }}>
            Oi, {userName}.
          </Text>
          <Text style={{ fontFamily: fonts.ui, fontSize: 15, color: palette.inkMuted, marginTop: 4 }}>
            {totalSaved > 0 ? (
              <>
                Você já economizou{' '}
                <Text style={{ fontFamily: fonts.uiBold, color: accent }}>R$ {totalSaved.toFixed(2).replace('.', ',')}</Text>
                {' '}com a gente.
              </>
            ) : (
              'Veja os cupons em destaque na sua região.'
            )}
          </Text>
        </View>

        {/* Tier hero — derivado de cupons resgatados (real) */}
        {session ? (
          <View style={{ paddingHorizontal: 20 }}>
            <View style={{
              borderRadius: 24, padding: 20, position: 'relative', overflow: 'hidden',
              backgroundColor: palette.card, borderWidth: 1, borderColor: palette.line,
            }}>
              <View style={{
                position: 'absolute', right: -50, top: -50,
                width: 180, height: 180, borderRadius: 90,
                backgroundColor: accent + '28',
              }} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ fontSize: 11, fontFamily: fonts.uiSemiBold, color: palette.inkMuted, letterSpacing: 1.2, textTransform: 'uppercase' }}>
                    Seu nível
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 4, marginBottom: 8 }}>
                    <Text style={{ fontFamily: fonts.displayBold, fontSize: 36, color: accent, letterSpacing: -1, lineHeight: 38 }}>
                      Romeiro {tier.name}
                    </Text>
                  </View>
                </View>
                <View style={{
                  flexDirection: 'row', alignItems: 'center', gap: 4,
                  paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999,
                  backgroundColor: dark ? `${accent}26` : `${accent}15`,
                  borderWidth: 1, borderColor: accent + '33',
                }}>
                  <Ic.Ticket size={12} color={accent} />
                  <Text style={{ fontSize: 11, fontFamily: fonts.uiBold, color: accent, letterSpacing: 0.3 }}>
                    {redeemedCount} {redeemedCount === 1 ? 'cupom' : 'cupons'}
                  </Text>
                </View>
              </View>
              {tier.next ? (
                <View style={{ marginTop: 8 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                    <Text style={{ fontSize: 11, fontFamily: fonts.uiMedium, color: palette.inkMuted }}>
                      Faltam {tier.toNext} {tier.toNext === 1 ? 'cupom' : 'cupons'} para Romeiro {tier.next}
                    </Text>
                    <Text style={{ fontSize: 11, fontFamily: fonts.uiMedium, color: palette.inkMuted }}>
                      {Math.round(tier.progress * 100)}%
                    </Text>
                  </View>
                  <View style={{
                    height: 6, borderRadius: 3, overflow: 'hidden',
                    backgroundColor: dark ? 'rgba(255,255,255,0.08)' : tokens.creamDeep,
                  }}>
                    <View style={{ height: '100%', width: `${tier.progress * 100}%`, backgroundColor: accent }} />
                  </View>
                </View>
              ) : (
                <Text style={{ fontSize: 12, fontFamily: fonts.uiMedium, color: palette.inkMuted, marginTop: 4 }}>
                  Você é o nível mais alto. Continue resgatando.
                </Text>
              )}
            </View>
          </View>
        ) : null}

        {/* 2 stats strip — sequência removida (sem função no backend) */}
        <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 14 }}>
          {[
            { v: `R$ ${totalSaved.toFixed(2).replace('.', ',')}`, l: 'Economizado', Icon: Ic.Tag },
            { v: redeemedCount, l: 'Cupons usados', Icon: Ic.Ticket },
          ].map((stat, i) => (
            <Card key={i} pad={12} radius={14} style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                <stat.Icon size={14} color={accent} />
                <Text style={{ fontSize: 10, color: palette.inkMuted, fontFamily: fonts.uiMedium, letterSpacing: 0.3, textTransform: 'uppercase' }}>
                  {stat.l}
                </Text>
              </View>
              <Text style={{ fontFamily: fonts.display, fontSize: 22, color: palette.ink, letterSpacing: -0.5, lineHeight: 24 }}>
                {stat.v}
              </Text>
            </Card>
          ))}
        </View>

        {/* Featured */}
        <View style={{ paddingTop: 22, paddingHorizontal: 20, paddingBottom: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
            <Text style={{ fontFamily: fonts.display, fontSize: 24, color: palette.ink, letterSpacing: -0.5 }}>Em destaque</Text>
            <Pressable onPress={() => router.push('/(tabs)/lojas' as any)}>
              <Text style={{ color: accent, fontSize: 13, fontFamily: fonts.uiSemiBold }}>Ver todos ›</Text>
            </Pressable>
          </View>

          {loading ? (
            <ActivityIndicator size="large" color={accent} style={{ marginVertical: 24 }} />
          ) : errorMsg ? (
            <Text style={{ color: tokens.rose, fontSize: 13 }}>{errorMsg}</Text>
          ) : featured ? (
            <Pressable
              onPress={() => router.push(('/resgate/' + featured.id) as any)}
              style={{
                borderRadius: 22, overflow: 'hidden',
                aspectRatio: 16 / 10, backgroundColor: featuredColor,
                shadowColor: featuredColor, shadowOpacity: 0.27, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 6,
              }}
            >
              <Svg width="100%" height="100%" style={{ position: 'absolute', opacity: 0.22 }}>
                <Defs>
                  <Pattern id="dots" x="0" y="0" width="22" height="22" patternUnits="userSpaceOnUse">
                    <SvgCircle cx="2" cy="2" r="1.2" fill="#fff" />
                  </Pattern>
                </Defs>
                <Rect width="100%" height="100%" fill="url(#dots)" />
              </Svg>
              <View style={{
                position: 'absolute', right: -30, top: '50%',
                width: 180, height: 180, borderRadius: 90,
                backgroundColor: featuredColor + 'ee',
                alignItems: 'center', justifyContent: 'center',
                transform: [{ translateY: -90 }],
              }}>
                <Text style={{ fontFamily: fonts.displayBold, fontSize: 96, color: '#ffffff22', letterSpacing: -2 }}>{featuredInitials}</Text>
              </View>
              <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 18 }}>
                <View style={{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, backgroundColor: '#fff', marginBottom: 8 }}>
                  <Text style={{ color: featuredColor, fontSize: 11, fontFamily: fonts.uiBold, letterSpacing: 0.4 }}>OFERTA</Text>
                </View>
                <Text style={{ color: '#fff', fontFamily: fonts.display, fontSize: 26, letterSpacing: -0.5, lineHeight: 28 }}>
                  {featured.titulo}
                </Text>
                {featured.stores?.nome ? (
                  <Text style={{ color: '#ffffffd9', fontSize: 12, marginTop: 4, fontFamily: fonts.ui }}>
                    {featured.stores.nome}{featuredUntil ? ` · Válido até ${featuredUntil}` : ''}
                  </Text>
                ) : null}
              </View>
              <View style={{
                position: 'absolute', top: 14, right: 14,
                flexDirection: 'row', alignItems: 'center', gap: 6,
                backgroundColor: '#fff', borderRadius: 10, padding: 6,
              }}>
                <View style={{ width: 18, height: 18, borderRadius: 4, backgroundColor: featuredColor }} />
                <Text style={{ fontSize: 11, fontFamily: fonts.uiSemiBold, color: tokens.ink }}>
                  {featured.stores?.nome ?? 'JuaCupons'}
                </Text>
              </View>
            </Pressable>
          ) : (
            <View style={{
              borderRadius: 22, padding: 24,
              backgroundColor: palette.card, borderWidth: 1, borderColor: palette.line,
              alignItems: 'center',
            }}>
              <Text style={{ color: palette.inkMuted, fontFamily: fonts.ui, fontSize: 13 }}>
                Nenhuma oferta em destaque agora.
              </Text>
            </View>
          )}

          {bannerCount > 1 ? (
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 12 }}>
              {Array.from({ length: bannerCount }).map((_, i) => (
                <View key={i} style={{
                  width: i === activeBannerIndex ? 20 : 6,
                  height: 6, borderRadius: 3,
                  backgroundColor: i === activeBannerIndex ? accent : palette.line,
                }} />
              ))}
            </View>
          ) : null}
        </View>

        {/* Categorias strip */}
        <View style={{ paddingTop: 18, paddingBottom: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingHorizontal: 20, marginBottom: 12 }}>
            <Text style={{ fontFamily: fonts.display, fontSize: 22, color: palette.ink, letterSpacing: -0.5 }}>Categorias</Text>
            <Pressable onPress={() => router.push('/(tabs)/categorias' as any)}>
              <Text style={{ color: accent, fontSize: 13, fontFamily: fonts.uiSemiBold }}>Ver todas ›</Text>
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
            {categories.slice(0, 8).map(cat => (
              <Pressable
                key={cat.name}
                onPress={() => handleCategoryPress(cat.name)}
                style={{
                  width: 132, paddingVertical: 18, paddingHorizontal: 14,
                  alignItems: 'center', gap: 10,
                  backgroundColor: palette.card,
                  borderRadius: 18, borderWidth: 1, borderColor: palette.line,
                }}
              >
                <View style={{
                  width: 52, height: 52, borderRadius: 14,
                  backgroundColor: cat.color + '22',
                  alignItems: 'center', justifyContent: 'center',
                }}>
                  <FontAwesome name={cat.icon} size={26} color={cat.color} />
                </View>
                <Text style={{ fontSize: 13, fontFamily: fonts.uiSemiBold, color: palette.ink, textAlign: 'center' }} numberOfLines={1}>
                  {cat.name}
                </Text>
                <Text style={{ fontSize: 11, color: palette.inkMuted, fontFamily: fonts.uiMedium }}>
                  {cat.count} loja{cat.count !== 1 ? 's' : ''}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Perto de você */}
        <View style={{ paddingTop: 22, paddingHorizontal: 20, paddingBottom: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
            <Text style={{ fontFamily: fonts.display, fontSize: 22, color: palette.ink, letterSpacing: -0.5 }}>
              Perto de você
            </Text>
            <Pressable onPress={() => router.push('/(tabs)/lojas' as any)}>
              <Text style={{ color: accent, fontSize: 13, fontFamily: fonts.uiSemiBold }}>Ver todas ›</Text>
            </Pressable>
          </View>
          <Text style={{ fontSize: 12, color: palette.inkMuted, marginBottom: 14 }}>
            {nearbyStores.length > 0 ? `${nearbyStores.length} encontrada${nearbyStores.length !== 1 ? 's' : ''} em 3 km` : 'Buscando lojas próximas...'}
          </Text>
          <View style={{ gap: 10 }}>
            {nearbyStores.map(s => (
              <StoreRow
                key={s.id}
                store={{
                  id: s.id,
                  name: s.nome,
                  initials: initialsOf(s.nome),
                  color: colorForId(s.id),
                  tag: s.categoria ?? undefined,
                  coupons: s.coupon_count ?? 0,
                  logoUrl: s.logo_url,
                }}
                onPress={() => handleStorePress(s.id)}
              />
            ))}
          </View>
        </View>

        {/* Suas favoritas */}
        {favoriteStores.length > 0 ? (
          <View style={{ paddingTop: 18, paddingBottom: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingHorizontal: 20, marginBottom: 12 }}>
              <Text style={{ fontFamily: fonts.display, fontSize: 22, color: palette.ink, letterSpacing: -0.5 }}>Suas favoritas</Text>
              <Pressable onPress={() => router.push('/(tabs)/lojas' as any)}>
                <Text style={{ color: accent, fontSize: 13, fontFamily: fonts.uiSemiBold }}>Ver todas ›</Text>
              </Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
              {favoriteStores.slice(0, 6).map(fav => (
                <Pressable
                  key={fav.id}
                  onPress={() => handleStorePress(fav.id)}
                  style={{ width: 140 }}
                >
                  <View style={{
                    width: 140, height: 140, borderRadius: 18,
                    backgroundColor: palette.card, borderWidth: 1, borderColor: palette.line,
                    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
                    position: 'relative',
                  }}>
                    {fav.logo_url ? (
                      <Image
                        source={{ uri: resolveStorageUrl(fav.logo_url) }}
                        style={{ width: 80, height: 80, borderRadius: 20 }}
                        resizeMode="contain"
                      />
                    ) : (
                      <StoreLogo initials={initialsOf(fav.nome)} color={colorForId(fav.id)} size={80} radius={20} />
                    )}
                    <View style={{
                      position: 'absolute', top: 8, right: 8,
                      width: 28, height: 28, borderRadius: 14,
                      backgroundColor: 'rgba(255,255,255,0.92)',
                      alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Ic.Heart size={14} color={tokens.rose} filled />
                    </View>
                  </View>
                  <Text style={{ fontSize: 13, fontFamily: fonts.uiSemiBold, color: palette.ink, marginTop: 10 }} numberOfLines={1}>
                    {fav.nome}
                  </Text>
                  <Text style={{ fontSize: 11, color: palette.inkMuted, marginTop: 2 }} numberOfLines={1}>
                    {fav.categoria || 'Loja'}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {allStoresLoading ? (
          <ActivityIndicator size="small" color={accent} style={{ marginTop: 16 }} />
        ) : null}
      </ScrollView>
    </View>
  );
}
