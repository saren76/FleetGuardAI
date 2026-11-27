# FleetGuardAI — Fleet Intelligence & Geofencing Platform

FleetGuardAI is an enterprise-grade fleet intelligence, real-time GPS telemetry tracking, and dynamic geofencing platform built with React 18, TypeScript, Vite, Tailwind CSS, Leaflet, and Supabase.

---

## Key Highlights & Capabilities

- **Futuristic 3-Column Cockpit Dashboard**:
  - **Slim Icon Rail Navigation** with quick page routing and dual-theme switcher.
  - **Vehicles List Drawer** with live status badges (`En Route`, `On Staging`, `Maintenance`), registration IDs, and proximity metrics.
  - **Interactive Leaflet Real Map** using 100% free Esri tiles (no API keys, zero watermarks), high-contrast glowing polyline breadcrumb trails (`#00F59B`, `#00D2FF`, `#FF6B4A`), and circular geofence perimeters.
  - **2-Tier Lower Telemetry Console** displaying corridor waypoint distance, eco efficiency, engine hours, odometer, remaining fuel, and unit power ratings.
  - **Analytics Sidebar Panels** with route optimization wave charts, driver performance filters, Bengaluru corridor dropdowns, fuel/velocity histograms, and maintenance arc gauges.
- **Global Search Engine (`GlobalSearch.tsx`)**:
  - Live multi-category autocomplete search across **Vehicles**, **Geofences**, **Corridors**, and **Drivers**.
  - Global keyboard shortcut: <kbd>Ctrl</kbd> + <kbd>K</kbd> / <kbd>⌘K</kbd> to focus, <kbd>ESC</kbd> to dismiss.
  - Instant camera pan and telemetry sync upon selecting any search item.
- **Autonomous GPS Simulation Engine (`gpsSimulator.ts`)**:
  - Trigonometric Haversine route interpolation across actual geodetic waypoints.
  - Speed multipliers (`1x`, `2x`, `5x`, `10x`), pause/resume, and reset.
  - Synthetic anomaly injection: Speeding violations, geofence breaches, and route deviations.
- **Dual-Theme Engine (`ThemeContext.tsx`)**:
  - Instant switching between **Cockpit Dark Navy** (`#070D18`) and **Cloud Light Mode** (`#F4F7FB`).
  - High-contrast neon accents tuned for maximum legibility in both modes.
  - Automatic persistence to `localStorage`.
- **Bengaluru Freight Corridors Dataset**:
  - Dedicated commercial fleet (Tata Prima 5530.S, Ashok Leyland AVTR, Tata Ace EV, BharatBenz 2823R, etc.) with Karnataka (`KA`) registration plates and local drivers.
  - Geofence staging depots: Peenya Industrial Area, Electronic City Phase II, Whitefield ITPL ICD, and Kempegowda International Airport (BLR) Cargo Terminal.

---

## Technology Stack

- **Frontend**: React 18.3, TypeScript 5.6, Vite 6.0
- **Styling**: Tailwind CSS 3.4 (`darkMode: 'class'`)
- **Mapping**: Leaflet 1.9, Esri World Dark Gray Base & World Street Map
- **Icons**: Lucide React
- **Backend**: Supabase JS SDK 2.47
- **Typography**: Plus Jakarta Sans

---

## Directory Structure

```text
FleetGuardAI/
├── src/
│   ├── components/
│   │   ├── GlobalSearch.tsx         # Live multi-category autocomplete search
│   │   ├── Header.tsx               # Top command bar with search and theme toggle
│   │   ├── LowerTelemetryBar.tsx    # 2-tier telemetry metrics bar
│   │   ├── RealFleetMap.tsx         # Interactive Leaflet map with neon trails
│   │   ├── RightSidebarPanels.tsx   # Wave chart, driver pills, histograms, arc gauge
│   │   ├── SimulationController.tsx # Simulation speed & anomaly trigger strip
│   │   ├── SlimSidebar.tsx          # Modern icon rail navigation
│   │   ├── VehicleListDrawer.tsx    # Vehicles list drawer with status badges
│   │   └── ...
│   ├── context/
│   │   └── ThemeContext.tsx         # Global Dark/Light theme provider
│   ├── hooks/
│   │   ├── useGpsSimulation.ts      # Live simulation loop and telemetry hook
│   │   └── useRealtime.ts           # Supabase realtime state hook
│   ├── pages/
│   │   ├── Dashboard.tsx            # Primary cockpit operations view
│   │   ├── Tracking.tsx             # Telemetry inspection table
│   │   ├── Geofences.tsx            # Geofence boundary management
│   │   ├── Alerts.tsx               # Incident logging & resolution
│   │   └── AIInsights.tsx           # Predictive intelligence & fuel savings
│   ├── services/
│   │   ├── vehicleService.ts        # Fleet telemetry dataset & aggregations
│   │   ├── geofenceService.ts       # Depot perimeters & breach detection
│   │   ├── alertService.ts          # Incident queue & severity tagging
│   │   └── aiService.ts             # Predictive maintenance & optimization
│   ├── simulation/
│   │   └── gpsSimulator.ts          # Waypoint interpolation engine
│   └── types/
│       └── index.ts                 # Core TypeScript definitions
└── ...
```

---

## How to Run

```bash
# 1. Install dependencies
npm install

# 2. Start local development server
npm run dev

# 3. Type check with TypeScript compiler
npx tsc --noEmit

# 4. Build for production
npm run build
```

Local development server URL: **`http://localhost:5173/`**.
