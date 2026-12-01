import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { palette } from '@/components/verda-auth';
import { beds } from '@/components/verda-demo';
import { Segments, sheetStyles as ui, VerdaSheet } from '@/components/verda-sheet';

const periods = ['Day', 'Week', 'Year'] as const;
const filters = ['All', ...beds.map((bed) => bed.id)] as const;

const history = {
  Day: {
    labels: ['00', '06', '12', '18', '24'],
    soil: [36, 29, 22, 48, 43], air: [20, 21, 25, 26, 22], humidity: [72, 66, 57, 61, 68],
    captions: ['Dry until watering at 12:44', 'Peak 27° at 15:00', 'In range all day'],
  },
  Week: {
    labels: ['Thu', 'Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed'],
    soil: [58, 52, 45, 35, 27, 22, 44], air: [22, 24, 25, 27, 23, 20, 24], humidity: [66, 73, 88, 80, 67, 64, 72],
    captions: ['Too dry Mon to Tue, 22% at the lowest', '20° to 27°, always in range', 'Condensation risk Sat night'],
  },
  Year: {
    labels: ['Nov', 'Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov'],
    soil: [56, 54, 49, 41, 24, 22, 43], air: [20, 20, 23, 27, 26, 23, 21], humidity: [78, 85, 81, 70, 64, 70, 79],
    captions: ['Driest Jul to Sep, 22% at the lowest', 'Warmest in May, 27° on average', 'Condensation risk in winter'],
  },
};

function ReadingChart({ title, caption, color, series, labels, ticks, unit, threshold, highlight }: {
  title: string; caption: string; color: string; series: number[]; labels: string[];
  ticks: readonly [number, number, number]; unit: string; threshold?: number; highlight?: boolean;
}) {
  const y = (value: number) => 92 - ((value - ticks[2]) / (ticks[0] - ticks[2])) * 84;
  const points = series.map((value, index) => `${5 + index * (270 / (series.length - 1))},${y(value)}`).join(' ');
  const grid = ticks.map((tick) => `<path d="M5 ${y(tick)} H275" stroke="#E1E7E0"/>`).join('');
  const warning = threshold === undefined ? '' : `<path d="M5 ${y(threshold)} H275" stroke="#B3261E" stroke-dasharray="4 4"/>`;
  const shade = highlight ? '<rect x="171" y="8" width="78" height="84" fill="#FFF1D2"/>' : '';
  const graph = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 100" preserveAspectRatio="none">${shade}${grid}${warning}<polyline points="${points}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return (
    <View style={styles.chart}>
      <Text style={ui.note}>{title}</Text>
      <Text style={ui.title}>{caption}</Text>
      <View style={styles.graphRow}>
        <Image source={{ uri: `data:image/svg+xml;base64,${btoa(graph)}` }} contentFit="fill" style={styles.graph} />
        <View style={styles.ticks}>{ticks.map((tick) => <Text key={tick} style={ui.note}>{tick}{unit}</Text>)}</View>
      </View>
      <View style={styles.labels}>{labels.map((label, index) => <Text key={index} style={styles.axis}>{label}</Text>)}</View>
    </View>
  );
}

export default function HistoryScreen() {
  const [period, setPeriod] = useState<(typeof periods)[number]>('Week');
  const [zone, setZone] = useState<(typeof filters)[number]>('B');
  const bed = beds.find((item) => item.id === zone);
  const selected = history[period];
  const soil = zone === 'B' ? selected.soil : selected.soil.map((value) => Math.min(79, value + (bed ? Math.round((bed.soil - 28) / 2) : 17)));
  const air = zone === 'B' ? selected.air : selected.air.map((value) => Math.min(30, value + (bed ? Math.round((bed.temp - 24) / 2) : 0)));
  const humidity = zone === 'B' ? selected.humidity : selected.humidity.map((value) => Math.min(99, value + (bed ? bed.humidity - 68 : 1)));
  const subtitles = zone === 'B' ? selected.captions : [
    `Lowest reading ${Math.min(...soil)}%`,
    `${Math.min(...air)}° to ${Math.max(...air)}°`,
    `Highest reading ${Math.max(...humidity)}%`,
  ];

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
      <ReadingChart title="Soil moisture" caption={subtitles[0]} color="#F3A220" series={soil} labels={selected.labels}
        ticks={[80, 40, 0]} unit="%" threshold={30} highlight={zone === 'B' && period === 'Week'} />
      <ReadingChart title="Air temperature" caption={subtitles[1]} color="#1F8A4C" series={air} labels={selected.labels}
        ticks={[30, 20, 10]} unit="°" threshold={28} />
      <ReadingChart title="Air humidity" caption={subtitles[2]} color="#5596DE" series={humidity} labels={selected.labels}
        ticks={[100, 70, 40]} unit="%" threshold={80} />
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
});
