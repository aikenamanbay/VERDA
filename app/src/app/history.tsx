import { Image } from 'expo-image';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { palette } from '@/components/verda-auth';
import { beds } from '@/components/verda-demo';
import { Segments, sheetStyles as ui, VerdaSheet } from '@/components/verda-sheet';
import { cloudErrorMessage, fetchGreenhouseHistory, type HistoryPoint } from '@/data';

const periods = ['Day', 'Week', 'Year'] as const;
const filters = ['All', ...beds.map((bed) => bed.id)] as const;

function chartLabel(date: Date, period: (typeof periods)[number]) {
  if (period === 'Day') return date.toLocaleTimeString('en-GB', { hour: '2-digit' });
  if (period === 'Week') return date.toLocaleDateString('en-GB', { weekday: 'short' });
  return date.toLocaleDateString('en-GB', { month: 'short' });
}

function average(values: number[]) {
  return values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length * 10) / 10 : 0;
}

function buildSeries(points: HistoryPoint[], period: (typeof periods)[number]) {
  const buckets = new Map<number, HistoryPoint[]>();
  for (const point of points) {
    const date = point.timestamp;
    const key = period === 'Day'
      ? new Date(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()).getTime()
      : period === 'Week'
        ? new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
        : new Date(date.getFullYear(), date.getMonth(), 1).getTime();
    buckets.set(key, [...(buckets.get(key) ?? []), point]);
  }
  const rows = [...buckets.entries()].sort((a, b) => a[0] - b[0]).map(([time, items]) => ({
    date: new Date(time),
    soil: average(items.map((item) => item.soilMoisture)),
    air: average(items.map((item) => item.airTemp)),
    humidity: average(items.map((item) => item.airHumidity)),
  }));
  if (rows.length <= 12) return rows;
  const step = (rows.length - 1) / 11;
  return Array.from({ length: 12 }, (_, index) => rows[Math.round(index * step)]);
}

function ReadingChart({ title, color, series, labels, unit, threshold, max, min }: {
  title: string; color: string; series: number[]; labels: string[]; unit: string;
  threshold: number; max: number; min: number;
}) {
  const y = (value: number) => 92 - ((value - min) / (max - min)) * 84;
  const points = series.length > 1
    ? series.map((value, index) => `${5 + index * (270 / (series.length - 1))},${y(value)}`).join(' ')
    : `5,${y(series[0] ?? min)} 275,${y(series[0] ?? min)}`;
  const grid = [max, (max + min) / 2, min].map((tick) => `<path d="M5 ${y(tick)} H275" stroke="#E1E7E0"/>`).join('');
  const warning = `<path d="M5 ${y(threshold)} H275" stroke="#B3261E" stroke-dasharray="4 4"/>`;
  const graph = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 100" preserveAspectRatio="none">${grid}${warning}<polyline points="${points}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return (
    <View style={styles.chart}>
      <Text style={ui.note}>{title}</Text>
      <View style={styles.graphRow}>
        <Image source={{ uri: `data:image/svg+xml;base64,${btoa(graph)}` }} contentFit="fill" style={styles.graph} />
        <View style={styles.ticks}>
          {[max, (max + min) / 2, min].map((tick) => <Text key={tick} style={ui.note}>{Math.round(tick)}{unit}</Text>)}
        </View>
      </View>
      <View style={styles.labels}>{labels.map((label, index) => <Text key={index} style={styles.axis}>{label}</Text>)}</View>
    </View>
  );
}

export default function HistoryScreen() {
  const [period, setPeriod] = useState<(typeof periods)[number]>('Week');
  const [zone, setZone] = useState<(typeof filters)[number]>('B');
  const [points, setPoints] = useState<HistoryPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const bed = beds.find((item) => item.id === zone);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setPoints(await fetchGreenhouseHistory(period, zone));
    } catch (cause) {
      setError(cloudErrorMessage(cause));
      setPoints([]);
    } finally {
      setLoading(false);
    }
  }, [period, zone]);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  const series = useMemo(() => buildSeries(points, period), [points, period]);
  const labels = series.map((item) => chartLabel(item.date, period));
  const soil = series.map((item) => item.soil);
  const air = series.map((item) => item.air);
  const humidity = series.map((item) => item.humidity);

  return (
    <VerdaSheet title="History" subtitle={bed ? `Zone ${bed.id}, ${bed.crop.toLowerCase()}` : 'All zones'} tabs>
      <Segments items={periods} value={period} onChange={setPeriod} />
      <View style={styles.filters}>
        {filters.map((item) => (
          <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: item === zone }}
            onPress={() => setZone(item)} style={[styles.filter, item === zone && styles.selected]}>
            <Text style={item === zone ? styles.selectedText : styles.filterText}>{item}</Text>
          </Pressable>
        ))}
      </View>
      {loading && <ActivityIndicator color={palette.green} />}
      {!!error && <View style={styles.message}><Text style={ui.title}>{error}</Text></View>}
      {!loading && !error && points.length === 0 && (
        <View style={styles.message}>
          <Text style={ui.title}>No stored readings for this period</Text>
          <Text style={ui.note}>History appears after the sensor simulator writes timestamped readings to Firestore.</Text>
        </View>
      )}
      {series.length > 0 && <>
        <Text style={ui.note}>{points.length} stored samples · values grouped by {period.toLowerCase()} · units shown on each axis</Text>
        <ReadingChart title="Soil moisture" color="#F3A220" series={soil} labels={labels}
          min={0} max={100} unit="%" threshold={30} />
        <ReadingChart title="Air temperature" color="#1F8A4C" series={air} labels={labels}
          min={0} max={40} unit="°" threshold={28} />
        <ReadingChart title="Air humidity" color="#5596DE" series={humidity} labels={labels}
          min={0} max={100} unit="%" threshold={80} />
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
  axis: { fontFamily: 'Onest', fontSize: 10, color: '#5F6D65' },
  message: { backgroundColor: palette.white, borderRadius: 24, padding: 18, gap: 6 },
});
