export type RegionScope = 'city' | 'state' | 'country';

export interface FleetRegion {
  id: string;
  name: string;
  displayName: string;
  country: string;
  countryCode: string;
  scope: RegionScope;
  lat: number;
  lng: number;
  spanDeg: number;
  maxZoom: number;
  geofenceRadiusMeters: number;
  platePrefix: string;
  currencySymbol: string;
  corridors: string[];
  hubNames: [string, string, string, string];
  analysis: {
    congestionIndex: number; // 0-100
    onTimeRate: string;
    ecoEfficiency: string;
    estimatedMonthlySavings: string;
    riskLevel: 'Low' | 'Moderate' | 'Elevated';
    avgSpeedKmh: number;
    activeUnitsEstimate: number;
    summary: string;
  };
}

export const DEFAULT_REGION: FleetRegion = {
  id: 'bengaluru-in',
  name: 'Bengaluru',
  displayName: 'Bengaluru, Karnataka, India',
  country: 'India',
  countryCode: 'IN',
  scope: 'city',
  lat: 12.9716,
  lng: 77.5946,
  spanDeg: 0.14,
  maxZoom: 12,
  geofenceRadiusMeters: 4200,
  platePrefix: 'KA',
  currencySymbol: '₹',
  corridors: [
    'NICE Ring Road Expressway',
    'Outer Ring Road & KR Puram',
    'Airport Expressway NH-44',
  ],
  hubNames: [
    'Peenya Industrial Zone',
    'Electronic City Hub',
    'Whitefield ICD Depot',
    'BLR Airport Cargo Terminal',
  ],
  analysis: {
    congestionIndex: 68,
    onTimeRate: '98.4%',
    ecoEfficiency: '0.260%',
    estimatedMonthlySavings: '₹5,67,000 / mo',
    riskLevel: 'Moderate',
    avgSpeedKmh: 64,
    activeUnitsEstimate: 67,
    summary:
      'High freight density on Outer Ring Road & Hosur corridor; NICE bypass yields 18% faster transit.',
  },
};

export const PRESET_REGIONS: FleetRegion[] = [
  DEFAULT_REGION,
  {
    id: 'mumbai-in',
    name: 'Mumbai',
    displayName: 'Mumbai, Maharashtra, India',
    country: 'India',
    countryCode: 'IN',
    scope: 'city',
    lat: 19.076,
    lng: 72.8777,
    spanDeg: 0.16,
    maxZoom: 12,
    geofenceRadiusMeters: 4500,
    platePrefix: 'MH',
    currencySymbol: '₹',
    corridors: [
      'JNPT Port Freight Expressway',
      'Western Express Highway NH-48',
      'Bhiwandi-Thane Logistics Belt',
    ],
    hubNames: [
      'JNPT Nhava Sheva Terminal',
      'Bhiwandi Warehousing Hub',
      'Andheri Air Cargo Zone',
      'Taloja MIDC Depot',
    ],
    analysis: {
      congestionIndex: 79,
      onTimeRate: '95.8%',
      ecoEfficiency: '0.242%',
      estimatedMonthlySavings: '₹6,40,000 / mo',
      riskLevel: 'Elevated',
      avgSpeedKmh: 52,
      activeUnitsEstimate: 84,
      summary:
        'Port container surge near JNPT & Majiwada; off-peak night window scheduling cuts idling by 24%.',
    },
  },
  {
    id: 'maharashtra-in',
    name: 'Maharashtra',
    displayName: 'Maharashtra (State), India',
    country: 'India',
    countryCode: 'IN',
    scope: 'state',
    lat: 19.35,
    lng: 75.3,
    spanDeg: 2.2,
    maxZoom: 7,
    geofenceRadiusMeters: 32000,
    platePrefix: 'MH',
    currencySymbol: '₹',
    corridors: [
      'Mumbai–Pune Expressway',
      'Samruddhi Mahamarg Corridor',
      'Pune–Nashik Industrial Belt',
    ],
    hubNames: [
      'Mumbai JNPT Gateway',
      'Pune Chakan Auto Hub',
      'Nagpur MIHAN Logistics Park',
      'Nashik Ambad Freight Zone',
    ],
    analysis: {
      congestionIndex: 54,
      onTimeRate: '97.2%',
      ecoEfficiency: '0.285%',
      estimatedMonthlySavings: '₹11,20,000 / mo',
      riskLevel: 'Moderate',
      avgSpeedKmh: 71,
      activeUnitsEstimate: 142,
      summary:
        'Inter-city Samruddhi corridor sustains high cruising speeds; ghat brake thermal monitoring active.',
    },
  },
  {
    id: 'delhi-ncr-in',
    name: 'Delhi NCR',
    displayName: 'Delhi NCR, India',
    country: 'India',
    countryCode: 'IN',
    scope: 'city',
    lat: 28.6139,
    lng: 77.209,
    spanDeg: 0.24,
    maxZoom: 11,
    geofenceRadiusMeters: 6000,
    platePrefix: 'DL',
    currencySymbol: '₹',
    corridors: [
      'KMP Western Peripheral Expressway',
      'Delhi–Gurugram NH-48',
      'Noida–Greater Noida Freight Link',
    ],
    hubNames: [
      'Tughlakabad ICD Depot',
      'Gurugram Manesar Logistics Hub',
      'IGI Airport Cargo Terminal',
      'Dadri Multimodal Park',
    ],
    analysis: {
      congestionIndex: 74,
      onTimeRate: '96.5%',
      ecoEfficiency: '0.251%',
      estimatedMonthlySavings: '₹7,10,000 / mo',
      riskLevel: 'Elevated',
      avgSpeedKmh: 58,
      activeUnitsEstimate: 96,
      summary:
        'Peripheral KMP bypass avoids core city entry restrictions and lowers cold-chain dwell time.',
    },
  },
  {
    id: 'india-country',
    name: 'India',
    displayName: 'India (National Network)',
    country: 'India',
    countryCode: 'IN',
    scope: 'country',
    lat: 21.1458,
    lng: 79.0882,
    spanDeg: 7.5,
    maxZoom: 5,
    geofenceRadiusMeters: 110000,
    platePrefix: 'IN',
    currencySymbol: '₹',
    corridors: [
      'Golden Quadrilateral NH-48',
      'North–South Freight Spine NH-44',
      'Eastern Dedicated Freight Corridor',
    ],
    hubNames: [
      'Delhi NCR National Hub',
      'Mumbai West Port Hub',
      'Bengaluru South Tech Hub',
      'Kolkata East Freight Hub',
    ],
    analysis: {
      congestionIndex: 49,
      onTimeRate: '97.9%',
      ecoEfficiency: '0.294%',
      estimatedMonthlySavings: '₹24,50,000 / mo',
      riskLevel: 'Low',
      avgSpeedKmh: 74,
      activeUnitsEstimate: 318,
      summary:
        'National trunk highway telemetry healthy; multi-state relay handoffs save 11.4% fuel.',
    },
  },
  {
    id: 'texas-us',
    name: 'Texas',
    displayName: 'Texas (State), United States',
    country: 'United States',
    countryCode: 'US',
    scope: 'state',
    lat: 31.1,
    lng: -97.6,
    spanDeg: 3.1,
    maxZoom: 6,
    geofenceRadiusMeters: 45000,
    platePrefix: 'TX',
    currencySymbol: '$',
    corridors: [
      'I-35 Dallas–Austin–San Antonio Spine',
      'I-10 Houston Energy Freight Corridor',
      'I-45 Gulf Port Express',
    ],
    hubNames: [
      'Dallas Alliance Freight Port',
      'Houston Port Logistics Terminal',
      'Austin Tech Distribution Hub',
      'San Antonio Border Gateway',
    ],
    analysis: {
      congestionIndex: 46,
      onTimeRate: '98.8%',
      ecoEfficiency: '0.312%',
      estimatedMonthlySavings: '$14,200 / mo',
      riskLevel: 'Low',
      avgSpeedKmh: 86,
      activeUnitsEstimate: 128,
      summary:
        'Long-haul I-35 & I-10 corridors show optimal aerodynamic cruising and minimal depot wait times.',
    },
  },
  {
    id: 'london-uk',
    name: 'London',
    displayName: 'London, United Kingdom',
    country: 'United Kingdom',
    countryCode: 'GB',
    scope: 'city',
    lat: 51.5074,
    lng: -0.1278,
    spanDeg: 0.18,
    maxZoom: 11,
    geofenceRadiusMeters: 4800,
    platePrefix: 'LN',
    currencySymbol: '£',
    corridors: [
      'M25 Orbital Freight Ring',
      'A406 North Circular Corridor',
      'Thames Gateway Port Link A13',
    ],
    hubNames: [
      'London Gateway Port Depot',
      'Heathrow Air Cargo Terminal',
      'Park Royal Distribution Hub',
      'Dartford Crossing Staging Yard',
    ],
    analysis: {
      congestionIndex: 72,
      onTimeRate: '96.9%',
      ecoEfficiency: '0.278%',
      estimatedMonthlySavings: '£9,450 / mo',
      riskLevel: 'Moderate',
      avgSpeedKmh: 48,
      activeUnitsEstimate: 74,
      summary:
        'ULEZ electric vans prioritized for inner-ring drops; M25 orbital routing cuts emissions by 19%.',
    },
  },
  {
    id: 'tokyo-jp',
    name: 'Tokyo',
    displayName: 'Tokyo, Japan',
    country: 'Japan',
    countryCode: 'JP',
    scope: 'city',
    lat: 35.6762,
    lng: 139.6503,
    spanDeg: 0.16,
    maxZoom: 11,
    geofenceRadiusMeters: 4500,
    platePrefix: 'TY',
    currencySymbol: '¥',
    corridors: [
      'Shuto Expressway Bayshore Route',
      'Ken-O Metropolitan Outer Ring',
      'Tomei Freight Corridor',
    ],
    hubNames: [
      'Tokyo Port Oi Container Terminal',
      'Haneda Cargo Logistics Hub',
      'Shinagawa Fulfillment Center',
      'Ichikawa Bay Staging Depot',
    ],
    analysis: {
      congestionIndex: 58,
      onTimeRate: '99.4%',
      ecoEfficiency: '0.324%',
      estimatedMonthlySavings: '¥1,420,000 / mo',
      riskLevel: 'Low',
      avgSpeedKmh: 56,
      activeUnitsEstimate: 89,
      summary:
        'Precision Bayshore slot scheduling maintains 99.4% schedule adherence with low idle variance.',
    },
  },
  {
    id: 'germany-de',
    name: 'Germany',
    displayName: 'Germany (National Network)',
    country: 'Germany',
    countryCode: 'DE',
    scope: 'country',
    lat: 51.1657,
    lng: 10.4515,
    spanDeg: 3.4,
    maxZoom: 6,
    geofenceRadiusMeters: 55000,
    platePrefix: 'DE',
    currencySymbol: '€',
    corridors: [
      'Autobahn A2 Berlin–Ruhr Corridor',
      'Autobahn A7 Hamburg–Munich Spine',
      'Autobahn A3 Frankfurt–Nuremberg',
    ],
    hubNames: [
      'Hamburg Port Eurogate Hub',
      'Frankfurt CargoCity South',
      'Duisburg Inland Intermodal Port',
      'Munich North Freight Terminal',
    ],
    analysis: {
      congestionIndex: 44,
      onTimeRate: '99.1%',
      ecoEfficiency: '0.318%',
      estimatedMonthlySavings: '€16,800 / mo',
      riskLevel: 'Low',
      avgSpeedKmh: 82,
      activeUnitsEstimate: 164,
      summary:
        'Strong Autobahn intermodal synchronization between Hamburg Port and Duisburg rail-road hubs.',
    },
  },
  {
    id: 'singapore-sg',
    name: 'Singapore',
    displayName: 'Singapore',
    country: 'Singapore',
    countryCode: 'SG',
    scope: 'city',
    lat: 1.3521,
    lng: 103.8198,
    spanDeg: 0.11,
    maxZoom: 12,
    geofenceRadiusMeters: 3200,
    platePrefix: 'SG',
    currencySymbol: 'S$',
    corridors: [
      'Ayer Rajah Expressway (AYE)',
      'Pan Island Expressway (PIE)',
      'Tampines–Changi Cargo Link',
    ],
    hubNames: [
      'Tuas Mega Port Terminal',
      'Changi Airfreight Centre',
      'Jurong Logistics Hub',
      'Pasir Panjang Container Yard',
    ],
    analysis: {
      congestionIndex: 42,
      onTimeRate: '99.5%',
      ecoEfficiency: '0.335%',
      estimatedMonthlySavings: 'S$11,900 / mo',
      riskLevel: 'Low',
      avgSpeedKmh: 62,
      activeUnitsEstimate: 64,
      summary:
        'Tuas–Changi expressway automation delivers industry-leading port turnaround and low idle loss.',
    },
  },
  {
    id: 'dubai-ae',
    name: 'Dubai',
    displayName: 'Dubai, United Arab Emirates',
    country: 'United Arab Emirates',
    countryCode: 'AE',
    scope: 'city',
    lat: 25.2048,
    lng: 55.2708,
    spanDeg: 0.19,
    maxZoom: 11,
    geofenceRadiusMeters: 5200,
    platePrefix: 'DXB',
    currencySymbol: 'AED ',
    corridors: [
      'Sheikh Mohammed Bin Zayed Rd E311',
      'Emirates Road Freight Bypass E611',
      'Jebel Ali–Al Maktoum Logistics Link',
    ],
    hubNames: [
      'Jebel Ali Free Zone (JAFZA)',
      'Dubai South Air Cargo Hub',
      'Al Quoz Industrial Depot',
      'Port Rashid Terminal',
    ],
    analysis: {
      congestionIndex: 48,
      onTimeRate: '98.7%',
      ecoEfficiency: '0.302%',
      estimatedMonthlySavings: 'AED 42,000 / mo',
      riskLevel: 'Low',
      avgSpeedKmh: 78,
      activeUnitsEstimate: 92,
      summary:
        'JAFZA to Dubai South freight corridor operates at high throughput with thermal battery alerts tuned.',
    },
  },
];

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function detectScope(type?: string, className?: string, boundingbox?: string[]): RegionScope {
  const t = (type || '').toLowerCase();
  const c = (className || '').toLowerCase();
  if (t === 'country' || t === 'nation') return 'country';
  if (
    t === 'state' ||
    t === 'province' ||
    t === 'region' ||
    t === 'administrative' && boundingbox && Math.abs(parseFloat(boundingbox[1]) - parseFloat(boundingbox[0])) > 1.0
  ) {
    if (boundingbox) {
      const latSpan = Math.abs(parseFloat(boundingbox[1]) - parseFloat(boundingbox[0]));
      if (latSpan > 6) return 'country';
      if (latSpan > 1.0) return 'state';
    }
    return 'state';
  }
  if (c === 'boundary' && boundingbox) {
    const latSpan = Math.abs(parseFloat(boundingbox[1]) - parseFloat(boundingbox[0]));
    if (latSpan > 6) return 'country';
    if (latSpan > 1.0) return 'state';
  }
  return 'city';
}

export function buildRegionFromCoordinates(params: {
  name: string;
  displayName: string;
  country?: string;
  countryCode?: string;
  scope: RegionScope;
  lat: number;
  lng: number;
}): FleetRegion {
  const { name, displayName, country = name, countryCode = 'GL', scope, lat, lng } = params;
  const seed = deterministicHash(displayName.toLowerCase());

  const spanDeg = scope === 'country' ? 3.8 : scope === 'state' ? 1.5 : 0.15;
  const maxZoom = scope === 'country' ? 6 : scope === 'state' ? 7 : 12;
  const geofenceRadiusMeters =
    scope === 'country' ? 65000 : scope === 'state' ? 28000 : 4200;

  const prefix =
    (countryCode || name).replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || 'FG';
  const congestionIndex = 38 + (seed % 44);
  const avgSpeedKmh = scope === 'city' ? 46 + (seed % 26) : 68 + (seed % 22);
  const onTime = (95.4 + ((seed % 42) / 10)).toFixed(1);
  const eco = (0.24 + ((seed % 95) / 1000)).toFixed(3);
  const savingsAmt = 6500 + (seed % 140) * 120;
  const riskLevel: 'Low' | 'Moderate' | 'Elevated' =
    congestionIndex > 70 ? 'Elevated' : congestionIndex > 52 ? 'Moderate' : 'Low';

  const short = name.split(',')[0].trim();

  return {
    id: `${short.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${seed % 9999}`,
    name: short,
    displayName,
    country,
    countryCode: prefix,
    scope,
    lat,
    lng,
    spanDeg,
    maxZoom,
    geofenceRadiusMeters,
    platePrefix: prefix,
    currencySymbol: prefix === 'IN' ? '₹' : prefix === 'GB' ? '£' : prefix === 'DE' ? '€' : '$',
    corridors: [
      `${short} North–South Express Corridor`,
      `${short} Outer Ring Freight Bypass`,
      `${short} Port & Airport Cargo Link`,
    ],
    hubNames: [
      `${short} Central Logistics Hub`,
      `${short} Industrial Staging Zone`,
      `${short} Eastern Freight Depot`,
      `${short} Cargo Terminal Gate`,
    ],
    analysis: {
      congestionIndex,
      onTimeRate: `${onTime}%`,
      ecoEfficiency: `${eco}%`,
      estimatedMonthlySavings:
        prefix === 'IN'
          ? `₹${(savingsAmt * 80).toLocaleString()} / mo`
          : `$${savingsAmt.toLocaleString()} / mo`,
      riskLevel,
      avgSpeedKmh,
      activeUnitsEstimate: 48 + (seed % 120),
      summary:
        scope === 'country'
          ? `National trunk telemetry across ${short}: inter-regional corridors balanced with predictive fuel & breach monitoring.`
          : scope === 'state'
          ? `Regional highway network across ${short}: industrial belt corridors active with automated speed & perimeter checks.`
          : `Urban & metro freight corridors in ${short}: live waypoint tracking, depot geofencing, and peak congestion routing active.`,
    },
  };
}

interface NominatimItem {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  type?: string;
  class?: string;
  boundingbox?: string[];
  address?: {
    city?: string;
    town?: string;
    state?: string;
    country?: string;
    country_code?: string;
  };
}

export async function searchLocations(query: string): Promise<FleetRegion[]> {
  const q = query.trim().toLowerCase();
  if (!q) return PRESET_REGIONS;

  const localMatches = PRESET_REGIONS.filter(
    (r) =>
      r.name.toLowerCase().includes(q) ||
      r.displayName.toLowerCase().includes(q) ||
      r.country.toLowerCase().includes(q)
  );

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&q=${encodeURIComponent(
        query.trim()
      )}`,
      {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      }
    );
    window.clearTimeout(timer);

    if (!res.ok) return localMatches;
    const data = (await res.json()) as NominatimItem[];

    const remoteRegions: FleetRegion[] = data.map((item) => {
      const primary =
        item.address?.city ||
        item.address?.town ||
        item.address?.state ||
        item.address?.country ||
        item.display_name.split(',')[0];
      const scope = detectScope(item.type, item.class, item.boundingbox);
      return buildRegionFromCoordinates({
        name: primary,
        displayName: item.display_name.split(',').slice(0, 3).join(', ').trim(),
        country: item.address?.country || primary,
        countryCode: (item.address?.country_code || 'GL').toUpperCase(),
        scope,
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
      });
    });

    // Combine deduplicated local + remote
    const seen = new Set(localMatches.map((r) => r.name.toLowerCase()));
    const merged = [...localMatches];
    remoteRegions.forEach((r) => {
      if (!seen.has(r.name.toLowerCase())) {
        seen.add(r.name.toLowerCase());
        merged.push(r);
      }
    });
    return merged;
  } catch {
    return localMatches;
  }
}

