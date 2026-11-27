import { AIInsight } from '../types';
import { DEFAULT_REGION, FleetRegion } from './regionService';

export const MOCK_AI_INSIGHTS: AIInsight[] = [
  {
    id: 'ins-01',
    title: 'NICE & Outer Ring Brake Temperature Warning',
    type: 'predictive_maintenance',
    confidenceScore: 94,
    impact: 'high',
    summary: 'Telemetric sensor analysis detects elevated brake lining thermal friction on Ashok Leyland AVTR #104 during peak corridor runs.',
    recommendation: 'Recommend engine retarder braking protocol and inspect brake shoes at Peenya staging depot.',
    vehicleId: 'veh-002',
    vehicleName: 'Ashok Leyland AVTR 4220 #104',
    estimatedSavings: '₹42,000 rotor repair prevention',
    generatedAt: '12 mins ago',
  },
  {
    id: 'ins-02',
    title: 'KR Puram Peak Hour Congestion Optimization',
    type: 'route_optimization',
    confidenceScore: 91,
    impact: 'medium',
    summary: 'Outer Ring Road congestion between 17:00-20:00 increases heavy diesel truck idling by 24.6%.',
    recommendation: 'Shift container outbound dispatch departures from Whitefield ICD forward by 45 minutes to bypass evening bottlenecks.',
    estimatedSavings: '₹1,85,000 / month across BLR fleet',
    generatedAt: '35 mins ago',
  },
  {
    id: 'ins-03',
    title: 'Driver Eco-Mileage & Safety Score Uplift',
    type: 'driver_safety',
    confidenceScore: 93,
    impact: 'medium',
    summary: 'Fleet-wide smooth acceleration on NH-44 improved fuel efficiency by 1.2 km/l after driver eco-coaching.',
    recommendation: 'Award incentive tier bonus to Manjunath Gowda and Syed Farooq for top defensive driving rating.',
    estimatedSavings: '7.8% reduction in tyre wear',
    generatedAt: '1 hour ago',
  },
  {
    id: 'ins-04',
    title: 'Electronic City Staging Idling Fuel Alert',
    type: 'fuel_anomaly',
    confidenceScore: 96,
    impact: 'high',
    summary: 'Unit #007 recorded 55 minutes of stationary engine idling at Peenya Industrial Gate 4.',
    recommendation: 'Trigger automated driver nudge and remote cutoff alert if idle exceeds 25 minutes in industrial zones.',
    vehicleId: 'veh-007',
    vehicleName: 'Force Traveller Delivery Van',
    estimatedSavings: '₹18,500 / week fuel saving',
    generatedAt: '2 hours ago',
  },
];

let activeInsights: AIInsight[] = [...MOCK_AI_INSIGHTS];

function buildInsightsForRegion(region: FleetRegion): AIInsight[] {
  if (region.id === DEFAULT_REGION.id) {
    return [...MOCK_AI_INSIGHTS];
  }

  const { name, corridors, hubNames, analysis, currencySymbol } = region;
  return [
    {
      id: `${region.id}-ins-01`,
      title: `${name} Corridor Brake & Thermal Alert`,
      type: 'predictive_maintenance',
      confidenceScore: 94,
      impact: 'high',
      summary: `Telemetry detects elevated drivetrain load across ${corridors[0]} at ${analysis.avgSpeedKmh} km/h average velocity.`,
      recommendation: `Schedule preventive axle & brake inspection at ${hubNames[0]} before next outbound dispatch.`,
      vehicleId: 'veh-002',
      vehicleName: 'Ashok Leyland AVTR 4220 #104',
      estimatedSavings: `${currencySymbol}1,850 repair avoidance`,
      generatedAt: '10 mins ago',
    },
    {
      id: `${region.id}-ins-02`,
      title: `${corridors[1]} Congestion Bypass`,
      type: 'route_optimization',
      confidenceScore: 92,
      impact: 'high',
      summary: `Regional congestion index (${analysis.congestionIndex}/100) raises dwell times near ${hubNames[2]} during peak windows.`,
      recommendation: `Reroute active cargo units via ${corridors[2]} to protect ${analysis.onTimeRate} on-time SLA.`,
      estimatedSavings: analysis.estimatedMonthlySavings,
      generatedAt: '28 mins ago',
    },
    {
      id: `${region.id}-ins-03`,
      title: `${name} Eco-Efficiency & Relay Uplift`,
      type: 'driver_safety',
      confidenceScore: 91,
      impact: 'medium',
      summary: `${region.analysis.summary}`,
      recommendation: `Standardize eco-cruise profiles across ${analysis.activeUnitsEstimate} active regional units.`,
      estimatedSavings: `${analysis.ecoEfficiency} eco-index gain`,
      generatedAt: '54 mins ago',
    },
    {
      id: `${region.id}-ins-04`,
      title: `${hubNames[1]} Staging Idle Anomaly`,
      type: 'fuel_anomaly',
      confidenceScore: 95,
      impact: 'medium',
      summary: `Extended stationary idling detected inside ${hubNames[1]} geofence perimeter.`,
      recommendation: `Enable 20-minute idle threshold alert for staging vehicles in ${name}.`,
      vehicleId: 'veh-007',
      vehicleName: 'Force Traveller Delivery Van',
      estimatedSavings: `${currencySymbol}640 / week fuel saving`,
      generatedAt: '2 hours ago',
    },
  ];
}

export const aiService = {
  setRegion(region: FleetRegion): void {
    activeInsights = buildInsightsForRegion(region);
  },

  async getInsights(): Promise<AIInsight[]> {
    return Promise.resolve([...activeInsights]);
  },

  async getTopInsights(limit: number = 3): Promise<AIInsight[]> {
    return Promise.resolve(activeInsights.slice(0, limit));
  },
};
