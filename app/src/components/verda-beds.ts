// Artwork and plant facts for the six beds. Readings and device states come from Firestore (@/data).
import type { ZoneId } from '@/data';

export const bedArt: Record<ZoneId, { daysToHarvest: number; map: number; hero: number }> = {
  A: { daysToHarvest: 62, map: require('../../assets/verda/zones/bed-A.webp'), hero: require('../../assets/verda/zones/zone-A.webp') },
  B: { daysToHarvest: 9, map: require('../../assets/verda/zones/bed-B.webp'), hero: require('../../assets/verda/zones/zone-B.webp') },
  C: { daysToHarvest: 5, map: require('../../assets/verda/zones/bed-C.webp'), hero: require('../../assets/verda/zones/zone-C.webp') },
  D: { daysToHarvest: 70, map: require('../../assets/verda/zones/bed-D.webp'), hero: require('../../assets/verda/zones/zone-D.webp') },
  E: { daysToHarvest: 16, map: require('../../assets/verda/zones/bed-E.webp'), hero: require('../../assets/verda/zones/zone-E.webp') },
  F: { daysToHarvest: 2, map: require('../../assets/verda/zones/bed-F.webp'), hero: require('../../assets/verda/zones/zone-F.webp') },
};
