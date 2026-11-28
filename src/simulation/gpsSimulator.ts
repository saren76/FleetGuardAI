/**
 * FleetGuard AI — Global & Regional GPS Simulation Engine
 */

import { Vehicle, Coordinates, Alert, AlertSeverity, AlertType } from '../types';
import { MOCK_VEHICLES } from '../services/vehicleService';
import { DEFAULT_REGION, FleetRegion } from '../services/regionService';

export interface RouteWaypoint {
  lat: number;
  lng: number;
  address: string;
}

export interface VehicleSimProfile {
  vehicleId: string;
  waypoints: RouteWaypoint[];
  currentWaypointIndex: number;
  progressBetweenWaypoints: number;
  directionForward: boolean;
  baseSpeedKmh: number;
  targetSpeedKmh: number;
  isDeviated?: boolean;
}

const BENGALURU_VEHICLE_ROUTES: Record<string, RouteWaypoint[]> = {
  'veh-001': [
    { lat: 13.030, lng: 77.520, address: 'Peenya Industrial Area Stage 1, Gate 4' },
    { lat: 12.985, lng: 77.495, address: 'NICE Road, Magadi Road Toll Plaza' },
    { lat: 12.930, lng: 77.510, address: 'NICE Road, Mysore Road Cloverleaf' },
    { lat: 12.875, lng: 77.550, address: 'NICE Road, Kanakapura Road Interchange' },
    { lat: 12.860, lng: 77.610, address: 'NICE Road, Bannerghatta Road Exit' },
    { lat: 12.845, lng: 77.665, address: 'Electronic City Phase II Depot' },
  ],
  'veh-002': [
    { lat: 12.985, lng: 77.740, address: 'Whitefield ICD Container Depot' },
    { lat: 12.998, lng: 77.705, address: 'Mahadevapura Goods Shed' },
    { lat: 13.015, lng: 77.685, address: 'KR Puram Cable Bridge Corridor' },
    { lat: 13.035, lng: 77.620, address: 'Nagawara Outer Ring Road Junction' },
    { lat: 13.035, lng: 77.595, address: 'Hebbal Flyover Logistics Gateway' },
    { lat: 13.030, lng: 77.520, address: 'Peenya Metro Freight Interchange' },
    { lat: 13.095, lng: 77.390, address: 'Nelamangala Multimodal Hub' },
  ],
  'veh-003': [
    { lat: 12.935, lng: 77.625, address: 'Koramangala 4th Block E-Commerce Sorting Bay' },
    { lat: 12.955, lng: 77.638, address: 'Domlur Flyover & Intermediate Ring Road' },
    { lat: 12.975, lng: 77.640, address: 'Indiranagar 100 Feet Road Distribution Hub' },
    { lat: 12.970, lng: 77.610, address: 'MG Road Commercial Delivery Point' },
    { lat: 12.935, lng: 77.625, address: 'Koramangala 4th Block E-Commerce Sorting Bay' },
  ],
  'veh-004': [
    { lat: 13.1986, lng: 77.7066, address: 'BLR Airport Cargo Terminal, Devanahalli' },
    { lat: 13.145, lng: 77.655, address: 'Airport Expressway NH-44, Yelahanka Bypass' },
    { lat: 13.035, lng: 77.595, address: 'Hebbal Elevated Expressway Entry' },
    { lat: 12.918, lng: 77.625, address: 'Silk Board Junction Flyover' },
    { lat: 12.845, lng: 77.665, address: 'Electronic City Toll Expressway' },
    { lat: 12.815, lng: 77.685, address: 'Bommasandra Industrial Area Gate 3' },
  ],
  'veh-006': [
    { lat: 13.035, lng: 77.595, address: 'Hebbal Logistics Gateway' },
    { lat: 13.020, lng: 77.640, address: 'Kalyan Nagar ORR Flyover' },
    { lat: 13.000, lng: 77.680, address: 'Benniganahalli Flyover' },
    { lat: 12.975, lng: 77.695, address: 'Marathahalli Junction, Outer Ring Road' },
    { lat: 12.925, lng: 77.680, address: 'Bellandur EcoSpace Tech Corridor' },
    { lat: 12.918, lng: 77.625, address: 'Central Silk Board Flyover Hub' },
  ],
  'veh-008': [
    { lat: 12.780, lng: 77.750, address: 'Hosur Border Industrial Terminal' },
    { lat: 12.835, lng: 77.720, address: 'Attibele Industrial Toll Plaza' },
    { lat: 12.910, lng: 77.740, address: 'Sarjapur Road Freight Crossing' },
    { lat: 12.960, lng: 77.735, address: 'Varthur Lake Freight Route' },
    { lat: 12.985, lng: 77.740, address: 'Whitefield ITPL Logistics Depot' },
  ],
};

function buildRegionalRoutes(region: FleetRegion): Record<string, RouteWaypoint[]> {
  const { lat, lng, spanDeg, corridors, hubNames } = region;
  const s = spanDeg;
  return {
    'veh-001': [
      { lat: lat + s * 0.45, lng: lng - s * 0.55, address: hubNames[0] },
      { lat: lat + s * 0.15, lng: lng - s * 0.45, address: `${corridors[0]} West Gate` },
      { lat: lat - s * 0.15, lng: lng - s * 0.25, address: `${corridors[0]} Midpoint` },
      { lat: lat - s * 0.38, lng: lng + s * 0.15, address: `${corridors[0]} South Toll` },
      { lat: lat - s * 0.48, lng: lng + s * 0.48, address: hubNames[1] },
    ],
    'veh-002': [
      { lat: lat + s * 0.1, lng: lng + s * 0.6, address: hubNames[2] },
      { lat: lat + s * 0.28, lng: lng + s * 0.25, address: `${corridors[1]} East` },
      { lat: lat + s * 0.35, lng: lng - s * 0.1, address: `${corridors[1]} North Junction` },
      { lat: lat + s * 0.22, lng: lng - s * 0.45, address: `${region.name} Freight Interchange` },
      { lat: lat + s * 0.48, lng: lng - s * 0.72, address: hubNames[0] },
    ],
    'veh-003': [
      { lat: lat - s * 0.12, lng: lng + s * 0.1, address: `${region.name} Central Sorting Bay` },
      { lat: lat + s * 0.05, lng: lng + s * 0.22, address: `${region.name} Ring Sector 2` },
      { lat: lat + s * 0.12, lng: lng + s * 0.02, address: `${region.name} Urban Distribution Hub` },
      { lat: lat - s * 0.12, lng: lng + s * 0.1, address: `${region.name} Central Sorting Bay` },
    ],
    'veh-004': [
      { lat: lat + s * 0.65, lng: lng + s * 0.35, address: hubNames[3] },
      { lat: lat + s * 0.38, lng: lng + s * 0.18, address: `${corridors[2]} Express` },
      { lat: lat + s * 0.05, lng: lng + s * 0.02, address: `${region.name} Central Bypass` },
      { lat: lat - s * 0.35, lng: lng + s * 0.25, address: hubNames[1] },
    ],
    'veh-006': [
      { lat: lat + s * 0.32, lng: lng - s * 0.05, address: `${region.name} North Gateway` },
      { lat: lat + s * 0.14, lng: lng + s * 0.28, address: `${corridors[1]} Link` },
      { lat: lat - s * 0.08, lng: lng + s * 0.42, address: `${region.name} Tech Freight Sector` },
      { lat: lat - s * 0.28, lng: lng + s * 0.12, address: `${region.name} South Flyover Hub` },
    ],
    'veh-008': [
      { lat: lat - s * 0.62, lng: lng + s * 0.52, address: `${region.name} Border Terminal` },
      { lat: lat - s * 0.35, lng: lng + s * 0.48, address: `${corridors[2]} South Gate` },
      { lat: lat - s * 0.08, lng: lng + s * 0.55, address: `${region.name} Logistics Crossing` },
      { lat: lat + s * 0.12, lng: lng + s * 0.58, address: hubNames[2] },
    ],
  };
}

export type TickListener = (
  vehicles: Vehicle[],
  breadcrumbs: Record<string, Coordinates[]>
) => void;

export type AlertListener = (alert: Alert) => void;

class GpsSimulatorEngine {
  private currentRegion: FleetRegion = DEFAULT_REGION;
  private vehicles: Vehicle[] = [];
  private profiles: Map<string, VehicleSimProfile> = new Map();
  private breadcrumbs: Map<string, Coordinates[]> = new Map();
  private tickListeners: Set<TickListener> = new Set();
  private alertListeners: Set<AlertListener> = new Set();

  private isRunningState: boolean = false;
  private timerId: number | null = null;
  private updateIntervalMs: number = 1000;
  private speedMultiplier: number = 1;
  public ticksElapsed: number = 0;

  constructor() {
    this.reset();
  }

  public getRegion(): FleetRegion {
    return this.currentRegion;
  }

  public setRegion(region: FleetRegion): void {
    const wasRunning = this.isRunningState;
    this.currentRegion = region;
    this.reset();
    if (wasRunning) {
      this.start();
    } else {
      const breadcrumbsSnapshot = this.getAllBreadcrumbs();
      this.tickListeners.forEach((listener) => {
        listener([...this.vehicles], breadcrumbsSnapshot);
      });
    }
  }

  public reset(): void {
    this.stop();
    this.ticksElapsed = 0;
    const region = this.currentRegion;
    const isDefaultBlr = region.id === DEFAULT_REGION.id;
    const routesMap = isDefaultBlr
      ? BENGALURU_VEHICLE_ROUTES
      : buildRegionalRoutes(region);

    const baseVehicles: Vehicle[] = JSON.parse(JSON.stringify(MOCK_VEHICLES));

    this.vehicles = baseVehicles.map((v, idx) => {
      if (isDefaultBlr) return v;

      const s = region.spanDeg;
      const wpList = routesMap[v.id];
      const anchor = wpList
        ? wpList[Math.min(1, wpList.length - 1)]
        : {
            lat: region.lat + (idx % 2 === 0 ? 0.18 : -0.18) * s,
            lng: region.lng + (idx % 3 === 0 ? -0.22 : 0.22) * s,
            address: region.hubNames[idx % region.hubNames.length],
          };

      const plateSuffix = v.plateNumber.split('-').slice(1).join('-');
      const distanceScale =
        region.scope === 'country' ? 680 : region.scope === 'state' ? 240 : 42;

      return {
        ...v,
        plateNumber: `${region.platePrefix}-${plateSuffix}`,
        speedKmh:
          v.status === 'active'
            ? Math.max(35, Math.min(95, region.analysis.avgSpeedKmh + (idx % 3) * 6 - 4))
            : 0,
        location: {
          lat: Number(anchor.lat.toFixed(6)),
          lng: Number(anchor.lng.toFixed(6)),
          address: anchor.address,
          updated_at: new Date().toISOString(),
        },
        currentRoute: v.currentRoute
          ? {
              ...v.currentRoute,
              origin: wpList ? wpList[0].address : region.hubNames[0],
              destination: wpList
                ? wpList[wpList.length - 1].address
                : region.hubNames[1],
              totalDistanceKm: distanceScale + idx * 14,
            }
          : undefined,
      };
    });

    this.profiles.clear();
    this.breadcrumbs.clear();

    const stepOffset = region.spanDeg * 0.04;

    this.vehicles.forEach((v) => {
      const waypoints = routesMap[v.id] || [
        {
          lat: v.location.lat - stepOffset * 2,
          lng: v.location.lng - stepOffset * 2,
          address: `${region.name} Waypoint Alpha`,
        },
        {
          lat: v.location.lat,
          lng: v.location.lng,
          address: v.location.address || `${region.name} Central Hub`,
        },
        {
          lat: v.location.lat + stepOffset * 2,
          lng: v.location.lng + stepOffset * 2,
          address: `${region.name} Waypoint Bravo`,
        },
      ];

      this.profiles.set(v.id, {
        vehicleId: v.id,
        waypoints,
        currentWaypointIndex: Math.min(1, waypoints.length - 1),
        progressBetweenWaypoints: 0.1,
        directionForward: true,
        baseSpeedKmh: v.speedKmh > 0 ? v.speedKmh : 65,
        targetSpeedKmh: v.speedKmh > 0 ? v.speedKmh : 65,
      });

      this.breadcrumbs.set(v.id, [
        {
          lat: v.location.lat - stepOffset,
          lng: v.location.lng - stepOffset,
          updated_at: new Date(Date.now() - 30000).toISOString(),
        },
        {
          lat: v.location.lat - stepOffset * 0.5,
          lng: v.location.lng - stepOffset * 0.5,
          updated_at: new Date(Date.now() - 15000).toISOString(),
        },
        {
          lat: v.location.lat,
          lng: v.location.lng,
          updated_at: new Date().toISOString(),
        },
      ]);
    });
  }

  public isRunning(): boolean {
    return this.isRunningState;
  }

  public getSpeedMultiplier(): number {
    return this.speedMultiplier;
  }

  public setSpeedMultiplier(multiplier: number): void {
    this.speedMultiplier = Math.max(0.5, Math.min(10, multiplier));
  }

  public start(): void {
    if (this.isRunningState) return;
    this.isRunningState = true;
    this.runLoop();
  }

  public pause(): void {
    this.isRunningState = false;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  public stop(): void {
    this.pause();
  }

  public toggle(): boolean {
    if (this.isRunningState) {
      this.pause();
    } else {
      this.start();
    }
    return this.isRunningState;
  }

  public onTick(listener: TickListener): () => void {
    this.tickListeners.add(listener);
    return () => this.tickListeners.delete(listener);
  }

  public onAlert(listener: AlertListener): () => void {
    this.alertListeners.add(listener);
    return () => this.alertListeners.delete(listener);
  }

  public getVehicles(): Vehicle[] {
    return [...this.vehicles];
  }

  public getBreadcrumbs(vehicleId: string): Coordinates[] {
    return this.breadcrumbs.get(vehicleId) || [];
  }

  public getCorridorWaypoints(corridorIndex: number): RouteWaypoint[] {
    const ids = ['veh-001', 'veh-002', 'veh-004', 'veh-006', 'veh-008'];
    const targetId = ids[corridorIndex % ids.length];
    return this.profiles.get(targetId)?.waypoints || [];
  }

  public getNextWaypointDistanceMeters(vehicleId: string): number {
    const vehicle = this.vehicles.find((v) => v.id === vehicleId);
    const profile = this.profiles.get(vehicleId);
    if (!vehicle || !profile || profile.waypoints.length === 0) return 0;

    const toIdx = profile.directionForward
      ? Math.min(profile.waypoints.length - 1, profile.currentWaypointIndex + 1)
      : Math.max(0, profile.currentWaypointIndex - 1);
    const wp = profile.waypoints[toIdx];
    const R = 6371000;
    const dLat = ((wp.lat - vehicle.location.lat) * Math.PI) / 180;
    const dLng = ((wp.lng - vehicle.location.lng) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((vehicle.location.lat * Math.PI) / 180) *
        Math.cos((wp.lat * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c);
  }

  public dispatchVehicle(vehicleId: string, destinationName: string, hubIndex: number): Vehicle | null {
    const vehicle = this.vehicles.find((v) => v.id === vehicleId);
    if (!vehicle) return null;

    const { lat, lng, spanDeg } = this.currentRegion;
    const offsets: [number, number][] = [
      [0.42, -0.5],
      [-0.42, 0.44],
      [0.1, 0.56],
      [0.6, 0.3],
    ];
    const [dLatMult, dLngMult] = offsets[hubIndex % offsets.length];
    const destLat = Number((lat + spanDeg * dLatMult).toFixed(6));
    const destLng = Number((lng + spanDeg * dLngMult).toFixed(6));
    const midLat = Number(((vehicle.location.lat + destLat) / 2).toFixed(6));
    const midLng = Number(((vehicle.location.lng + destLng) / 2).toFixed(6));

    vehicle.status = 'active';
    vehicle.speedKmh = Math.max(54, this.currentRegion.analysis.avgSpeedKmh);
    vehicle.currentRoute = {
      origin: vehicle.location.address || `${this.currentRegion.name} Staging`,
      destination: destinationName,
      progressPercent: 8,
      eta: '28 mins',
      totalDistanceKm: Math.max(
        8,
        Math.round(
          Math.hypot(destLat - vehicle.location.lat, destLng - vehicle.location.lng) * 111
        )
      ),
    };

    this.profiles.set(vehicle.id, {
      vehicleId: vehicle.id,
      waypoints: [
        {
          lat: vehicle.location.lat,
          lng: vehicle.location.lng,
          address: vehicle.location.address || `${this.currentRegion.name} Origin`,
        },
        {
          lat: midLat,
          lng: midLng,
          address: `${this.currentRegion.corridors[hubIndex % this.currentRegion.corridors.length]}`,
        },
        {
          lat: destLat,
          lng: destLng,
          address: destinationName,
        },
      ],
      currentWaypointIndex: 0,
      progressBetweenWaypoints: 0.05,
      directionForward: true,
      baseSpeedKmh: vehicle.speedKmh,
      targetSpeedKmh: vehicle.speedKmh,
    });

    if (!this.isRunningState) {
      this.start();
    }

    const breadcrumbsSnapshot = this.getAllBreadcrumbs();
    this.tickListeners.forEach((listener) => {
      listener([...this.vehicles], breadcrumbsSnapshot);
    });

    return { ...vehicle };
  }

  public getAllBreadcrumbs(): Record<string, Coordinates[]> {
    const res: Record<string, Coordinates[]> = {};
    this.breadcrumbs.forEach((coords, id) => {
      res[id] = [...coords];
    });
    return res;
  }

  public applyExternalStreamFrame(
    patches: Array<{
      id: string;
      lat: number;
      lng: number;
      speedKmh: number;
      headingDeg: number;
      fuelLevelPercent: number;
      odometerKm: number;
      status: Vehicle['status'];
      address: string;
    }>
  ): void {
    const nowIso = new Date().toISOString();
    const patchMap = new Map(patches.map((p) => [p.id, p]));
    this.vehicles = this.vehicles.map((v) => {
      const p = patchMap.get(v.id);
      if (!p) return v;
      const nextLoc: Coordinates = {
        lat: p.lat,
        lng: p.lng,
        address: p.address,
        updated_at: nowIso,
      };
      if (p.status === 'active') {
        const trail = this.breadcrumbs.get(v.id) || [];
        const last = trail[trail.length - 1];
        if (!last || last.lat !== p.lat || last.lng !== p.lng) {
          trail.push(nextLoc);
          if (trail.length > 20) trail.shift();
          this.breadcrumbs.set(v.id, trail);
        }
      }
      return {
        ...v,
        status: p.status,
        speedKmh: p.speedKmh,
        headingDeg: p.headingDeg,
        fuelLevelPercent: p.fuelLevelPercent,
        odometerKm: p.odometerKm,
        location: nextLoc,
      };
    });

    const breadcrumbsSnapshot = this.getAllBreadcrumbs();
    this.tickListeners.forEach((listener) => {
      listener([...this.vehicles], breadcrumbsSnapshot);
    });
  }

  private runLoop(): void {
    if (!this.isRunningState) return;

    this.tick();
    this.ticksElapsed++;

    const delay = Math.max(200, this.updateIntervalMs / this.speedMultiplier);
    this.timerId = window.setTimeout(() => this.runLoop(), delay);
  }

  private tick(): void {
    const updatedVehicles: Vehicle[] = [];

    this.vehicles.forEach((vehicle) => {
      if (vehicle.status === 'offline') {
        updatedVehicles.push(vehicle);
        return;
      }

      const profile = this.profiles.get(vehicle.id);
      if (!profile) {
        updatedVehicles.push(vehicle);
        return;
      }

      if (vehicle.status === 'active') {
        this.stepMovingVehicle(vehicle, profile);
      } else if (vehicle.status === 'idle') {
        if (vehicle.fuelLevelPercent > 5) {
          vehicle.fuelLevelPercent = Math.max(
            0,
            Number((vehicle.fuelLevelPercent - 0.005 * this.speedMultiplier).toFixed(2))
          );
        }
      }

      updatedVehicles.push(vehicle);
    });

    this.vehicles = updatedVehicles;

    const breadcrumbsSnapshot = this.getAllBreadcrumbs();
    this.tickListeners.forEach((listener) => {
      listener([...this.vehicles], breadcrumbsSnapshot);
    });
  }

  private stepMovingVehicle(vehicle: Vehicle, profile: VehicleSimProfile): void {
    const { waypoints } = profile;
    if (waypoints.length < 2) return;

    const fromIdx = profile.currentWaypointIndex;
    let toIdx = profile.directionForward ? fromIdx + 1 : fromIdx - 1;

    if (toIdx >= waypoints.length) {
      profile.directionForward = false;
      toIdx = fromIdx - 1;
    } else if (toIdx < 0) {
      profile.directionForward = true;
      toIdx = fromIdx + 1;
    }

    const fromWp = waypoints[fromIdx];
    const toWp = waypoints[toIdx];

    const stepSize = (0.015 + vehicle.speedKmh / 3000) * this.speedMultiplier;
    profile.progressBetweenWaypoints += stepSize;

    const t = Math.min(1.0, profile.progressBetweenWaypoints);
    const newLat = fromWp.lat + (toWp.lat - fromWp.lat) * t;
    const newLng = fromWp.lng + (toWp.lng - fromWp.lng) * t;

    const dLng = toWp.lng - fromWp.lng;
    const dLat = toWp.lat - fromWp.lat;
    let heading = (Math.atan2(dLng, dLat) * 180) / Math.PI;
    if (heading < 0) heading += 360;

    const jitter = (Math.random() - 0.48) * 3;
    const newSpeed = Math.max(30, Math.min(92, profile.targetSpeedKmh + jitter));

    vehicle.location.lat = Number(newLat.toFixed(6));
    vehicle.location.lng = Number(newLng.toFixed(6));
    vehicle.location.address = toWp.address;
    vehicle.location.updated_at = new Date().toISOString();
    vehicle.headingDeg = Math.round(heading);
    vehicle.speedKmh = Math.round(newSpeed);

    const distanceKmDelta =
      (newSpeed / 3600) * (this.updateIntervalMs / 1000) * this.speedMultiplier;
    vehicle.odometerKm = Math.round(vehicle.odometerKm + distanceKmDelta);
    vehicle.fuelLevelPercent = Math.max(
      5,
      Number((vehicle.fuelLevelPercent - 0.005 * this.speedMultiplier).toFixed(2))
    );

    if (vehicle.currentRoute) {
      const overallProgress =
        ((profile.currentWaypointIndex + (profile.directionForward ? t : 1 - t)) /
          waypoints.length) *
        100;
      vehicle.currentRoute.progressPercent = Math.min(99, Math.round(overallProgress));
    }

    const trail = this.breadcrumbs.get(vehicle.id) || [];
    trail.push({
      lat: vehicle.location.lat,
      lng: vehicle.location.lng,
      updated_at: vehicle.location.updated_at,
    });
    if (trail.length > 20) trail.shift();
    this.breadcrumbs.set(vehicle.id, trail);

    if (profile.progressBetweenWaypoints >= 1.0) {
      profile.progressBetweenWaypoints = 0;
      profile.currentWaypointIndex = toIdx;
    }
  }

  public triggerAnomaly(
    type: 'overspeed' | 'geofence_breach' | 'sudden_braking',
    vehicleId?: string
  ): Alert | null {
    const target = vehicleId
      ? this.vehicles.find((v) => v.id === vehicleId)
      : this.vehicles.find((v) => v.status === 'active');

    if (!target) return null;

    const region = this.currentRegion;
    let alert: Alert;
    const timeStr = 'Just now';

    switch (type) {
      case 'overspeed': {
        target.speedKmh = 104;
        alert = {
          id: `alt-${Date.now()}`,
          vehicleId: target.id,
          vehicleName: target.name,
          plateNumber: target.plateNumber,
          type: 'overspeed' as AlertType,
          severity: 'critical' as AlertSeverity,
          message: `Speed Governor Breach: Clocked at ${target.speedKmh} km/h on ${region.corridors[0]} (Limit: 80 km/h).`,
          timestamp: timeStr,
          resolved: false,
          location: {
            lat: target.location.lat,
            lng: target.location.lng,
            address: target.location.address || region.corridors[0],
          },
        };
        break;
      }
      case 'geofence_breach': {
        const delta = region.spanDeg * 0.14;
        target.location.lat += delta;
        target.location.lng += delta;
        alert = {
          id: `alt-${Date.now()}`,
          vehicleId: target.id,
          vehicleName: target.name,
          plateNumber: target.plateNumber,
          type: 'geofence_breach' as AlertType,
          severity: 'high' as AlertSeverity,
          message: `Geofence Perimeter Drift: ${target.name} exited ${region.hubNames[1]} boundary.`,
          timestamp: timeStr,
          resolved: false,
          location: {
            lat: target.location.lat,
            lng: target.location.lng,
            address: `${region.name} Outer Boundary Bypass`,
          },
        };
        break;
      }
      case 'sudden_braking': {
        target.speedKmh = 12;
        alert = {
          id: `alt-${Date.now()}`,
          vehicleId: target.id,
          vehicleName: target.name,
          plateNumber: target.plateNumber,
          type: 'sudden_braking' as AlertType,
          severity: 'medium' as AlertSeverity,
          message: `Emergency Deceleration: Sudden braking from 82 to 12 km/h detected on ${region.corridors[1]}.`,
          timestamp: timeStr,
          resolved: false,
          location: {
            lat: target.location.lat,
            lng: target.location.lng,
            address: target.location.address || region.corridors[1],
          },
        };
        break;
      }
    }

    this.alertListeners.forEach((listener) => listener(alert));
    return alert;
  }
}

export const gpsSimulator = new GpsSimulatorEngine();
