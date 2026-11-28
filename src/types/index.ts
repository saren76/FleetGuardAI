// FleetGuard AI — Core Type Definitions

export type VehicleStatus = 'active' | 'idle' | 'maintenance' | 'offline';
export type VehicleType = 'heavy_truck' | 'delivery_van' | 'cargo_semi' | 'utility';

export interface DriverInfo {
  id: string;
  name: string;
  phone: string;
  avatar?: string;
  rating: number;
}

export interface Coordinates {
  lat: number;
  lng: number;
  address?: string;
  updated_at: string;
}

export interface RouteProgress {
  origin: string;
  destination: string;
  progressPercent: number;
  eta: string;
  totalDistanceKm: number;
}

export interface Vehicle {
  id: string;
  name: string;
  vin: string;
  plateNumber: string;
  status: VehicleStatus;
  type: VehicleType;
  speedKmh: number;
  headingDeg: number;
  fuelLevelPercent: number;
  batteryHealthPercent: number;
  odometerKm: number;
  driver: DriverInfo;
  location: Coordinates;
  currentRoute?: RouteProgress;
  assignedGeofenceId?: string;
}

export type GeofenceShape = 'circle' | 'polygon';
export type GeofenceCategory = 'depot' | 'customer' | 'restricted' | 'waypoint';

export interface Geofence {
  id: string;
  name: string;
  category: GeofenceCategory;
  shape: GeofenceShape;
  center: {
    lat: number;
    lng: number;
  };
  radiusMeters: number;
  status: 'active' | 'inactive';
  triggers: ('entry' | 'exit' | 'speeding')[];
  currentVehicleCount: number;
  color: string;
  description: string;
  createdAt: string;
}

export type AlertSeverity = 'critical' | 'high' | 'medium' | 'low';
export type AlertType =
  | 'geofence_breach'
  | 'overspeed'
  | 'battery_low'
  | 'idle_extended'
  | 'sudden_braking'
  | 'route_deviation';

export interface Alert {
  id: string;
  vehicleId: string;
  vehicleName: string;
  plateNumber: string;
  type: AlertType;
  severity: AlertSeverity;
  message: string;
  timestamp: string;
  resolved: boolean;
  resolutionAction?: string;
  resolvedAt?: string;
  location: {
    lat: number;
    lng: number;
    address: string;
  };
}

export type AIInsightType =
  | 'predictive_maintenance'
  | 'route_optimization'
  | 'fuel_anomaly'
  | 'driver_safety';

export interface AIInsight {
  id: string;
  title: string;
  type: AIInsightType;
  confidenceScore: number;
  impact: 'high' | 'medium' | 'low';
  summary: string;
  recommendation: string;
  vehicleId?: string;
  vehicleName?: string;
  estimatedSavings?: string;
  generatedAt: string;
}

export interface FleetSummaryStats {
  totalVehicles: number;
  activeVehicles: number;
  idleVehicles: number;
  maintenanceVehicles: number;
  activeAlerts: number;
  totalDistanceKmToday: number;
  averageSpeedKmh: number;
  fleetFuelAvg: number;
}

export interface FleetActivityPoint {
  time: string;
  activeCount: number;
  idleCount: number;
  speedAvg: number;
}

