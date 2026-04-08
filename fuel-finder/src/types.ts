export type FuelType = 'DIESEL' | 'REGULAR_UNLEADED';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface FuelPrice {
  type: string;
  price: number;
  currencyCode: string;
}

export interface Station {
  id: string;
  name: string;
  address: string;
  location: LatLng;
  fuelPrices: FuelPrice[];
}
