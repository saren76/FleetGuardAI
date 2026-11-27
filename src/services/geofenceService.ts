import { Geofence } from '../types';
import { DEFAULT_REGION, FleetRegion } from './regionService';

export const MOCK_GEOFENCES: Geofence[] = [
  {
    id: 'geo-01',
    name: 'Peenya Industrial Manufacturing Zone',
    category: 'depot',
    shape: 'circle',
    center: { lat: 13.0300, lng: 77.5200 },
    radiusMeters: 4200,
    status: 'active',
    triggers: ['entry', 'exit'],
    currentVehicleCount: 16,
    color: '#5EE0A0',
    description: 'Asia premier heavy fabrication and electronics engineering manufacturing hub',
    createdAt: '2026-01-15T08:00:00Z',
  },
  {
    id: 'geo-02',
    name: 'Electronic City Tech & Logistics Hub',
    category: 'waypoint',
    shape: 'circle',
    center: { lat: 12.8450, lng: 77.6650 },
    radiusMeters: 4800,
    status: 'active',
    triggers: ['entry', 'exit', 'speeding'],
    currentVehicleCount: 14,
    color: '#37D4C4',
    description: 'Hosur Road elevated expressway logistics corridor & software campus zone',
    createdAt: '2026-02-01T10:30:00Z',
  },
  {
    id: 'geo-03',
    name: 'Whitefield & ITPL ICD Container Depot',
    category: 'customer',
    shape: 'circle',
    center: { lat: 12.9850, lng: 77.7400 },
    radiusMeters: 3800,
    status: 'active',
    triggers: ['entry', 'exit'],
    currentVehicleCount: 11,
    color: '#FFB800',
    description: 'Eastern multimodal container freight station & export fulfillment hub',
    createdAt: '2026-02-12T14:15:00Z',
  },
  {
    id: 'geo-04',
    name: 'BLR Airport Cargo Terminal Devanahalli',
    category: 'restricted',
    shape: 'circle',
    center: { lat: 13.1986, lng: 77.7066 },
    radiusMeters: 5200,
    status: 'active',
    triggers: ['entry', 'exit', 'speeding'],
    currentVehicleCount: 8,
    color: '#FF6A4D',
    description: 'International air cargo, pharma cold chain, and high-security airside perimeter',
    createdAt: '2026-03-05T09:00:00Z',
  },
];

let activeGeofences: Geofence[] = [...MOCK_GEOFENCES];

function buildGeofencesForRegion(region: FleetRegion): Geofence[] {
  if (region.id === DEFAULT_REGION.id) {
    return [...MOCK_GEOFENCES];
  }
  const { lat, lng, spanDeg, geofenceRadiusMeters, hubNames, corridors } = region;
  const s = spanDeg;
  const r = geofenceRadiusMeters;

  return [
    {
      id: `${region.id}-geo-01`,
      name: hubNames[0],
      category: 'depot',
      shape: 'circle',
      center: { lat: lat + s * 0.42, lng: lng - s * 0.5 },
      radiusMeters: r,
      status: 'active',
      triggers: ['entry', 'exit'],
      currentVehicleCount: 16,
      color: '#5EE0A0',
      description: `Primary staging depot and dispatch boundary serving ${corridors[0]}.`,
      createdAt: new Date().toISOString(),
    },
    {
      id: `${region.id}-geo-02`,
      name: hubNames[1],
      category: 'waypoint',
      shape: 'circle',
      center: { lat: lat - s * 0.42, lng: lng + s * 0.44 },
      radiusMeters: Math.round(r * 1.15),
      status: 'active',
      triggers: ['entry', 'exit', 'speeding'],
      currentVehicleCount: 14,
      color: '#37D4C4',
      description: `Express corridor waypoint perimeter along ${corridors[1]}.`,
      createdAt: new Date().toISOString(),
    },
    {
      id: `${region.id}-geo-03`,
      name: hubNames[2],
      category: 'customer',
      shape: 'circle',
      center: { lat: lat + s * 0.1, lng: lng + s * 0.56 },
      radiusMeters: Math.round(r * 0.9),
      status: 'active',
      triggers: ['entry', 'exit'],
      currentVehicleCount: 11,
      color: '#FFB800',
      description: `Regional customer container yard and fulfillment perimeter in ${region.name}.`,
      createdAt: new Date().toISOString(),
    },
    {
      id: `${region.id}-geo-04`,
      name: hubNames[3],
      category: 'restricted',
      shape: 'circle',
      center: { lat: lat + s * 0.6, lng: lng + s * 0.3 },
      radiusMeters: Math.round(r * 1.25),
      status: 'active',
      triggers: ['entry', 'exit', 'speeding'],
      currentVehicleCount: 8,
      color: '#FF6A4D',
      description: `High-security cargo & transit zone connected to ${corridors[2]}.`,
      createdAt: new Date().toISOString(),
    },
  ];
}

export const geofenceService = {
  setRegion(region: FleetRegion): void {
    activeGeofences = buildGeofencesForRegion(region);
  },

  async getGeofences(): Promise<Geofence[]> {
    return Promise.resolve([...activeGeofences]);
  },

  async getGeofenceById(id: string): Promise<Geofence | null> {
    const found = activeGeofences.find((g) => g.id === id);
    return Promise.resolve(found ? { ...found } : null);
  },

  async getActiveGeofencesCount(): Promise<number> {
    return Promise.resolve(activeGeofences.filter((g) => g.status === 'active').length);
  },

  async createGeofence(
    input: Omit<Geofence, 'id' | 'createdAt' | 'currentVehicleCount' | 'status'>
  ): Promise<Geofence> {
    const created: Geofence = {
      ...input,
      id: `geo-${Date.now()}`,
      currentVehicleCount: 0,
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    activeGeofences.unshift(created);
    return Promise.resolve({ ...created });
  },
};
