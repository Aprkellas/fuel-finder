import { useState, useCallback, useRef, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { FuelType, Station, LatLng } from '../types';
import { fetchAllPrices, filterByBounds } from '../services/fuelPrices';

import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

function getMarkerColor(
  price: number | null,
  min: number,
  max: number,
): string {
  if (price === null) return '#9ca3af';
  if (min === max) return 'hsl(120, 70%, 45%)';
  const ratio = (price - min) / (max - min);
  const hue = 120 * (1 - ratio);
  return `hsl(${hue}, 70%, 45%)`;
}

function getStationPrice(station: Station, fuelType: FuelType): number | null {
  const fp = station.fuelPrices.find((p) => p.type === fuelType);
  return fp?.price ?? null;
}

function formatPrice(price: number): string {
  return `${price.toFixed(1)}p/L`;
}

function createColoredIcon(color: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="40" viewBox="0 0 28 40">
    <path d="M14 0C6.27 0 0 6.27 0 14c0 10.5 14 26 14 26s14-15.5 14-26C28 6.27 21.73 0 14 0z" fill="${color}" stroke="#fff" stroke-width="2"/>
    <circle cx="14" cy="14" r="6" fill="#fff" opacity="0.9"/>
  </svg>`;
  return L.divIcon({
    html: svg,
    className: 'custom-marker',
    iconSize: [28, 40],
    iconAnchor: [14, 40],
    popupAnchor: [0, -40],
  });
}

const userIcon = L.divIcon({
  html: '<div class="user-marker"></div>',
  className: 'user-marker-wrapper',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

interface Bounds {
  south: number;
  west: number;
  north: number;
  east: number;
}

function FlyToLocation({ center }: { center: LatLng }) {
  const map = useMap();
  useMemo(() => {
    map.flyTo([center.lat, center.lng], map.getZoom());
  }, [center, map]);
  return null;
}

function MapRef({ mapRef }: { mapRef: React.MutableRefObject<L.Map | null> }) {
  const map = useMap();
  mapRef.current = map;
  return null;
}

interface MapViewProps {
  userLocation: LatLng;
}

export default function MapView({ userLocation }: MapViewProps) {
  const mapRef = useRef<L.Map | null>(null);
  const [stations, setStations] = useState<Station[]>([]);
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [fuelType, setFuelType] = useState<FuelType>('REGULAR_UNLEADED');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const searchStations = useCallback(async () => {
    const map = mapRef.current;
    if (!map) return;

    const b = map.getBounds();
    const bounds: Bounds = {
      south: b.getSouth(),
      west: b.getWest(),
      north: b.getNorth(),
      east: b.getEast(),
    };

    setLoading(true);
    setError(null);
    setSelectedStation(null);

    try {
      const allStations = await fetchAllPrices();
      const results = filterByBounds(allStations, bounds);
      setStations(results);
      if (results.length === 0) {
        setError('No petrol stations found in this area. Try zooming in on the UK.');
      }
    } catch (err) {
      setError('Failed to fetch fuel prices. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  const stationsWithPrices = stations.map((s) => ({
    ...s,
    currentPrice: getStationPrice(s, fuelType),
    currentCurrency:
      s.fuelPrices.find((p) => p.type === fuelType)?.currencyCode || null,
  }));

  const pricesWithValues = stationsWithPrices
    .map((s) => s.currentPrice)
    .filter((p): p is number => p !== null);
  const minPrice = pricesWithValues.length ? Math.min(...pricesWithValues) : 0;
  const maxPrice = pricesWithValues.length ? Math.max(...pricesWithValues) : 0;

  const openDirections = (station: Station) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${station.location.lat},${station.location.lng}`;
    window.open(url, '_blank');
  };

  const selectedWithPrice = selectedStation
    ? stationsWithPrices.find((s) => s.id === selectedStation.id)
    : null;

  return (
    <div className="map-container">
      <MapContainer
        center={[userLocation.lat, userLocation.lng]}
        zoom={14}
        className="leaflet-map"
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapRef mapRef={mapRef} />
        <FlyToLocation center={userLocation} />

        <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon} />

        {stationsWithPrices.map((station) => {
          const color = getMarkerColor(station.currentPrice, minPrice, maxPrice);
          return (
            <Marker
              key={station.id}
              position={[station.location.lat, station.location.lng]}
              icon={createColoredIcon(color)}
              eventHandlers={{
                click: () => setSelectedStation(station),
              }}
            >
              <Popup>
                <strong>{station.name}</strong>
                {station.currentPrice !== null && (
                  <div>{formatPrice(station.currentPrice)}</div>
                )}
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      <div className="controls">
        <select
          className="fuel-select"
          value={fuelType}
          onChange={(e) => setFuelType(e.target.value as FuelType)}
        >
          <option value="REGULAR_UNLEADED">⛽ Petrol</option>
          <option value="DIESEL">⛽ Diesel</option>
        </select>

        <button
          className="search-btn"
          onClick={searchStations}
          disabled={loading}
        >
          {loading ? 'Searching...' : 'Find Stations'}
        </button>
      </div>

      {error && <div className="error-toast">{error}</div>}

      {stations.length > 0 && (
        <div className="legend">
          <span className="legend-item">
            <span
              className="dot"
              style={{ background: 'hsl(120, 70%, 45%)' }}
            />{' '}
            Cheap
          </span>
          <span className="legend-item">
            <span
              className="dot"
              style={{ background: 'hsl(60, 70%, 45%)' }}
            />{' '}
            Mid
          </span>
          <span className="legend-item">
            <span className="dot" style={{ background: 'hsl(0, 70%, 45%)' }} />{' '}
            Pricey
          </span>
          <span className="legend-item">
            <span className="dot" style={{ background: '#9ca3af' }} /> N/A
          </span>
        </div>
      )}

      {selectedWithPrice && (
        <div className="station-panel">
          <button
            className="panel-close"
            onClick={() => setSelectedStation(null)}
          >
            ×
          </button>
          <h3>{selectedWithPrice.name}</h3>
          <p className="station-address">{selectedWithPrice.address}</p>
          {selectedWithPrice.currentPrice !== null ? (
            <p className="station-price">
              {fuelType === 'DIESEL' ? 'Diesel' : 'Petrol'}:{' '}
              <strong>
                {formatPrice(selectedWithPrice.currentPrice)}
              </strong>
            </p>
          ) : (
            <p className="station-price no-price">Price not available</p>
          )}
          <button
            className="go-btn"
            onClick={() => openDirections(selectedWithPrice)}
          >
            🧭 Go Here
          </button>
        </div>
      )}
    </div>
  );
}
