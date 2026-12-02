import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ImagePlus, Loader2, Send, X } from 'lucide-react';
import { listBuildingsRequest } from '../../services/buildingService';
import {
  createComplaintRequest,
  uploadAttachmentsRequest,
} from '../../services/complaintService';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { COMPLAINT_CATEGORIES, COMPLAINT_PRIORITIES } from '../../utils/constants';

export function CreateComplaintPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [buildings, setBuildings] = useState([]);
  const [loadingBuildings, setLoadingBuildings] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [selectedFiles, setSelectedFiles] = useState([]);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Electrical',
    buildingId: '',
    hostelOrDepartment: user?.hostel || user?.department || '',
    floor: '',
    roomNumber: '',
    priority: 'Medium',
  });

  useEffect(() => {
    let active = true;
    async function loadBuildings() {
      try {
        const list = await listBuildingsRequest();
        if (!active) return;
        setBuildings(list);
        if (list.length > 0) {
          setFormData((prev) => ({
            ...prev,
            buildingId: prev.buildingId || list[0].id,
          }));
        }
      } catch {
        if (active) {
          setErrorMessage('Could not load campus buildings list.');
        }
      } finally {
        if (active) setLoadingBuildings(false);
      }
    }
    loadBuildings();
    return () => {
      active = false;
    };
  }, []);

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMessage('');

    if (formData.title.trim().length < 5) {
      setErrorMessage('Title must be at least 5 characters.');
      return;
    }
    if (formData.description.trim().length < 10) {
      setErrorMessage('Please provide at least 10 characters describing the issue.');
      return;
    }
    if (!formData.buildingId) {
      setErrorMessage('Please select a campus building.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createComplaintRequest({
        title: formData.title.trim(),
        description: formData.description.trim(),
        category: formData.category,
        buildingId: formData.buildingId,
        hostelOrDepartment: formData.hostelOrDepartment.trim() || null,
        floor: formData.floor.trim() || null,
        roomNumber: formData.roomNumber.trim() || null,
        priority: formData.priority,
      });

      if (selectedFiles.length > 0) {
        try {
          await uploadAttachmentsRequest(created.id, selectedFiles, 'issue');
        } catch {
          toast.error('Complaint created, but some images failed to upload.');
        }
      }

      toast.success(`Ticket ${created.ticketNumber} submitted.`);
      navigate(`/student/complaints/${created.id}`, { replace: true });
    } catch (err) {
      setErrorMessage(
        err.response?.data?.message || 'Unable to submit complaint. Please check your input.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to="/student/complaints"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back</span>
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Report Maintenance Issue
          </h1>
          <p className="text-sm text-slate-600">
            Submit a facility, hostel, classroom, or lab maintenance request.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {errorMessage}
            </div>
          )}

          <div>
            <label htmlFor="title" className="block text-sm font-medium text-slate-700">
              Issue Title <span className="text-red-500">*</span>
            </label>
            <input
              id="title"
              name="title"
              type="text"
              required
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g., Ceiling fan sparking in Room 204"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="category" className="block text-sm font-medium text-slate-700">
                Category <span className="text-red-500">*</span>
              </label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              >
                {COMPLAINT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="priority" className="block text-sm font-medium text-slate-700">
                Priority <span className="text-red-500">*</span>
              </label>
              <select
                id="priority"
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              >
                {COMPLAINT_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="buildingId" className="block text-sm font-medium text-slate-700">
                Building / Block <span className="text-red-500">*</span>
              </label>
              <select
                id="buildingId"
                name="buildingId"
                disabled={loadingBuildings}
                value={formData.buildingId}
                onChange={handleChange}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 disabled:bg-slate-100"
              >
                {buildings.length === 0 ? (
                  <option value="">No active buildings available</option>
                ) : (
                  buildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.code})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="hostelOrDepartment"
                className="block text-sm font-medium text-slate-700"
              >
                Hostel or Department
              </label>
              <input
                id="hostelOrDepartment"
                name="hostelOrDepartment"
                type="text"
                value={formData.hostelOrDepartment}
                onChange={handleChange}
                placeholder="e.g., Aryabhatta Hostel / CSE Dept"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="floor" className="block text-sm font-medium text-slate-700">
                Floor
              </label>
              <input
                id="floor"
                name="floor"
                type="text"
                value={formData.floor}
                onChange={handleChange}
                placeholder="e.g., 2nd Floor"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
            </div>

            <div>
              <label htmlFor="roomNumber" className="block text-sm font-medium text-slate-700">
                Room / Lab Number
              </label>
              <input
                id="roomNumber"
                name="roomNumber"
                type="text"
                value={formData.roomNumber}
                onChange={handleChange}
                placeholder="e.g., 204 / Lab-3"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-slate-700">
              Detailed Description <span className="text-red-500">*</span>
            </label>
            <textarea
              id="description"
              name="description"
              rows={5}
              required
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe the problem, safety concerns, and exact location details..."
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">
              Issue Photos (Optional, up to 5 JPEG/PNG/WebP images, max 5 MB each)
            </label>
            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                <ImagePlus className="h-4 w-4 text-slate-500" />
                <span>Select Images</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="sr-only"
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []).slice(0, 5);
                    setSelectedFiles(files);
                  }}
                />
              </label>
              {selectedFiles.length > 0 && (
                <span className="text-xs text-slate-600">
                  {selectedFiles.length} file(s) selected
                </span>
              )}
            </div>
            {selectedFiles.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-2">
                {selectedFiles.map((file, index) => (
                  <li
                    key={`${file.name}-${index}`}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                  >
                    <span className="max-w-[180px] truncate">{file.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedFiles((prev) => prev.filter((_, idx) => idx !== index))
                      }
                      aria-label={`Remove ${file.name}`}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <Link
              to="/student/complaints"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting || buildings.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>{isSubmitting ? 'Submitting...' : 'Submit Complaint'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
