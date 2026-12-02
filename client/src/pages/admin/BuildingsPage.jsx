import { useCallback, useEffect, useState } from 'react';
import { Building2, Loader2, Plus, Pencil, X } from 'lucide-react';
import {
  createBuildingRequest,
  listBuildingsRequest,
  updateBuildingRequest,
} from '../../services/buildingService';
import { useToast } from '../../hooks/useToast';
import { BUILDING_TYPES } from '../../utils/constants';
import { EmptyState } from '../../components/ui/EmptyState';

export function BuildingsPage() {
  const toast = useToast();
  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    code: '',
    type: 'academic',
    floors: 1,
    locationDescription: '',
    isActive: true,
  });

  const loadBuildings = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listBuildingsRequest({ includeInactive: 'true' });
      setBuildings(list);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load buildings.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadBuildings();
  }, [loadBuildings]);

  function openCreateModal() {
    setEditing(null);
    setFormData({
      name: '',
      code: '',
      type: 'academic',
      floors: 1,
      locationDescription: '',
      isActive: true,
    });
    setShowModal(true);
  }

  function openEditModal(building) {
    setEditing(building);
    setFormData({
      name: building.name,
      code: building.code,
      type: building.type,
      floors: building.floors,
      locationDescription: building.locationDescription || '',
      isActive: building.isActive,
    });
    setShowModal(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        code: formData.code.trim().toUpperCase(),
        type: formData.type,
        floors: Number(formData.floors),
        locationDescription: formData.locationDescription.trim() || null,
        ...(editing ? { isActive: formData.isActive } : {}),
      };

      if (editing) {
        await updateBuildingRequest(editing.id, payload);
        toast.success('Building updated.');
      } else {
        await createBuildingRequest(payload);
        toast.success('Building added to campus directory.');
      }

      setShowModal(false);
      await loadBuildings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save building.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Buildings &amp; Locations
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage hostels, academic blocks, laboratories, and administrative buildings.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          <span>Add Building</span>
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 rounded bg-slate-100" />
          ))}
        </div>
      ) : buildings.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No campus buildings configured"
          description="Add buildings so students can link maintenance complaints to exact locations."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Add First Building
            </button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3">Code</th>
                  <th className="px-6 py-3">Building Name</th>
                  <th className="px-6 py-3">Type</th>
                  <th className="px-6 py-3">Floors</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {buildings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-6 py-3.5 font-mono text-xs font-semibold text-slate-700">
                      {b.code}
                    </td>
                    <td className="px-6 py-3.5">
                      <p className="font-medium text-slate-900">{b.name}</p>
                      {b.locationDescription && (
                        <p className="text-xs text-slate-500">{b.locationDescription}</p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5 capitalize text-slate-600">
                      {b.type}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5 text-slate-600">{b.floors}</td>
                    <td className="whitespace-nowrap px-6 py-3.5">
                      <span
                        className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${
                          b.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {b.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(b)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                {editing ? 'Edit Building' : 'Add Campus Building'}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Building Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Academic Block D"
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Code</label>
                  <input
                    type="text"
                    required
                    value={formData.code}
                    onChange={(e) => setFormData((p) => ({ ...p, code: e.target.value }))}
                    placeholder="ACAD-D"
                    className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Floors</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    required
                    value={formData.floors}
                    onChange={(e) => setFormData((p) => ({ ...p, floors: e.target.value }))}
                    className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">Building Type</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData((p) => ({ ...p, type: e.target.value }))}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm capitalize focus:border-indigo-600 focus:outline-none"
                >
                  {BUILDING_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Location Notes
                </label>
                <textarea
                  rows={2}
                  value={formData.locationDescription}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, locationDescription: e.target.value }))
                  }
                  placeholder="Optional campus wing or landmark description..."
                  className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>

              {editing && (
                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData((p) => ({ ...p, isActive: e.target.checked }))}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  <span>Building is active for new complaints</span>
                </label>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{editing ? 'Save Changes' : 'Create Building'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
