import { useCallback, useEffect, useState } from 'react';
import { Building2, Edit3, Loader2, MapPin, Plus, Search, X } from 'lucide-react';
import { EmptyState } from '../../components/ui/EmptyState';
import { useToast } from '../../hooks/useToast';
import {
  createBuildingRequest,
  listBuildingsRequest,
  updateBuildingRequest,
} from '../../services/buildingService';
import { BUILDING_TYPES } from '../../utils/constants';

const EMPTY_FORM = {
  name: '',
  code: '',
  type: 'hostel',
  floors: 1,
  locationDescription: '',
  isActive: true,
};

export function BuildingsPage() {
  const { addToast } = useToast();

  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadBuildings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listBuildingsRequest({ includeInactive: 'true' });
      setBuildings(data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load buildings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBuildings();
  }, [loadBuildings]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (building) => {
    setEditingId(building.id);
    setForm({
      name: building.name || '',
      code: building.code || '',
      type: building.type || 'hostel',
      floors: building.floors ?? 1,
      locationDescription: building.locationDescription || '',
      isActive: Boolean(building.isActive),
    });
    setModalOpen(true);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        type: form.type,
        floors: Number(form.floors) || 1,
        locationDescription: form.locationDescription.trim() || null,
        ...(editingId ? { isActive: form.isActive } : {}),
      };

      if (editingId) {
        await updateBuildingRequest(editingId, payload);
        addToast({ type: 'success', title: 'Building updated', message: `${payload.name} saved.` });
      } else {
        await createBuildingRequest(payload);
        addToast({
          type: 'success',
          title: 'Building created',
          message: `${payload.name} (${payload.code}) added to directory.`,
        });
      }
      setModalOpen(false);
      await loadBuildings();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Save failed',
        message:
          err.response?.data?.message ||
          err.response?.data?.details?.[0]?.message ||
          'Unable to save building',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (building) => {
    try {
      await updateBuildingRequest(building.id, { isActive: !building.isActive });
      addToast({
        type: 'success',
        title: building.isActive ? 'Building deactivated' : 'Building activated',
        message: `${building.name} status updated.`,
      });
      await loadBuildings();
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Update failed',
        message: err.response?.data?.message || 'Unable to toggle status',
      });
    }
  };

  const filteredBuildings = buildings.filter((b) => {
    const matchesType = !typeFilter || b.type === typeFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      b.name?.toLowerCase().includes(q) ||
      b.code?.toLowerCase().includes(q) ||
      b.locationDescription?.toLowerCase().includes(q);
    return matchesType && matchesQuery;
  });

  return (
    <div className="cf-page-enter space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-cf-text">Campus Buildings</h1>
          <p className="mt-1 text-sm text-cf-muted">
            Manage hostels, academic blocks, labs, and campus facilities available for reporting.
          </p>
        </div>

        <button type="button" onClick={openCreateModal} className="cf-btn-primary shrink-0">
          <Plus className="h-4 w-4" />
          <span>Add Building</span>
        </button>
      </div>

      {/* Filters */}
      <div className="cf-card p-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cf-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by building name, code, or area..."
            className="cf-input pl-9"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="cf-select w-full sm:w-48 capitalize"
          aria-label="Filter by building type"
        >
          <option value="">All facility types</option>
          {BUILDING_TYPES.map((t) => (
            <option key={t} value={t} className="capitalize">
              {t}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="cf-card h-40 p-5 animate-pulse" />
          ))}
        </div>
      ) : filteredBuildings.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No buildings found"
          description="Try adjusting your search or add a new campus facility."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBuildings.map((building) => (
            <div key={building.id} className="cf-card-interactive flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold text-cf-text">
                        {building.name}
                      </h3>
                      <p className="text-xs text-cf-muted">
                        <span className="font-mono font-semibold text-cf-text">
                          {building.code}
                        </span>{' '}
                        · <span className="capitalize">{building.type}</span> · {building.floors}{' '}
                        floor{building.floors === 1 ? '' : 's'}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      building.isActive
                        ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    {building.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>

                {building.locationDescription && (
                  <p className="mt-3 flex items-start gap-1.5 text-xs text-cf-muted">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span className="line-clamp-2">{building.locationDescription}</span>
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-cf-border pt-3">
                <button
                  type="button"
                  onClick={() => openEditModal(building)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-cf-text hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit details</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleActive(building)}
                  className="text-xs font-medium text-cf-muted hover:text-cf-text transition-colors"
                >
                  {building.isActive ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
            onClick={() => setModalOpen(false)}
            aria-hidden="true"
          />
          <div className="cf-card cf-modal-enter relative z-10 w-full max-w-lg max-h-[90dvh] overflow-y-auto p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-cf-border pb-4">
              <h2 className="text-lg font-semibold text-cf-text">
                {editingId ? 'Edit Building' : 'Add Campus Building'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-cf-muted hover:bg-cf-elevated hover:text-cf-text"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-cf-text">
                    Building name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g., Ramanujan Academic Block"
                    className="cf-input mt-1.5"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-cf-text">
                    Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={20}
                    value={form.code}
                    onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                    placeholder="RAB"
                    className="cf-input mt-1.5 uppercase font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-cf-text">Facility type</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
                    className="cf-select mt-1.5 w-full capitalize"
                  >
                    {BUILDING_TYPES.map((t) => (
                      <option key={t} value={t} className="capitalize">
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-cf-text">Floors</label>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    required
                    value={form.floors}
                    onChange={(e) => setForm((p) => ({ ...p, floors: e.target.value }))}
                    className="cf-input mt-1.5"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-cf-text">
                  Location notes (optional)
                </label>
                <textarea
                  rows={2}
                  value={form.locationDescription}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, locationDescription: e.target.value }))
                  }
                  placeholder="North campus quad, near central library..."
                  className="cf-input mt-1.5"
                />
              </div>

              {editingId && (
                <label className="flex items-center gap-2 text-sm text-cf-text cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                    className="h-4 w-4 rounded border-cf-border-strong text-orange-600 focus:ring-orange-500"
                  />
                  <span>Active and selectable by students</span>
                </label>
              )}

              <div className="flex justify-end gap-2 border-t border-cf-border pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="cf-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="cf-btn-primary">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{editingId ? 'Save Changes' : 'Create Building'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
