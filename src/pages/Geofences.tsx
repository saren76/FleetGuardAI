import React, { useState, useEffect } from 'react';
import { Geofence, GeofenceCategory } from '../types';
import { geofenceService } from '../services/geofenceService';
import { useRegion } from '../context/RegionContext';
import { useStream } from '../context/StreamContext';
import { Radio, Plus, ShieldCheck, MapPin, X } from 'lucide-react';

const CATEGORY_COLORS: Record<GeofenceCategory, string> = {
  depot: '#5EE0A0',
  waypoint: '#37D4C4',
  customer: '#FFB800',
  restricted: '#FF6A4D',
};

export const Geofences: React.FC = () => {
  const { region, regionVersion } = useRegion();
  const { geofenceCounts } = useStream();
  const [geofences, setGeofences] = useState<Geofence[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<GeofenceCategory>('depot');
  const [newRadiusKm, setNewRadiusKm] = useState('3.5');
  const [newDesc, setNewDesc] = useState('');

  useEffect(() => {
    geofenceService.getGeofences().then((res) => setGeofences(res));
  }, [regionVersion]);

  const filtered = geofences.filter(
    (g) => categoryFilter === 'all' || g.category === categoryFilter
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const radiusMeters = Math.max(500, Math.round((parseFloat(newRadiusKm) || 3) * 1000));
    const created = await geofenceService.createGeofence({
      name: trimmed,
      category: newCategory,
      shape: 'circle',
      center: { lat: region.lat, lng: region.lng },
      radiusMeters,
      triggers: ['entry', 'exit'],
      color: CATEGORY_COLORS[newCategory],
      description:
        newDesc.trim() || `Custom operational perimeter configured for ${region.name}.`,
    });
    const nextList = [created, ...geofences];
    setGeofences(nextList);
    const streamBase =
      (import.meta.env.VITE_STREAM_BRIDGE_URL as string | undefined) || 'http://127.0.0.1:8787';
    fetch(`${streamBase}/api/region`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ region, geofences: nextList }),
    }).catch(() => undefined);
    setNewName('');
    setNewDesc('');
    setShowCreateModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#F7FAF7] dark:bg-[#111D21] p-5 rounded-2xl border border-[#BFCDC6] dark:border-[#25393F] flex flex-wrap items-center justify-between gap-4 transition-colors">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[#37D4C4]/15 text-[#0A7F75] dark:text-[#37D4C4] border border-[#37D4C4]/30">
            <Radio className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-display text-2xl uppercase tracking-wide font-bold text-[#0D1B1E] dark:text-[#E8F0EC]">
              Geofence Boundaries &amp; Corridors
            </h2>
            <p className="text-xs text-[#4A5F5A] dark:text-[#97ACA6]">
              Active security perimeters, customer staging yards, and speed restriction zones
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-[#EDF2EE] dark:bg-[#0D181B] p-1 rounded-xl border border-[#BFCDC6] dark:border-[#25393F]">
            {['all', 'depot', 'customer', 'restricted', 'waypoint'].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1 rounded-lg text-xs font-mono font-semibold capitalize transition-colors cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-[#FFB800] text-[#1A1300]'
                    : 'text-[#4A5F5A] dark:text-[#97ACA6] hover:text-[#0D1B1E] dark:hover:text-[#E8F0EC]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 rounded-xl bg-[#FFB800] text-[#1A1300] font-display text-sm tracking-wider uppercase font-bold hover:brightness-105 transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Create Geofence</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((geo) => (
          <div
            key={geo.id}
            className="bg-[#F7FAF7] dark:bg-[#111D21] rounded-2xl p-5 border border-[#BFCDC6] dark:border-[#25393F] hover:border-[#37D4C4] transition-all flex flex-col justify-between shadow-sm group relative overflow-hidden"
          >
            <div
              className="absolute top-0 left-0 right-0 h-1"
              style={{ backgroundColor: geo.color }}
            />

            <div>
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: geo.color }}
                  />
                  <h3 className="text-base font-bold text-[#0D1B1E] dark:text-[#E8F0EC] group-hover:text-[#0A7F75] dark:group-hover:text-[#37D4C4] transition-colors">
                    {geo.name}
                  </h3>
                </div>

                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-[#E3EAE5] dark:bg-[#172A2F] text-[#4A5F5A] dark:text-[#97ACA6] border border-[#BFCDC6] dark:border-[#25393F]">
                  {geo.category}
                </span>
              </div>

              <p className="text-xs text-[#4A5F5A] dark:text-[#97ACA6] leading-relaxed mb-4">
                {geo.description}
              </p>

              <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-[#EDF2EE] dark:bg-[#0D181B] border border-[#BFCDC6] dark:border-[#1B2D32] text-center text-xs mb-4">
                <div>
                  <span className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] block">Radius</span>
                  <span className="font-mono font-bold text-[#0A7F75] dark:text-[#37D4C4]">
                    {(geo.radiusMeters / 1000).toFixed(1)} km
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] block">
                    Inside Perimeter
                  </span>
                  <span className="font-mono font-bold text-[#0E8F55] dark:text-[#5EE0A0]">
                    {geofenceCounts[geo.id] !== undefined
                      ? `${geofenceCounts[geo.id]} Live`
                      : `${geo.currentVehicleCount} Units`}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] block">Triggers</span>
                  <span className="font-mono font-bold text-[#0D1B1E] dark:text-[#E8F0EC]">
                    {geo.triggers.length} Active
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 mb-2">
                <span className="text-[11px] text-[#4A5F5A] dark:text-[#97ACA6] mr-1">
                  Alert triggers:
                </span>
                {geo.triggers.map((trig) => (
                  <span
                    key={trig}
                    className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#37D4C4]/10 text-[#0A7F75] dark:text-[#37D4C4] border border-[#37D4C4]/25 capitalize"
                  >
                    On {trig}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[#D3DED8] dark:border-[#1B2D32] flex items-center justify-between text-[11px] text-[#4A5F5A] dark:text-[#97ACA6]">
              <span className="flex items-center gap-1 font-mono">
                <MapPin className="h-3 w-3" />
                {geo.center.lat.toFixed(4)}, {geo.center.lng.toFixed(4)}
              </span>
              <span className="text-[#0E8F55] dark:text-[#5EE0A0] flex items-center gap-1 font-medium">
                <ShieldCheck className="h-3.5 w-3.5" /> Active Boundary
              </span>
            </div>
          </div>
        ))}
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <form
            onSubmit={handleCreate}
            className="bg-[#F7FAF7] dark:bg-[#111D21] border border-[#BFCDC6] dark:border-[#25393F] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#0A7F75] dark:text-[#37D4C4]">
                <Radio className="h-5 w-5" />
                <h3 className="font-display text-xl uppercase tracking-wide font-bold text-[#0D1B1E] dark:text-[#E8F0EC]">
                  Create Geofence Perimeter
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-lg text-[#4A5F5A] dark:text-[#97ACA6] hover:text-[#0D1B1E] dark:hover:text-[#E8F0EC] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-mono uppercase text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] mb-1">
                  Zone Name
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Depot Zone North"
                  className="w-full h-10 px-3 rounded-xl bg-[#EDF2EE] dark:bg-[#0D181B] border border-[#BFCDC6] dark:border-[#25393F] text-[#0D1B1E] dark:text-[#E8F0EC] focus:outline-none focus:border-[#FFB800]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono uppercase text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] mb-1">
                    Category
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as GeofenceCategory)}
                    className="w-full h-10 px-3 rounded-xl bg-[#EDF2EE] dark:bg-[#0D181B] border border-[#BFCDC6] dark:border-[#25393F] text-[#0D1B1E] dark:text-[#E8F0EC] focus:outline-none focus:border-[#FFB800]"
                  >
                    <option value="depot">Depot</option>
                    <option value="waypoint">Waypoint</option>
                    <option value="customer">Customer</option>
                    <option value="restricted">Restricted</option>
                  </select>
                </div>

                <div>
                  <label className="block font-mono uppercase text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] mb-1">
                    Radius (km)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="25"
                    value={newRadiusKm}
                    onChange={(e) => setNewRadiusKm(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#EDF2EE] dark:bg-[#0D181B] border border-[#BFCDC6] dark:border-[#25393F] text-[#0D1B1E] dark:text-[#E8F0EC] font-mono focus:outline-none focus:border-[#FFB800]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono uppercase text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Optional boundary notes"
                  className="w-full h-10 px-3 rounded-xl bg-[#EDF2EE] dark:bg-[#0D181B] border border-[#BFCDC6] dark:border-[#25393F] text-[#0D1B1E] dark:text-[#E8F0EC] focus:outline-none focus:border-[#FFB800]"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-xl border border-[#BFCDC6] dark:border-[#25393F] text-[#4A5F5A] dark:text-[#97ACA6] font-mono text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#FFB800] text-[#1A1300] font-display text-sm tracking-wider uppercase font-bold hover:brightness-105 transition-all cursor-pointer"
              >
                Add Boundary
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
