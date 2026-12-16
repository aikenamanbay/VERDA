import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { palette, screenSpacing } from '@/components/verda-auth';
import { bedArt } from '@/components/verda-beds';
import { formatTemp, toDisplayTemp, useGreenhouse } from '@/data';
import { useLanguage } from '@/i18n';

const filters = ['Heat', 'Water', 'Plants'] as const;
const filterNotes = { Heat: 'Air temperature by zone', Water: 'Soil moisture by zone', Plants: 'Days left to harvest' } as const;

export default function MapScreen() {
  const { t } = useLanguage();
  const { frost } = useLocalSearchParams<{ frost?: string }>();
  const [filter, setFilter] = useState<(typeof filters)[number]>('Heat');
  const [visitedBed, setVisitedBed] = useState<string>();
  const { zones, alerts, settings, forecast, status } = useGreenhouse();
  const night = frost === 'yes';
  const unit = settings.units;
  const riskZones = forecast?.riskZones ?? [];
  const nightNote = forecast ? t('At risk: {zones} · {temp} at {time}', { zones: riskZones.join(', ') || '—', temp: formatTemp(forecast.outdoorLow, unit), time: forecast.lowAt }) : t('No forecast for tonight');
  const scene = night ? require('../../assets/verda/zones/map-night.webp') : require('../../assets/verda/zones/map-day.webp');

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView contentInsetAdjustmentBehavior="never" contentContainerStyle={styles.scroll}>
        <Image source={scene} style={styles.scene} contentFit="cover" />
        <SafeAreaView edges={['top', 'left', 'right']}>
          <View style={[styles.hero, night && styles.nightHero]}>
            {night && (
              <Pressable accessibilityRole="button" accessibilityLabel={t('Back to Cold Night')}
                onPress={() => router.canGoBack() ? router.back() : router.replace('/cold-night')} style={styles.back}>
                <Image source={require('../../assets/verda/alerts/back.png')} style={styles.backIcon} />
              </Pressable>
            )}
            <View>
              <Text accessibilityRole="header" style={styles.heading}>{night ? t('Frost risk map') : t('Greenhouse')}</Text>
              <Text style={styles.heroNote}>{night ? nightNote : t(filterNotes[filter])}</Text>
            </View>
          </View>
          <View style={styles.sheet}>
            {!night && <View style={styles.filters}>
              {filters.map((item) => (
                <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: item === filter }}
                  onPress={() => setFilter(item)} style={[styles.filter, item === filter && styles.active]}>
                  <Text style={styles.filterText}>{t(item)}</Text>
                </Pressable>
              ))}
            </View>}
            {status === 'loading' && <Text style={styles.empty}>{t('Loading beds from Firebase…')}</Text>}
            <View style={styles.grid}>
              {[zones.slice(0, 2), zones.slice(2, 4), zones.slice(4)].filter((row) => row.length).map((row) => (
                <View key={row[0].id} style={styles.row}>
                  {row.map((bed) => {
                    const art = bedArt[bed.id];
                    const zoneAlerts = alerts.filter((alert) => alert.zoneId === bed.id);
                    const hot = zoneAlerts.some((alert) => alert.kind === 'heat' || alert.kind === 'cold');
                    const dry = zoneAlerts.some((alert) => alert.kind === 'dry' || alert.kind === 'wet');
                    const nightLow = forecast?.zoneLows[bed.id];
                    const value = night ? (nightLow === undefined ? '—' : `${toDisplayTemp(nightLow, unit)}°`)
                      : filter === 'Plants' ? t('{n} d', { n: art.daysToHarvest }) : filter === 'Water' ? `${bed.soilMoisture}%` : `${toDisplayTemp(bed.airTemp, unit)}°`;
                    const borderColor = night && riskZones.includes(bed.id) ? '#5596DE'
                      : !night && ((filter === 'Heat' && hot) || (filter === 'Water' && dry)) ? '#FF5B49' : 'transparent';
                    return (
                      <Pressable key={bed.id} accessibilityRole="button" accessibilityState={{ selected: visitedBed === bed.id }}
                        accessibilityLabel={`${t('Zone {zone}', { zone: bed.id })}, ${t(bed.crop)}, ${value}${borderColor === '#FF5B49' ? `, ${t('out of range')}` : ''}`}
                        onPress={() => {
                          setVisitedBed(bed.id);
                          router.push({ pathname: '/zone/[id]', params: { id: bed.id } });
                        }}
                        style={[styles.bed, { borderColor }]}>
                        <Image source={art.map} contentFit="cover" style={StyleSheet.absoluteFill} />
                        {visitedBed === bed.id && <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.visited]} />}
                        <Text style={styles.badge}>{bed.id}</Text>
                        <Text style={styles.value}>{value}</Text>
                        <Text style={styles.crop}>{t(bed.crop)}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
              <View pointerEvents="none" style={styles.aisle} />
              <View style={styles.marker} />
            </View>
          </View>
        </SafeAreaView>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.cream },
  scroll: { paddingBottom: 105 },
  scene: { position: 'absolute', top: -20, left: 0, right: 0, height: 590 },
  hero: { minHeight: 122, paddingHorizontal: screenSpacing.heroInset, paddingTop: 10, gap: 3 },
  nightHero: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' },
  backIcon: { width: 20, height: 20 },
  heading: { fontFamily: 'Onest', fontSize: 26, lineHeight: 31, color: palette.white },
  heroNote: { fontFamily: 'Onest', fontSize: 13, color: palette.white },
  sheet: { padding: screenSpacing.sheetInset, gap: screenSpacing.sectionGap, borderTopLeftRadius: 34, borderTopRightRadius: 34, backgroundColor: palette.cream },
  filters: { padding: 4, flexDirection: 'row', borderRadius: 28, backgroundColor: palette.white },
  filter: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 42, borderRadius: 24 },
  active: { backgroundColor: palette.lime },
  filterText: { fontFamily: 'Onest', fontSize: 13, color: palette.forest },
  grid: { padding: 14, gap: 10, backgroundColor: palette.white, borderRadius: 26 },
  row: { flexDirection: 'row', gap: 36 },
  bed: { flex: 1, minHeight: 128, overflow: 'hidden', borderRadius: 22, borderWidth: 4, backgroundColor: '#146236', paddingHorizontal: 11, paddingVertical: 12, justifyContent: 'flex-end', alignItems: 'flex-start' },
  badge: { fontFamily: 'Onest', color: palette.forest, backgroundColor: palette.white, borderRadius: 16, overflow: 'hidden', paddingVertical: 4, paddingHorizontal: 12, marginBottom: 8 },
  visited: { borderColor: palette.lime, borderWidth: 3, borderRadius: 17 },
  value: { fontFamily: 'Onest', fontSize: 28, lineHeight: 32, color: palette.white },
  crop: { fontFamily: 'Onest', fontSize: 13, color: palette.white },
  aisle: { position: 'absolute', width: 16, top: 14, bottom: 25, left: '50%', marginLeft: -8, borderRadius: 9, backgroundColor: palette.cream, zIndex: -1 },
  empty: { fontFamily: 'Onest', fontSize: 13, color: '#5F6D65', textAlign: 'center' },
  marker: { alignSelf: 'center', width: 56, height: 6, borderRadius: 3, backgroundColor: '#5F6D65' },
});
