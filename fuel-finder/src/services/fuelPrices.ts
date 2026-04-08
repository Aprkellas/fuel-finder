import type { Station } from '../types';

interface RawStation {
  site_id: string;
  brand: string;
  address: string;
  postcode: string;
  location: { latitude: number; longitude: number };
  prices: Record<string, number>;
}

interface RawFeed {
  last_updated: string;
  stations: RawStation[];
}

const FEEDS = [
  { name: 'asda', url: '/api/fuel/asda' },
  { name: 'bp', url: '/api/fuel/bp' },
  { name: 'morrisons', url: '/api/fuel/morrisons' },
  { name: 'tesco', url: '/api/fuel/tesco' },
  { name: 'sainsburys', url: '/api/fuel/sainsburys' },
  { name: 'mfg', url: '/api/fuel/mfg' },
  { name: 'sgn', url: '/api/fuel/sgn' },
  { name: 'rontec', url: '/api/fuel/rontec' },
  { name: 'jet', url: '/api/fuel/jet' },
  { name: 'esso', url: '/api/fuel/esso' },
];

function isValidPrice(p: number): boolean {
  return p > 50 && p < 500;
}

function normalizeStation(raw: RawStation, feedName: string): Station {
  const fuelPrices: Station['fuelPrices'] = [];

  if (raw.prices.E10 && isValidPrice(raw.prices.E10)) {
    fuelPrices.push({
      type: 'REGULAR_UNLEADED',
      price: raw.prices.E10,
      currencyCode: 'GBP',
    });
  }

  if (raw.prices.B7 && isValidPrice(raw.prices.B7)) {
    fuelPrices.push({
      type: 'DIESEL',
      price: raw.prices.B7,
      currencyCode: 'GBP',
    });
  }

  return {
    id: `${feedName}_${raw.site_id}`,
    name: raw.brand || 'Fuel Station',
    address: raw.address + (raw.postcode ? `, ${raw.postcode}` : ''),
    location: {
      lat: raw.location.latitude,
      lng: raw.location.longitude,
    },
    fuelPrices,
  };
}

let cachedStations: Station[] | null = null;

async function fetchFeed(feed: { name: string; url: string }): Promise<Station[]> {
  try {
    const resp = await fetch(feed.url);
    if (!resp.ok) return [];
    const data: RawFeed = await resp.json();
    if (!data.stations || !Array.isArray(data.stations)) return [];
    return data.stations.map((s) => normalizeStation(s, feed.name));
  } catch {
    console.warn(`Failed to fetch ${feed.name} feed`);
    return [];
  }
}

export async function fetchAllPrices(): Promise<Station[]> {
  if (cachedStations) return cachedStations;

  const results = await Promise.all(FEEDS.map(fetchFeed));
  const allStations = results.flat();

  const seen = new Map<string, Station>();
  for (const station of allStations) {
    const key = `${station.location.lat.toFixed(4)}_${station.location.lng.toFixed(4)}`;
    const existing = seen.get(key);
    if (!existing || station.fuelPrices.length > existing.fuelPrices.length) {
      seen.set(key, station);
    }
  }

  cachedStations = Array.from(seen.values());
  return cachedStations;
}

export function filterByBounds(
  stations: Station[],
  bounds: { south: number; west: number; north: number; east: number },
): Station[] {
  return stations.filter(
    (s) =>
      s.location.lat >= bounds.south &&
      s.location.lat <= bounds.north &&
      s.location.lng >= bounds.west &&
      s.location.lng <= bounds.east,
  );
}
