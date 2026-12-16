import { Image } from 'expo-image';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { palette } from '@/components/verda-auth';
import { Segments, sheetStyles as ui, VerdaSheet } from '@/components/verda-sheet';
import { degree, getHistoryChoice, rememberHistoryChoice, toDisplayTemp, toPoints, useGreenhouse, useHistory, zoneIds, type Period, type Point, type ZoneId } from '@/data';
import { useLanguage } from '@/i18n';

const periods: readonly Period[] = ['Day', 'Week'];
const filters = ['All', ...zoneIds] as const;
type Filter = (typeof filters)[number];

function ReadingChart({ title, caption, color, series, labels, ticks, unit, threshold, below }: {
  title: string; caption: string; color: string; series: (number | null)[]; labels: string[];
  ticks: readonly [number, number, number]; unit: string; threshold?: number; below?: boolean;
}) {
  const clampY = (value: number) => Math.min(ticks[0], Math.max(ticks[2], value));
  const y = (value: number) => 92 - ((clampY(value) - ticks[2]) / (ticks[0] - ticks[2])) * 84;
  const x = (index: number) => 5 + index * (270 / Math.max(1, series.length - 1));
  // Gaps in the data break the line instead of joining far-apart readings.
  const segments: string[] = [];
  let current: string[] = [];
  series.forEach((value, index) => {
    if (value === null) { if (current.length) segments.push(current.join(' ')); current = []; return; }
    current.push(`${x(index)},${y(value)}`);
  });
  if (current.length) segments.push(current.join(' '));
  const lines = segments.map((points) => points.includes(' ')
    ? `<polyline points="${points}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<circle cx="${points.split(',')[0]}" cy="${points.split(',')[1]}" r="2.4" fill="${color}"/>`).join('');
  const step = 270 / Math.max(1, series.length - 1);
  const shade = below && threshold !== undefined ? series.map((value, index) => value !== null && value < threshold
    ? `<rect x="${x(index) - step / 2}" y="8" width="${step}" height="84" fill="#FFF1D2"/>` : '').join('') : '';
  const grid = ticks.map((tick) => `<path d="M5 ${y(tick)} H275" stroke="#E1E7E0"/>`).join('');
  const warning = threshold === undefined ? '' : `<path d="M5 ${y(threshold)} H275" stroke="#B3261E" stroke-dasharray="4 4"/>`;
  const graph = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 100" preserveAspectRatio="none">${shade}${grid}${warning}${lines}</svg>`;
  const every = Math.ceil(labels.length / 7);
  return (
    <View style={styles.chart} accessibilityLabel={`${title}. ${caption}`}>
      <Text style={ui.note}>{title}</Text>
      <Text style={ui.title}>{caption}</Text>
      <View style={styles.graphRow}>
        <Image source={{ uri: `data:image/svg+xml;base64,${btoa(graph)}` }} contentFit="fill" style={styles.graph} />
        <View style={styles.ticks}>{ticks.map((tick) => <Text key={tick} style={ui.note}>{tick}{unit}</Text>)}</View>
      </View>
      <View style={styles.labels}>{labels.map((label, index) => index % every === 0
        ? <Text key={index} style={styles.axis}>{label}</Text> : null)}</View>
    </View>
  );
}

const when = (point: Point, period: Period, locale: string) => period === 'Day'
  ? point.start.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  : `${point.start.toLocaleDateString(locale, { weekday: 'short' })} ${point.start.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;

export default function HistoryScreen() {
  const { t, locale } = useLanguage();
  const [period, setPeriodState] = useState<Period>(() => getHistoryChoice().period);
  const [zone, setZoneState] = useState<Filter>(() => getHistoryChoice().zone as Filter);
  const setPeriod = (next: Period) => { rememberHistoryChoice({ period: next }); setPeriodState(next); };
  const setZone = (next: Filter) => { rememberHistoryChoice({ zone: next }); setZoneState(next); };
  const { zones, settings } = useGreenhouse();
  const { state, reload } = useHistory(period);
  const bed = zones.find((item) => item.id === zone);
  const unit = settings.units;
  const limits = bed ? settings.cropProfiles[bed.crop] : settings.cropProfiles.Cucumber;
  const points = state.status === 'ready' ? toPoints(state.readings, zone as ZoneId | 'All', period, state.loadedAt, locale) : [];
  const hasData = points.some((point) => point.soil !== null);
  const soil = points.map((point) => point.soil);
  const air = points.map((point) => (point.air === null ? null : toDisplayTemp(point.air, unit)));
  const humidity = points.map((point) => point.humidity);
  const labels = points.map((point) => point.label);
  const valid = (list: (number | null)[]) => list.filter((value): value is number => value !== null);

  const dryPoints = points.filter((point) => point.soil !== null && point.soil < limits.soilMoistureMin);
  const lowest = points.reduce<Point | null>((low, point) => point.soil !== null && (!low || point.soil < low.soil!) ? point : low, null);
  const soilCaption = !lowest ? '' : dryPoints.length
    ? t('Too dry {from} to {until}, {low}% at the lowest', { from: when(dryPoints[0], period, locale), until: when(dryPoints[dryPoints.length - 1], period, locale), low: lowest.soil! })
    : t('In range, lowest {low}% ({time})', { low: lowest.soil!, time: when(lowest, period, locale) });
  const airValues = valid(air);
  const humidityValues = valid(humidity);
  const airCaption = airValues.length ? t('{from} to {until}', { from: `${Math.min(...airValues)}${degree(unit)}`, until: `${Math.max(...airValues)}${degree(unit)}` }) : '';
  const humidityCaption = humidityValues.length ? t('{from} to {until}', { from: `${Math.min(...humidityValues)}%`, until: `${Math.max(...humidityValues)}%` }) : '';
  const tempTicks = (unit === 'Fahrenheit' ? [104, 68, 32] : [40, 20, 0]) as [number, number, number];

  return (
    <VerdaSheet title={t('History')} subtitle={bed ? t('Zone {zone}, {crop}', { zone: bed.id, crop: t(bed.crop).toLowerCase() }) : t('All zones, average')} tabs>
      <Segments items={periods} value={period} onChange={setPeriod} labels={(item) => t(item)} />
      <View style={styles.filters}>
        {filters.map((item) => (
          <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: item === zone }}
            onPress={() => setZone(item)} style={[styles.filter, item === zone && styles.selected]}>
            <Text style={item === zone ? styles.selectedText : styles.filterText}>{item === 'All' ? t('All') : item}</Text>
          </Pressable>
        ))}
      </View>
      {state.status === 'loading' && <ActivityIndicator color={palette.green} style={styles.state} />}
      {state.status === 'error' && (
        <View style={[styles.chart, styles.state]}>
          <Text accessibilityRole="alert" style={[ui.title, styles.error]}>{state.message}</Text>
          <Pressable accessibilityRole="button" onPress={reload}><Text style={ui.title}>{t('Try again')}</Text></Pressable>
        </View>
      )}
      {state.status === 'ready' && !hasData && (
        <View style={[styles.chart, styles.state]}>
          <Text style={ui.title}>{period === 'Day' ? t('No readings for this day') : t('No readings for this week')}</Text>
          <Text style={ui.note}>{t('The greenhouse has not saved any history here for this period. Try another zone or period.')}</Text>
        </View>
      )}
      {state.status === 'ready' && hasData && <>
        <ReadingChart title={t('Soil moisture')} caption={soilCaption} color="#F3A220" series={soil} labels={labels}
          ticks={[80, 40, 0]} unit="%" threshold={limits.soilMoistureMin} below />
        <ReadingChart title={`${t('Air temperature')}, ${unit === 'Fahrenheit' ? '°F' : '°C'}`} caption={airCaption} color="#1F8A4C" series={air} labels={labels}
          ticks={tempTicks} unit={degree(unit)} threshold={toDisplayTemp(limits.airTempMax, unit)} />
        <ReadingChart title={t('Air humidity')} caption={humidityCaption} color="#5596DE" series={humidity} labels={labels}
          ticks={[100, 70, 40]} unit="%" threshold={limits.humidityMax} />
        <Text style={ui.note}>{period === 'Day' ? t('Each point is a 2-hour average.') : t('Each point is a 6-hour average.')} {t('Dashed line: your limit.')}</Text>
      </>}
    </VerdaSheet>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  filter: { minWidth: 34, minHeight: 34, borderRadius: 17, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  selected: { backgroundColor: palette.forest },
  filterText: { fontFamily: 'Onest', color: palette.forest },
  selectedText: { fontFamily: 'Onest', color: palette.white },
  chart: { backgroundColor: palette.white, borderRadius: 26, padding: 16, gap: 2 },
  graphRow: { flexDirection: 'row', gap: 6, marginTop: 5 },
  graph: { flex: 1, height: 100 },
  ticks: { width: 39, height: 100, justifyContent: 'space-between' },
  labels: { flexDirection: 'row', justifyContent: 'space-between', paddingRight: 45 },
  state: { paddingVertical: 20, gap: 6 },
  error: { color: palette.error },
  axis: { fontFamily: 'Onest', fontSize: 10, color: '#5F6D65' },
});
