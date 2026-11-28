import { Alert } from '../types';
import { DEFAULT_REGION, FleetRegion } from './regionService';

export const MOCK_ALERTS: Alert[] = [
  {
    id: 'alt-101',
    vehicleId: 'veh-001',
    vehicleName: 'Tata Prima 5530.S #101',
    plateNumber: 'KA-01-EA-8921',
    type: 'geofence_breach',
    severity: 'critical',
    message: 'Departed Electronic City Corridor perimeter outside scheduled dispatch schedule',
    timestamp: '2 mins ago',
    resolved: false,
    location: {
      lat: 12.915,
      lng: 77.585,
      address: 'NICE Ring Road, Bannerghatta Toll Junction',
    },
  },
  {
    id: 'alt-102',
    vehicleId: 'veh-002',
    vehicleName: 'Ashok Leyland AVTR 4220 #104',
    plateNumber: 'KA-03-MG-3419',
    type: 'overspeed',
    severity: 'high',
    message: 'Speed governor warning: Clocked at 82 km/h on Outer Ring Road KR Puram Bridge (Limit: 60 km/h)',
    timestamp: '8 mins ago',
    resolved: false,
    location: {
      lat: 13.015,
      lng: 77.685,
      address: 'Outer Ring Road, KR Puram Cable Bridge Corridor',
    },
  },
  {
    id: 'alt-103',
    vehicleId: 'veh-003',
    vehicleName: 'Tata Ace EV Delivery King',
    plateNumber: 'KA-05-EV-5512',
    type: 'idle_extended',
    severity: 'medium',
    message: 'Continuous auxiliary idling for 42 minutes at Koramangala 4th Block sorting hub',
    timestamp: '25 mins ago',
    resolved: false,
    location: {
      lat: 12.935,
      lng: 77.625,
      address: 'Koramangala 4th Block E-Commerce Sorting Bay',
    },
  },
  {
    id: 'alt-104',
    vehicleId: 'veh-005',
    vehicleName: 'Mahindra Treo Zor Electric',
    plateNumber: 'KA-04-EV-8830',
    type: 'battery_low',
    severity: 'low',
    message: 'Auxiliary battery state of health flagged at Rajajinagar Industrial Workshop',
    timestamp: '1 hour ago',
    resolved: false,
    location: {
      lat: 12.990,
      lng: 77.555,
      address: 'Rajajinagar Industrial Fleet Workshop',
    },
  },
  {
    id: 'alt-105',
    vehicleId: 'veh-004',
    vehicleName: 'BharatBenz 3528C Heavy Hauler #209',
    plateNumber: 'KA-51-KW-7102',
    type: 'route_deviation',
    severity: 'medium',
    message: 'Traffic diversion taken via Yelahanka New Town bypass towards Devanahalli',
    timestamp: '2 hours ago',
    resolved: true,
    location: {
      lat: 13.145,
      lng: 77.655,
      address: 'Airport Expressway NH-44, Yelahanka Bypass',
    },
  },
];

let activeAlerts: Alert[] = [...MOCK_ALERTS];

function buildAlertsForRegion(region: FleetRegion): Alert[] {
  if (region.id === DEFAULT_REGION.id) {
    return [...MOCK_ALERTS];
  }
  const { lat, lng, spanDeg, platePrefix, corridors, hubNames, name } = region;
  const s = spanDeg;
  return [
    {
      id: `${region.id}-alt-101`,
      vehicleId: 'veh-001',
      vehicleName: 'Tata Prima 5530.S #101',
      plateNumber: `${platePrefix}-01-EA-8921`,
      type: 'geofence_breach',
      severity: 'critical',
      message: `Departed ${hubNames[1]} perimeter outside scheduled dispatch window`,
      timestamp: '2 mins ago',
      resolved: false,
      location: {
        lat: lat - s * 0.25,
        lng: lng - s * 0.2,
        address: `${corridors[0]} Toll Junction`,
      },
    },
    {
      id: `${region.id}-alt-102`,
      vehicleId: 'veh-002',
      vehicleName: 'Ashok Leyland AVTR 4220 #104',
      plateNumber: `${platePrefix}-03-MG-3419`,
      type: 'overspeed',
      severity: 'high',
      message: `Speed governor warning: Clocked at 86 km/h on ${corridors[1]}`,
      timestamp: '9 mins ago',
      resolved: false,
      location: {
        lat: lat + s * 0.22,
        lng: lng + s * 0.18,
        address: corridors[1],
      },
    },
    {
      id: `${region.id}-alt-103`,
      vehicleId: 'veh-003',
      vehicleName: 'Tata Ace EV Delivery King',
      plateNumber: `${platePrefix}-05-EV-5512`,
      type: 'idle_extended',
      severity: 'medium',
      message: `Continuous auxiliary idling for 38 minutes at ${name} Central Sorting Bay`,
      timestamp: '24 mins ago',
      resolved: false,
      location: {
        lat: lat - s * 0.08,
        lng: lng + s * 0.12,
        address: hubNames[2],
      },
    },
    {
      id: `${region.id}-alt-104`,
      vehicleId: 'veh-005',
      vehicleName: 'Mahindra Treo Zor Electric',
      plateNumber: `${platePrefix}-04-EV-8830`,
      type: 'battery_low',
      severity: 'low',
      message: `Auxiliary battery state of health flagged near ${hubNames[0]}`,
      timestamp: '1 hour ago',
      resolved: false,
      location: {
        lat: lat + s * 0.15,
        lng: lng - s * 0.25,
        address: hubNames[0],
      },
    },
    {
      id: `${region.id}-alt-105`,
      vehicleId: 'veh-004',
      vehicleName: 'BharatBenz 3528C Heavy Hauler #209',
      plateNumber: `${platePrefix}-51-KW-7102`,
      type: 'route_deviation',
      severity: 'medium',
      message: `Traffic diversion taken via ${corridors[2]} towards ${hubNames[3]}`,
      timestamp: '2 hours ago',
      resolved: true,
      location: {
        lat: lat + s * 0.38,
        lng: lng + s * 0.18,
        address: hubNames[3],
      },
    },
  ];
}

export const alertService = {
  setRegion(region: FleetRegion): void {
    activeAlerts = buildAlertsForRegion(region);
  },

  pushLiveAlert(alert: Alert): void {
    if (activeAlerts.some((a) => a.id === alert.id)) return;
    activeAlerts.unshift(alert);
    if (activeAlerts.length > 50) activeAlerts.pop();
  },

  async getAlerts(): Promise<Alert[]> {
    return Promise.resolve([...activeAlerts]);
  },

  async getRecentAlerts(limit: number = 4): Promise<Alert[]> {
    return Promise.resolve(activeAlerts.slice(0, limit));
  },

  async getUnresolvedAlertsCount(): Promise<number> {
    return Promise.resolve(activeAlerts.filter((a) => !a.resolved).length);
  },

  async resolveAlert(alertId: string, resolutionAction?: string): Promise<boolean> {
    const alert = activeAlerts.find((a) => a.id === alertId);
    if (alert) {
      alert.resolved = true;
      alert.resolutionAction = resolutionAction || 'Operator Acknowledged';
      alert.resolvedAt = new Date().toLocaleTimeString('en-GB');
      return Promise.resolve(true);
    }
    return Promise.resolve(false);
  },
};
