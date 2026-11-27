import { Coordinates } from '../types';
import { MOCK_VEHICLES } from './vehicleService';

export interface LocationPing {
  vehicleId: string;
  latitude: number;
  longitude: number;
  speed: number;
  heading: number;
  recordedAt: string;
}

export const locationService = {
  async getLatestLocations(): Promise<LocationPing[]> {
    return Promise.resolve(
      MOCK_VEHICLES.map((v) => ({
        vehicleId: v.id,
        latitude: v.location.lat,
        longitude: v.location.lng,
        speed: v.speedKmh,
        heading: v.headingDeg,
        recordedAt: v.location.updated_at,
      }))
    );
  },

  async getVehicleCoordinates(vehicleId: string): Promise<Coordinates | null> {
    const vehicle = MOCK_VEHICLES.find((v) => v.id === vehicleId);
    if (!vehicle) return Promise.resolve(null);
    return Promise.resolve({ ...vehicle.location });
  },

  async getRecentBreadcrumbs(vehicleId: string): Promise<Coordinates[]> {
    const vehicle = MOCK_VEHICLES.find((v) => v.id === vehicleId);
    if (!vehicle) return Promise.resolve([]);

    // Generate simulated breadcrumb coordinates backwards along direction
    const lat = vehicle.location.lat;
    const lng = vehicle.location.lng;
    return Promise.resolve([
      { lat: lat - 0.015, lng: lng - 0.02, updated_at: '2026-11-24T09:10:00Z' },
      { lat: lat - 0.01, lng: lng - 0.012, updated_at: '2026-11-24T09:20:00Z' },
      { lat: lat - 0.005, lng: lng - 0.006, updated_at: '2026-11-24T09:30:00Z' },
      { lat, lng, updated_at: vehicle.location.updated_at },
    ]);
  },
};

