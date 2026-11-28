import React, { useEffect, useRef, useState } from 'react';
import { BrandMark } from '../components/BrandMark';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import '../styles/landing.css';

interface SimVehicle {
  id: string;
  kind: string;
  ax: number;
  ay: number;
  fx: number;
  fy: number;
  px: number;
  py: number;
  ox: number;
  oy: number;
  trail: { x: number; y: number }[];
  inside: boolean | null;
  x: number;
  y: number;
  kmh: number;
  hd: number;
  dx: number;
  dy: number;
}

interface SimAlert {
  veh: number;
  type: 'entered' | 'left';
  t: number;
  fresh?: boolean;
}

interface RosterSnapshot {
  kmh: number;
  inside: boolean;
}

const ZONE = 'Depot Zone';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_LABELS = [
  'Use 8 or more characters with letters, numbers and a symbol.',
  'Weak. Add more characters and variety.',
  'Fair. Mix upper and lower case.',
  'Good. A symbol would make it stronger.',
  'Strong password.',
];

const INITIAL_VEHICLES: Omit<
  SimVehicle,
  'trail' | 'inside' | 'x' | 'y' | 'kmh' | 'hd' | 'dx' | 'dy'
>[] = [
  { id: 'FG-01', kind: 'Delivery van', ax: 1.9, ay: 1.1, fx: 0.21, fy: 0.29, px: 0.4, py: 1.7, ox: -0.2, oy: 0.1 },
  { id: 'FG-02', kind: 'Light truck', ax: 1.2, ay: 1.5, fx: 0.33, fy: 0.24, px: 2.2, py: 0.3, ox: 0.3, oy: -0.2 },
  { id: 'FG-03', kind: 'Pickup', ax: 2.4, ay: 0.9, fx: 0.17, fy: 0.37, px: 4.1, py: 2.6, ox: 0, oy: 0.25 },
  { id: 'FG-04', kind: 'Delivery van', ax: 1.5, ay: 1.3, fx: 0.27, fy: 0.19, px: 5.3, py: 4.4, ox: 0.4, oy: 0.1 },
  { id: 'FG-05', kind: 'Box truck', ax: 2.1, ay: 1.6, fx: 0.14, fy: 0.31, px: 1, py: 5.2, ox: -0.35, oy: -0.1 },
];

function passwordScore(p: string): number {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return p.length ? Math.max(1, s) : 0;
}

function fmtTime(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-GB');
}

function hexAlpha(hex: string, a: number): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return `rgba(128,128,128,${a})`;
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

export const LandingAuth: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const { login, signup, enterDemo } = useAuth();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const landingRef = useRef<HTMLDivElement>(null);
  const focusRowRef = useRef<number>(-1);
  const phaseRef = useRef<number>(0);

  const [activePhase, setActivePhase] = useState<number>(0);
  const [rosterSnap, setRosterSnap] = useState<RosterSnapshot[]>(() =>
    INITIAL_VEHICLES.map(() => ({ kmh: 42, inside: false }))
  );
  const [alerts, setAlerts] = useState<SimAlert[]>(() => {
    const now0 = Date.now();
    return [
      { veh: 2, type: 'left', t: now0 - 210000 },
      { veh: 0, type: 'entered', t: now0 - 540000 },
      { veh: 3, type: 'left', t: now0 - 1260000 },
    ];
  });
  const [totalCrossings, setTotalCrossings] = useState<number>(3);
  const [lastEventText, setLastEventText] = useState<string>(
    'Waiting for the next crossing…'
  );
  const [filter, setFilter] = useState<'all' | 'entered' | 'left'>('all');
  const [bumpKey, setBumpKey] = useState<number>(0);

  // Auth form state
  const [tab, setTab] = useState<'login' | 'signup'>('login');
  const [liEmail, setLiEmail] = useState('');
  const [liPass, setLiPass] = useState('');
  const [liKeep, setLiKeep] = useState(true);
  const [liEmailErr, setLiEmailErr] = useState('');
  const [liPassErr, setLiPassErr] = useState('');
  const [loginNote, setLoginNote] = useState('');
  const [showLiPass, setShowLiPass] = useState(false);

  const [suName, setSuName] = useState('');
  const [suFleet, setSuFleet] = useState('');
  const [suEmail, setSuEmail] = useState('');
  const [suPass, setSuPass] = useState('');
  const [suTerms, setSuTerms] = useState(false);
  const [suNameErr, setSuNameErr] = useState('');
  const [suFleetErr, setSuFleetErr] = useState('');
  const [suEmailErr, setSuEmailErr] = useState('');
  const [suPassErr, setSuPassErr] = useState('');
  const [suTermsErr, setSuTermsErr] = useState('');
  const [showSuPass, setShowSuPass] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [doneState, setDoneState] = useState<{
    title: string;
    sub: string;
    action: () => Promise<void> | void;
  } | null>(null);

  const suScore = passwordScore(suPass);

  // Canvas & scroll simulation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const vehicles: SimVehicle[] = INITIAL_VEHICLES.map((v) => ({
      ...v,
      trail: [],
      inside: null,
      x: 0,
      y: 0,
      kmh: 0,
      hd: 0,
      dx: 0,
      dy: 0,
    }));

    let W = 0;
    let H = 0;
    const G = { x: 0, y: 0 };
    let R = 200;
    let poly: { x: number; y: number }[] = [];
    const ripples: { x: number; y: number; born: number }[] = [];
    const geo = { draw: 1, bold: 0, flash: 0 };
    const PH = [
      { z: 1, f: 0 },
      { z: 1.05, f: 0 },
      { z: 1.25, f: 1 },
      { z: 1.25, f: 1 },
      { z: 1, f: 0 },
    ];
    const cam = { z: 1, f: 0 };
    let scrollP = 0;
    const mouse = {
      x: -999,
      y: -999,
      ex: -999,
      ey: -999,
      nx: 0.5,
      ny: 0.5,
      sx: 0.5,
      sy: 0.5,
      has: false,
    };
    const tilt = { x: 0, y: 0 };

    const readColors = () => {
      const cs = getComputedStyle(document.documentElement);
      const g = (n: string) => cs.getPropertyValue(n).trim();
      return {
        fg: g('--fg-text') || '#E8F0EC',
        muted: g('--fg-muted') || '#97ACA6',
        grid: g('--fg-grid') || '#4A686F',
        geo: g('--fg-geo') || '#37D4C4',
        alert: g('--fg-alert') || '#FF6A4D',
        accent: g('--fg-accent') || '#FFB800',
        surface: g('--fg-surface') || '#111D21',
        v: [
          g('--fg-v1') || '#5CC8FF',
          g('--fg-v2') || '#6EE7B7',
          g('--fg-v3') || '#A78BFA',
          g('--fg-v4') || '#F472B6',
          g('--fg-v5') || '#E5C07B',
        ],
      };
    };

    let colors = readColors();

    const vehAt = (v: SimVehicle, t: number) => {
      const a = v.fx * t + v.px;
      const b = v.fy * t + v.py;
      v.x = G.x + R * (v.ox + v.ax * Math.sin(a));
      v.y = G.y + R * (v.oy + v.ay * Math.cos(b));
      v.dx = R * v.ax * v.fx * Math.cos(a);
      v.dy = -R * v.ay * v.fy * Math.sin(b);
      const sp = Math.hypot(v.dx, v.dy);
      v.kmh = Math.max(12, Math.min(78, Math.round(sp * 0.75 + 10)));
      v.hd = Math.round(((Math.atan2(v.dx, -v.dy) * 180) / Math.PI + 360) % 360);
    };

    const inPoly = (x: number, y: number) => {
      let c = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const a = poly[i];
        const b = poly[j];
        if (
          a.y > y !== b.y > y &&
          x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x
        ) {
          c = !c;
        }
      }
      return c;
    };

    const P = (x: number, y: number, d: number) => {
      const px = G.x * cam.f + (W / 2) * (1 - cam.f);
      const py = G.y * cam.f + (H / 2) * (1 - cam.f);
      const sx = px + (x - px) * cam.z - (mouse.sx - 0.5) * d;
      const sy =
        py + (y - py) * cam.z - (mouse.sy - 0.5) * d - (scrollP - 0.5) * d * 1.4;
      return { x: sx, y: sy };
    };

    const rr = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
      else ctx.rect(x, y, w, h);
    };

    let simT = 6;

    const nearest = () => {
      if (focusRowRef.current >= 0) return focusRowRef.current;
      if (!mouse.has) return -1;
      let best = -1;
      let bd = 150;
      vehicles.forEach((v, i) => {
        const s = P(v.x, v.y, 26);
        const d = Math.hypot(s.x - mouse.ex, s.y - mouse.ey);
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      return best;
    };

    const paint = () => {
      colors = readColors();
      ctx.clearRect(0, 0, W, H);
      const t = simT;
      const fi = nearest();

      if (mouse.has) {
        const gr = ctx.createRadialGradient(
          mouse.ex,
          mouse.ey,
          0,
          mouse.ex,
          mouse.ey,
          260
        );
        gr.addColorStop(0, hexAlpha(colors.geo, 0.13));
        gr.addColorStop(1, hexAlpha(colors.geo, 0));
        ctx.fillStyle = gr;
        ctx.fillRect(0, 0, W, H);
      }

      const S = 34;
      const cols = Math.ceil(W / S) + 2;
      const rows = Math.ceil(H / S) + 2;
      ctx.fillStyle = colors.grid;
      for (let i = -1; i < cols; i++) {
        for (let j = -1; j < rows; j++) {
          const p = P(i * S, j * S, 8);
          let sx = p.x;
          let sy = p.y;
          let a = 0.3;
          let sz = 1.7;
          if (mouse.has) {
            const dx = sx - mouse.ex;
            const dy = sy - mouse.ey;
            const d = Math.hypot(dx, dy);
            if (d < 180 && d > 0.1) {
              const f = 1 - d / 180;
              const f2 = f * f;
              sx += (dx / d) * f2 * 18;
              sy += (dy / d) * f2 * 18;
              a = 0.3 + f * 0.6;
              sz = 1.7 + f * 1.8;
            }
          }
          ctx.globalAlpha = a;
          ctx.fillRect(sx - sz / 2, sy - sz / 2, sz, sz);
        }
      }
      ctx.globalAlpha = 1;

      const c0 = P(G.x, G.y, 10);
      ctx.strokeStyle = hexAlpha(colors.muted, 0.22);
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 8]);
      ctx.font = '10px "IBM Plex Mono",monospace';
      ctx.fillStyle = hexAlpha(colors.muted, 0.55);
      (
        [
          [1.6, '250 m'],
          [2.7, '500 m'],
          [3.8, '750 m'],
        ] as [number, string][]
      ).forEach(([mult, label]) => {
        const rad = R * mult * cam.z;
        ctx.beginPath();
        ctx.arc(c0.x, c0.y, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillText(
          label,
          c0.x + rad * Math.cos(-0.6) + 6,
          c0.y + rad * Math.sin(-0.6)
        );
      });
      ctx.setLineDash([]);

      const pts = poly.map((q) => P(q.x, q.y, 16));
      if (pts.length) {
        ctx.beginPath();
        pts.forEach((q, k) => (k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
        ctx.closePath();
        ctx.fillStyle = hexAlpha(colors.geo, 0.05 + 0.09 * geo.bold);
        ctx.fill();
        ctx.strokeStyle = hexAlpha(colors.geo, 0.35);
        ctx.lineWidth = 1.6;
        ctx.setLineDash([7, 7]);
        ctx.stroke();
        ctx.setLineDash([]);

        if (geo.bold > 0.01) {
          let per = 0;
          const segs: number[] = [];
          for (let k = 0; k < pts.length; k++) {
            const q = pts[k];
            const n = pts[(k + 1) % pts.length];
            const l = Math.hypot(n.x - q.x, n.y - q.y);
            segs.push(l);
            per += l;
          }
          let left = geo.draw * per;
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let k2 = 0; k2 < pts.length && left > 0; k2++) {
            const a2 = pts[k2];
            const b2 = pts[(k2 + 1) % pts.length];
            const take = Math.min(1, left / segs[k2]);
            ctx.lineTo(a2.x + (b2.x - a2.x) * take, a2.y + (b2.y - a2.y) * take);
            left -= segs[k2];
          }
          ctx.strokeStyle = hexAlpha(colors.geo, 0.95 * geo.bold);
          ctx.lineWidth = 2.6;
          ctx.stroke();
          pts.forEach((q, k) => {
            ctx.beginPath();
            ctx.arc(
              q.x,
              q.y,
              (3.5 + 1.4 * Math.sin(t * 3 + k)) * geo.bold,
              0,
              Math.PI * 2
            );
            ctx.fillStyle = hexAlpha(colors.geo, geo.bold);
            ctx.fill();
          });
        }
        if (geo.flash > 0.01) {
          ctx.beginPath();
          pts.forEach((q, k) => (k ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
          ctx.closePath();
          ctx.strokeStyle = hexAlpha(colors.alert, geo.flash);
          ctx.lineWidth = 4;
          ctx.stroke();
        }
      }

      ctx.font = '500 11px "IBM Plex Mono",monospace';
      if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '3px';
      ctx.fillStyle = hexAlpha(colors.geo, 0.55 + 0.3 * geo.bold);
      ctx.textAlign = 'center';
      ctx.fillText(ZONE.toUpperCase(), c0.x, c0.y + 4);
      ctx.textAlign = 'left';
      if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px';

      vehicles.forEach((v, i) => {
        const tr = v.trail;
        if (tr.length < 2) return;
        for (let k = 1; k < tr.length; k++) {
          const s1 = P(tr[k - 1].x, tr[k - 1].y, 22);
          const s2 = P(tr[k].x, tr[k].y, 22);
          ctx.strokeStyle = hexAlpha(
            colors.v[i],
            (k / tr.length) * (i === fi ? 0.9 : 0.5)
          );
          ctx.lineWidth = i === fi ? 2.4 : 1.8;
          ctx.beginPath();
          ctx.moveTo(s1.x, s1.y);
          ctx.lineTo(s2.x, s2.y);
          ctx.stroke();
        }
      });

      for (let rIdx = ripples.length - 1; rIdx >= 0; rIdx--) {
        if (t - ripples[rIdx].born >= 1.8) ripples.splice(rIdx, 1);
      }
      ripples.forEach((r) => {
        const k = (t - r.born) / 1.8;
        const s = P(r.x, r.y, 22);
        ctx.strokeStyle = hexAlpha(colors.alert, (1 - k) * 0.9);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 10 + k * 70 * cam.z, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = hexAlpha(colors.alert, (1 - k) * 0.5);
        ctx.beginPath();
        ctx.arc(s.x, s.y, 6 + k * 40 * cam.z, 0, Math.PI * 2);
        ctx.stroke();
      });

      const sp: { x: number; y: number }[] = [];
      vehicles.forEach((v, i) => {
        const s = P(v.x, v.y, 26);
        sp.push(s);
        const th = Math.atan2(v.dy, v.dx);
        if (v.inside) {
          ctx.strokeStyle = hexAlpha(colors.geo, 0.7);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(s.x, s.y, 10, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (i === fi) {
          ctx.strokeStyle = colors.v[i];
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(s.x, s.y, 16 + 1.5 * Math.sin(t * 5), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = colors.v[i];
        ctx.beginPath();
        ctx.moveTo(s.x + Math.cos(th) * 11, s.y + Math.sin(th) * 11);
        ctx.lineTo(s.x + Math.cos(th + 2.5) * 7, s.y + Math.sin(th + 2.5) * 7);
        ctx.lineTo(s.x + Math.cos(th - 2.5) * 7, s.y + Math.sin(th - 2.5) * 7);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.arc(s.x, s.y, 4.4, 0, Math.PI * 2);
        ctx.fill();
        if (phaseRef.current === 1 && i !== fi) {
          ctx.font = '500 10.5px "IBM Plex Mono",monospace';
          ctx.fillStyle = hexAlpha(colors.fg, 0.8);
          ctx.fillText(`${v.id}  ${v.kmh} km/h`, s.x + 14, s.y - 10);
        }
      });

      if (fi >= 0) {
        const v = vehicles[fi];
        const s = sp[fi];
        const lines = [
          `${v.id}  ${v.kind}`,
          `${v.kmh} km/h  ·  heading ${v.hd}°`,
          `${v.inside ? 'Inside ' : 'Outside '}${ZONE}`,
        ];
        ctx.font = '500 12px "IBM Plex Mono",monospace';
        let w = 0;
        lines.forEach((l) => {
          w = Math.max(w, ctx.measureText(l).width);
        });
        w += 22;
        const h = 64;
        let bx = s.x + 20;
        let by = s.y - h - 14;
        if (bx + w > W - 8) bx = s.x - 20 - w;
        if (by < 8) by = s.y + 16;
        ctx.fillStyle = hexAlpha(colors.surface, 0.94);
        rr(bx, by, w, h, 8);
        ctx.fill();
        ctx.strokeStyle = colors.v[fi];
        ctx.lineWidth = 1.2;
        rr(bx, by, w, h, 8);
        ctx.stroke();
        ctx.fillStyle = colors.v[fi];
        ctx.fillText(lines[0], bx + 11, by + 21);
        ctx.fillStyle = colors.fg;
        ctx.fillText(lines[1], bx + 11, by + 39);
        ctx.fillStyle = v.inside ? colors.geo : colors.muted;
        ctx.fillText(lines[2], bx + 11, by + 56);
      }

      if (mouse.has) {
        const rx = mouse.ex;
        const ry = mouse.ey;
        if (fi >= 0 && focusRowRef.current < 0) {
          ctx.strokeStyle = hexAlpha(colors.v[fi], 0.5);
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 4]);
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(sp[fi].x, sp[fi].y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.strokeStyle = hexAlpha(colors.accent, 0.9);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(rx, ry, 16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].forEach((d) => {
          ctx.moveTo(rx + d[0] * 16, ry + d[1] * 16);
          ctx.lineTo(rx + d[0] * 23, ry + d[1] * 23);
        });
        ctx.stroke();
        ctx.fillStyle = colors.accent;
        ctx.beginPath();
        ctx.arc(rx, ry, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      G.x = W >= 960 ? Math.max(300, (W - 470) * 0.5) : W * 0.5;
      G.y = H * 0.52;
      R = Math.max(90, Math.min(230, Math.min(W, H) * 0.22));
      const ang = [0, 60, 120, 180, 240, 300];
      const jit = [-8, 6, -4, 10, -6, 4];
      const rf = [1, 0.86, 1.08, 0.92, 1.04, 0.82];
      poly = ang.map((a, k) => {
        const r = ((a - 90 + jit[k]) * Math.PI) / 180;
        return {
          x: G.x + Math.cos(r) * R * rf[k],
          y: G.y + Math.sin(r) * R * rf[k],
        };
      });
      vehicles.forEach((v) => {
        v.trail.length = 0;
        v.inside = null;
      });
      if (reduce) paint();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      mouse.has = true;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.nx = e.clientX / Math.max(1, W);
      mouse.ny = e.clientY / Math.max(1, H);
      if (mouse.ex < -900) {
        mouse.ex = mouse.x;
        mouse.ey = mouse.y;
      }
    };

    const onMouseLeave = () => {
      mouse.has = false;
    };

    const onScroll = () => {
      const max = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      scrollP = Math.min(1, Math.max(0, window.scrollY / max));
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${scrollP.toFixed(4)})`;
      }
      if (reduce) paint();
    };

    let rt: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(rt);
      rt = setTimeout(resize, 80);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);

    // IntersectionObserver for scroll phases
    const sections = Array.from(
      landingRef.current?.querySelectorAll('.fg-story') || []
    );
    let io: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window && sections.length) {
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const idx = sections.indexOf(entry.target);
              if (idx >= 0 && idx !== phaseRef.current) {
                const prev = phaseRef.current;
                phaseRef.current = idx;
                setActivePhase(idx);
                if (idx >= 2 && prev < 2) {
                  geo.draw = reduce ? 1 : 0;
                }
                if (reduce) {
                  cam.z = PH[idx].z;
                  cam.f = PH[idx].f;
                  paint();
                }
              }
            }
          });
        },
        { rootMargin: '-45% 0px -50% 0px' }
      );
      sections.forEach((s) => io?.observe(s));
    }

    resize();
    onScroll();

    let rafId = 0;
    let last = performance.now();
    let trailT = 0;
    let domT = 0;
    let warm = 0;

    const step = (dt: number) => {
      simT += dt;
      warm += dt;
      mouse.sx += (mouse.nx - mouse.sx) * 0.06;
      mouse.sy += (mouse.ny - mouse.sy) * 0.06;
      if (!mouse.has) {
        mouse.nx = 0.5 + Math.sin(simT * 0.2) * 0.08;
        mouse.ny = 0.5 + Math.cos(simT * 0.17) * 0.08;
      }
      mouse.ex += (mouse.x - mouse.ex) * 0.3;
      mouse.ey += (mouse.y - mouse.ey) * 0.3;

      const tg = PH[phaseRef.current] || PH[0];
      cam.z += (tg.z - cam.z) * 0.045;
      cam.f += (tg.f - cam.f) * 0.045;

      const wantBold = phaseRef.current >= 2 ? 1 : 0;
      geo.bold += (wantBold - geo.bold) * 0.06;
      if (phaseRef.current >= 2 && geo.draw < 1) {
        geo.draw = Math.min(1, geo.draw + dt / 1.6);
      }
      geo.flash = Math.max(0, geo.flash - dt * 1.2);

      trailT += dt;
      const addTrail = trailT > 0.09;
      if (addTrail) trailT = 0;

      vehicles.forEach((v, i) => {
        vehAt(v, simT);
        if (addTrail) {
          v.trail.push({ x: v.x, y: v.y });
          if (v.trail.length > 38) v.trail.shift();
        }
        const ins = inPoly(v.x, v.y);
        if (v.inside === null) {
          v.inside = ins;
        } else if (ins !== v.inside) {
          v.inside = ins;
          if (warm > 1.5) {
            const type: 'entered' | 'left' = ins ? 'entered' : 'left';
            const ts = Date.now();
            ripples.push({ x: v.x, y: v.y, born: simT });
            geo.flash = 1;
            setLastEventText(
              `Latest: ${v.id} ${type} ${ZONE} at ${fmtTime(ts)}`
            );
            setAlerts((prev) =>
              [{ veh: i, type, t: ts, fresh: true }, ...prev].slice(0, 40)
            );
            setTotalCrossings((c) => c + 1);
            setBumpKey((k) => k + 1);
          }
        }
      });

      if (landingRef.current) {
        landingRef.current.style.setProperty('--px', (mouse.sx - 0.5).toFixed(3));
        landingRef.current.style.setProperty('--py', (mouse.sy - 0.5).toFixed(3));
      }

      const card = cardRef.current;
      if (card) {
        let tx = 0;
        let ty = 0;
        if (mouse.has && !card.matches(':focus-within')) {
          tx = -(mouse.ny - 0.5) * 5;
          ty = (mouse.nx - 0.5) * 5;
        }
        tilt.x += (tx - tilt.x) * 0.1;
        tilt.y += (ty - tilt.y) * 0.1;
        card.style.setProperty('--rx', `${tilt.x.toFixed(2)}deg`);
        card.style.setProperty('--ry', `${tilt.y.toFixed(2)}deg`);
        if (mouse.has) {
          const cr = card.getBoundingClientRect();
          card.style.setProperty(
            '--mx',
            `${Math.max(0, Math.min(cr.width, mouse.x - cr.left)).toFixed(0)}px`
          );
          card.style.setProperty(
            '--my',
            `${Math.max(0, Math.min(cr.height, mouse.y - cr.top)).toFixed(0)}px`
          );
        }
      }

      domT += dt;
      if (domT > 0.25) {
        domT = 0;
        setRosterSnap(
          vehicles.map((v) => ({ kmh: v.kmh, inside: Boolean(v.inside) }))
        );
      }
    };

    if (reduce) {
      vehicles.forEach((v) => {
        vehAt(v, 12);
        v.inside = inPoly(v.x, v.y);
      });
      setRosterSnap(
        vehicles.map((v) => ({ kmh: v.kmh, inside: Boolean(v.inside) }))
      );
      geo.bold = 0;
      paint();
    } else {
      const loop = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
        last = now;
        step(dt);
        paint();
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(rt);
      io?.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, [theme]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const switchTab = (next: 'login' | 'signup') => {
    setTab(next);
    setLiEmailErr('');
    setLiPassErr('');
    setLoginNote('');
    setSuNameErr('');
    setSuFleetErr('');
    setSuEmailErr('');
    setSuPassErr('');
    setSuTermsErr('');
  };

  const beginCompletion = (
    title: string,
    sub: string,
    action: () => Promise<void> | void
  ) => {
    setSubmitting(true);
    setTimeout(async () => {
      setSubmitting(false);
      setDoneState({ title, sub, action });
      setTimeout(() => {
        void action();
      }, 950);
    }, 550);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const em = liEmail.trim();
    const eErr = !em
      ? 'Enter your work email.'
      : !EMAIL_RE.test(em)
      ? 'Enter a valid email like you@company.com.'
      : '';
    const pErr = !liPass ? 'Enter your password.' : '';
    setLiEmailErr(eErr);
    setLiPassErr(pErr);
    if (eErr || pErr) return;

    beginCompletion(
      'Signed in',
      'Opening the FleetGuard AI operations cockpit with live Bengaluru GPS telemetry, geofences, and predictive diagnostics.',
      async () => {
        try {
          await login({ email: em, password: liPass, remember: liKeep });
        } catch (err) {
          setDoneState(null);
          setLoginNote(
            err instanceof Error ? err.message : 'Unable to sign in.'
          );
        }
      }
    );
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nm = suName.trim();
    const fl = suFleet.trim();
    const em = suEmail.trim();

    const nErr = !nm ? 'Enter your full name.' : '';
    const fErr = !fl ? 'Enter your fleet or company name.' : '';
    const eErr = !em
      ? 'Enter your work email.'
      : !EMAIL_RE.test(em)
      ? 'Enter a valid email like you@company.com.'
      : '';
    const pErr =
      suPass.length < 8
        ? 'Use at least 8 characters.'
        : suScore < 2
        ? 'Add upper and lower case letters or a number.'
        : '';
    const tErr = !suTerms ? 'Accept the terms to continue.' : '';

    setSuNameErr(nErr);
    setSuFleetErr(fErr);
    setSuEmailErr(eErr);
    setSuPassErr(pErr);
    setSuTermsErr(tErr);
    if (nErr || fErr || eErr || pErr || tErr) return;

    beginCompletion(
      `Welcome, ${nm.split(' ')[0]}`,
      `Your workspace for ${fl} is ready with live map tracking, geofence alerts, and AI insights.`,
      async () => {
        try {
          await signup({ name: nm, company: fl, email: em, password: suPass });
        } catch (err) {
          setDoneState(null);
          setLoginNote(
            err instanceof Error ? err.message : 'Unable to create workspace.'
          );
        }
      }
    );
  };

  const handleOpenDemo = () => {
    setDoneState({
      title: 'Demo fleet opening',
      sub: 'Launching the full FleetGuard AI cockpit with live Condense streaming, Bengaluru geofences, and AI diagnostics.',
      action: () => enterDemo(),
    });
    setTimeout(() => {
      enterDemo();
    }, 850);
  };

  const filteredAlerts = alerts
    .filter((a) => filter === 'all' || a.type === filter)
    .slice(0, 6);

  return (
    <div className="fg-landing" ref={landingRef}>
      <canvas className="fg-scene" ref={canvasRef} aria-hidden="true" />

      <header className="fg-top">
        <div className="fg-top-in">
          <div className="fg-brand">
            <BrandMark size={30} />
            <span>
              FleetGuard <b>AI</b>
            </span>
          </div>

          <nav className="fg-steps" aria-label="Workflow">
            {[
              ['view', 'View', 1],
              ['define', 'Define', 2],
              ['detect', 'Detect', 3],
              ['review', 'Review', 4],
            ].map(([key, label, idx]) => (
              <button
                key={key}
                type="button"
                aria-current={activePhase === idx ? 'step' : undefined}
                onClick={() => scrollToSection(`sec-${key}`)}
              >
                {label}
              </button>
            ))}
          </nav>

          <button
            className="fg-icon-btn"
            type="button"
            onClick={toggleTheme}
            aria-label="Switch colour theme"
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <circle
                cx="12"
                cy="12"
                r="8"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
            </svg>
          </button>
        </div>
        <i className="fg-bar" ref={barRef} />
      </header>

      <main className="fg-layout">
        <section
          className={`fg-story fg-story-hero${activePhase === 0 ? ' is-active' : ''}`}
          id="sec-hero"
          data-phase="0"
        >
          <p className="fg-eyebrow">FleetGuard AI · Fleet monitoring &amp; intelligence</p>
          <h1>
            Know where every vehicle is. Know the moment it <em>leaves</em>.
          </h1>
          <p className="fg-lead">
            See vehicle locations on one map, draw geographic boundaries, and review every
            boundary crossing, telemetry stream, and predictive diagnostic in one place.
          </p>
          <ul className="fg-chips">
            <li className="fg-chip">Live GPS &amp; Leaflet map</li>
            <li className="fg-chip">Dynamic geofence alerts</li>
            <li className="fg-chip">Predictive AI insights</li>
          </ul>
          <p className="fg-scrollhint">
            Move your cursor over the map. Scroll to follow the workflow, or sign in to open the command cockpit.
          </p>
        </section>

        <aside className="fg-card-wrap" aria-label="Account access">
          <div className="fg-card" ref={cardRef}>
            {!doneState && (
              <div
                className="fg-seg"
                data-on={tab}
                role="tablist"
                aria-label="Account access"
              >
                <i className="fg-seg-ind" />
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'login'}
                  tabIndex={tab === 'login' ? 0 : -1}
                  onClick={() => switchTab('login')}
                >
                  Log in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'signup'}
                  tabIndex={tab === 'signup' ? 0 : -1}
                  onClick={() => switchTab('signup')}
                >
                  Sign up
                </button>
              </div>
            )}

            {!doneState && tab === 'login' && (
              <form className="fg-form" onSubmit={handleLoginSubmit} noValidate>
                <div>
                  <h2 className="fg-card-title">Welcome back</h2>
                  <p className="fg-card-sub">
                    Sign in to open your FleetGuard AI operations cockpit.
                  </p>
                </div>

                <div className="fg-field">
                  <label htmlFor="li-email">Work email</label>
                  <input
                    id="li-email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    placeholder="you@company.com"
                    value={liEmail}
                    onChange={(e) => setLiEmail(e.target.value)}
                    aria-invalid={liEmailErr ? 'true' : undefined}
                  />
                  {liEmailErr && <p className="fg-err">{liEmailErr}</p>}
                </div>

                <div className="fg-field">
                  <label htmlFor="li-pass">Password</label>
                  <div className="fg-pw">
                    <input
                      id="li-pass"
                      type={showLiPass ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Your password"
                      value={liPass}
                      onChange={(e) => setLiPass(e.target.value)}
                      aria-invalid={liPassErr ? 'true' : undefined}
                    />
                    <button
                      type="button"
                      className="fg-pw-toggle"
                      onClick={() => setShowLiPass((s) => !s)}
                      aria-label={showLiPass ? 'Hide password' : 'Show password'}
                    >
                      {showLiPass ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  {liPassErr && <p className="fg-err">{liPassErr}</p>}
                </div>

                <div className="fg-row">
                  <label className="fg-check">
                    <input
                      type="checkbox"
                      checked={liKeep}
                      onChange={(e) => setLiKeep(e.target.checked)}
                    />
                    <span>Keep me signed in</span>
                  </label>
                  <button
                    type="button"
                    className="fg-link"
                    onClick={() =>
                      setLoginNote(
                        'Enter any valid email and password, or open the live demo workspace directly.'
                      )
                    }
                  >
                    Forgot password?
                  </button>
                </div>

                {loginNote && (
                  <p className="fg-note" role="status">
                    {loginNote}
                  </p>
                )}

                <button className="fg-btn" type="submit" disabled={submitting}>
                  <span className="btn-t">
                    {submitting ? 'One moment…' : 'Sign in'}
                  </span>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    aria-hidden="true"
                  >
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </button>

                <div className="fg-or">
                  <span>or</span>
                </div>

                <button
                  className="fg-btn ghost"
                  type="button"
                  onClick={handleOpenDemo}
                >
                  Launch Live Fleet Demo (No Login)
                </button>

                <p className="fg-swap">
                  New to FleetGuard AI?{' '}
                  <button
                    type="button"
                    className="fg-link"
                    onClick={() => switchTab('signup')}
                  >
                    Create an account
                  </button>
                </p>
              </form>
            )}

            {!doneState && tab === 'signup' && (
              <form className="fg-form" onSubmit={handleSignupSubmit} noValidate>
                <div>
                  <h2 className="fg-card-title">Create your workspace</h2>
                  <p className="fg-card-sub">
                    Set up a fleet and start drawing boundaries.
                  </p>
                </div>

                <div className="fg-field">
                  <label htmlFor="su-name">Full name</label>
                  <input
                    id="su-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Maya Rao"
                    value={suName}
                    onChange={(e) => setSuName(e.target.value)}
                    aria-invalid={suNameErr ? 'true' : undefined}
                  />
                  {suNameErr && <p className="fg-err">{suNameErr}</p>}
                </div>

                <div className="fg-field">
                  <label htmlFor="su-fleet">Fleet or company</label>
                  <input
                    id="su-fleet"
                    type="text"
                    autoComplete="organization"
                    placeholder="Northline Logistics"
                    value={suFleet}
                    onChange={(e) => setSuFleet(e.target.value)}
                    aria-invalid={suFleetErr ? 'true' : undefined}
                  />
                  {suFleetErr && <p className="fg-err">{suFleetErr}</p>}
                </div>

                <div className="fg-field">
                  <label htmlFor="su-email">Work email</label>
                  <input
                    id="su-email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    placeholder="you@company.com"
                    value={suEmail}
                    onChange={(e) => setSuEmail(e.target.value)}
                    aria-invalid={suEmailErr ? 'true' : undefined}
                  />
                  {suEmailErr && <p className="fg-err">{suEmailErr}</p>}
                </div>

                <div className="fg-field">
                  <label htmlFor="su-pass">Password</label>
                  <div className="fg-pw">
                    <input
                      id="su-pass"
                      type={showSuPass ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="At least 8 characters"
                      value={suPass}
                      onChange={(e) => setSuPass(e.target.value)}
                      aria-invalid={suPassErr ? 'true' : undefined}
                    />
                    <button
                      type="button"
                      className="fg-pw-toggle"
                      onClick={() => setShowSuPass((s) => !s)}
                      aria-label={showSuPass ? 'Hide password' : 'Show password'}
                    >
                      {showSuPass ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  <div className="fg-meter" data-s={suScore} aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                  </div>
                  <p className="fg-hint">{PASSWORD_LABELS[suScore]}</p>
                  {suPassErr && <p className="fg-err">{suPassErr}</p>}
                </div>

                <div className="fg-field">
                  <label className="fg-check">
                    <input
                      type="checkbox"
                      checked={suTerms}
                      onChange={(e) => setSuTerms(e.target.checked)}
                    />
                    <span>I agree to the terms and privacy policy</span>
                  </label>
                  {suTermsErr && <p className="fg-err">{suTermsErr}</p>}
                </div>

                <button className="fg-btn" type="submit" disabled={submitting}>
                  <span className="btn-t">
                    {submitting ? 'One moment…' : 'Create account'}
                  </span>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    aria-hidden="true"
                  >
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </button>

                <div className="fg-or">
                  <span>or</span>
                </div>

                <button
                  className="fg-btn ghost"
                  type="button"
                  onClick={handleOpenDemo}
                >
                  Launch Live Fleet Demo (No Login)
                </button>

                <p className="fg-swap">
                  Already have an account?{' '}
                  <button
                    type="button"
                    className="fg-link"
                    onClick={() => switchTab('login')}
                  >
                    Log in
                  </button>
                </p>
              </form>
            )}

            {doneState && (
              <div className="fg-done" tabIndex={-1}>
                <div className="fg-done-mark">
                  <svg
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.6"
                    aria-hidden="true"
                  >
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                </div>
                <h2 className="fg-card-title">{doneState.title}</h2>
                <p className="fg-card-sub">{doneState.sub}</p>
                <div className="fg-done-bar">
                  <i />
                </div>
                <button
                  className="fg-btn"
                  type="button"
                  onClick={() => void doneState.action()}
                >
                  Enter Fleet Workspace
                </button>
              </div>
            )}

            <p className="fg-proto">
              Sign in or open the 5-vehicle demo to launch live fleet tracking, geofences, alerts, and AI insights.
            </p>
          </div>
        </aside>

        <section
          className={`fg-story${activePhase === 1 ? ' is-active' : ''}`}
          id="sec-view"
          data-phase="1"
        >
          <p className="fg-eyebrow">View</p>
          <h2>Every vehicle on one map</h2>
          <p className="fg-lead">
            Simulated vehicles report position, speed and heading in real time. Hover a
            vehicle on the map, or a row below, to inspect it before launching the full
            operations map.
          </p>
          <ul className="fg-roster fg-panel">
            {INITIAL_VEHICLES.map((v, i) => {
              const snap = rosterSnap[i] || { kmh: 40, inside: false };
              return (
                <li
                  key={v.id}
                  tabIndex={0}
                  onPointerEnter={() => {
                    focusRowRef.current = i;
                  }}
                  onPointerLeave={() => {
                    focusRowRef.current = -1;
                  }}
                  onFocus={() => {
                    focusRowRef.current = i;
                  }}
                  onBlur={() => {
                    focusRowRef.current = -1;
                  }}
                >
                  <i
                    className="fg-sw"
                    style={{ background: `var(--fg-v${i + 1})` }}
                  />
                  <span className="fg-rid">
                    {v.id}
                    <small>{v.kind}</small>
                  </span>
                  <span className="fg-spd">{snap.kmh} km/h</span>
                  <span className={`fg-pill ${snap.inside ? 'in' : 'out'}`}>
                    {snap.inside ? 'Inside' : 'Outside'}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section
          className={`fg-story${activePhase === 2 ? ' is-active' : ''}`}
          id="sec-define"
          data-phase="2"
        >
          <p className="fg-eyebrow">Define</p>
          <h2>Draw the boundary</h2>
          <p className="fg-lead">
            Mark a depot, a district or a no-go area as a zone. FleetGuard keeps every
            corridor perimeter active and tests every vehicle against it on each position
            update.
          </p>
          <dl className="fg-facts">
            <div>
              <dt>Zone</dt>
              <dd>Depot Zone</dd>
            </div>
            <div>
              <dt>Vertices</dt>
              <dd>6</dd>
            </div>
            <div>
              <dt>Checked</dt>
              <dd>Every update</dd>
            </div>
          </dl>
        </section>

        <section
          className={`fg-story${activePhase === 3 ? ' is-active' : ''}`}
          id="sec-detect"
          data-phase="3"
        >
          <p className="fg-eyebrow">Detect</p>
          <h2>Catch the crossing as it happens</h2>
          <p className="fg-lead">
            When a vehicle enters or leaves a zone, FleetGuard marks the exact point on
            the map and raises an alert.
          </p>
          <div className="fg-big">
            <span key={bumpKey} className={bumpKey > 0 ? 'fg-bump' : undefined}>
              {totalCrossings}
            </span>
            <span className="fg-big-l">crossings logged today</span>
          </div>
          <p className="fg-last">{lastEventText}</p>
        </section>

        <section
          className={`fg-story${activePhase === 4 ? ' is-active' : ''}`}
          id="sec-review"
          data-phase="4"
        >
          <p className="fg-eyebrow">Review</p>
          <h2>Review every alert in one place</h2>
          <p className="fg-lead">
            Each alert keeps the vehicle, the zone, the direction and the time, so a
            manager can scan what happened and jump straight into live dispatch.
          </p>
          <div className="fg-filters" role="group" aria-label="Filter alerts">
            {(['all', 'entered', 'left'] as const).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
              >
                {f === 'all' ? 'All' : f === 'entered' ? 'Entered' : 'Left'}
              </button>
            ))}
          </div>
          <ol className="fg-feed fg-panel">
            {filteredAlerts.length === 0 ? (
              <li className="fg-empty">No alerts match this filter yet.</li>
            ) : (
              filteredAlerts.map((a, idx) => {
                const v = INITIAL_VEHICLES[a.veh];
                const en = a.type === 'entered';
                return (
                  <li
                    key={`${a.t}-${a.veh}-${idx}`}
                    className={a.fresh && idx === 0 ? 'fresh' : undefined}
                  >
                    <i
                      className="fg-sw"
                      style={{ background: `var(--fg-v${a.veh + 1})` }}
                    />
                    <div className="fe-t">
                      <strong>{v.id}</strong> {en ? 'entered' : 'left'} {ZONE}
                      <span>{v.kind}</span>
                    </div>
                    <span className={`fg-tag ${a.type}`}>
                      {en ? 'Entered' : 'Left'}
                    </span>
                    <time>{fmtTime(a.t)}</time>
                  </li>
                );
              })
            )}
          </ol>
          <p className="fg-fine">
            Sign in above or launch the 5-vehicle demo to access the full interactive
            Leaflet map, Bengaluru corridors, geofence manager, incident queue, and AI
            predictive diagnostics.
          </p>
        </section>
      </main>

      <div className="fg-hud" aria-hidden="true">
        <i />
        <span>5 vehicles live · {totalCrossings} crossings</span>
      </div>
    </div>
  );
};

