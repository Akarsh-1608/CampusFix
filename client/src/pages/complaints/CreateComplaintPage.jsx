import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Check,
  ImagePlus,
  Loader2,
  MapPin,
  ShieldAlert,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { listBuildingsRequest } from '../../services/buildingService';
import {
  createComplaintRequest,
  uploadAttachmentsRequest,
} from '../../services/complaintService';
import {
  CATEGORY_META,
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  PRIORITY_META,
} from '../../utils/constants';

const ALLOWED_FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILES = 5;
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

export function CreateComplaintPage() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialCategoryParam = searchParams.get('category');
  const initialCategory = COMPLAINT_CATEGORIES.includes(initialCategoryParam)
    ? initialCategoryParam
    : '';

  const [buildings, setBuildings] = useState([]);
  const [buildingsLoading, setBuildingsLoading] = useState(true);
  const [buildingsError, setBuildingsError] = useState('');

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: initialCategory,
    buildingId: '',
    hostelOrDepartment: user?.hostel || user?.department || '',
    floor: '',
    roomNumber: '',
    priority: 'Medium',
  });
  const [attachments, setAttachments] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadBuildings() {
      setBuildingsLoading(true);
      setBuildingsError('');
      try {
        const list = await listBuildingsRequest();
        if (active) {
          setBuildings(list);
        }
      } catch (err) {
        if (active) {
          setBuildingsError(err.response?.data?.message || 'Unable to load campus buildings');
        }
      } finally {
        if (active) {
          setBuildingsLoading(false);
        }
      }
    }
    loadBuildings();
    return () => {
      active = false;
    };
  }, []);

  // Clean up any created object URLs on unmount
  useEffect(() => {
    return () => {
      attachments.forEach((item) => {
        if (item.previewUrl) {
          URL.revokeObjectURL(item.previewUrl);
        }
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFieldChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const handleCategorySelect = (category) => {
    setForm((prev) => ({ ...prev, category }));
    setErrors((prev) => ({ ...prev, category: '' }));
  };

  const handlePrioritySelect = (priority) => {
    setForm((prev) => ({ ...prev, priority }));
  };

  const handleFileChange = (event) => {
    const selected = Array.from(event.target.files || []);
    event.target.value = '';
    if (!selected.length) return;

    const valid = [];
    for (const file of selected) {
      if (!ALLOWED_FILE_TYPES.includes(file.type)) {
        addToast({
          type: 'error',
          title: 'Unsupported file format',
          message: `${file.name} is not a JPEG, PNG, or WEBP image.`,
        });
        continue;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        addToast({
          type: 'error',
          title: 'File too large',
          message: `${file.name} exceeds the 5 MB upload limit.`,
        });
        continue;
      }
      valid.push({
        file,
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        previewUrl: URL.createObjectURL(file),
      });
    }

    setAttachments((prev) => {
      const combined = [...prev, ...valid];
      if (combined.length > MAX_FILES) {
        addToast({
          type: 'error',
          title: 'Attachment limit reached',
          message: `Maximum ${MAX_FILES} images per complaint.`,
        });
        combined.slice(MAX_FILES).forEach((extra) => URL.revokeObjectURL(extra.previewUrl));
      }
      return combined.slice(0, MAX_FILES);
    });
  };

  const removeAttachment = (id) => {
    setAttachments((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const validate = () => {
    const next = {};
    if (form.title.trim().length < 5) {
      next.title = 'Please enter a descriptive title (at least 5 characters).';
    }
    if (!form.category) {
      next.category = 'Please choose an issue category.';
    }
    if (!form.buildingId) {
      next.buildingId = 'Please select the campus building or hostel.';
    }
    if (form.hostelOrDepartment.trim().length < 2) {
      next.hostelOrDepartment = 'Please enter your hostel wing, block, or department.';
    }
    if (form.description.trim().length < 10) {
      next.description = 'Please describe the issue in at least 10 characters.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) {
      addToast({
        type: 'error',
        title: 'Check highlighted fields',
        message: 'Please complete all required issue details before submitting.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        buildingId: form.buildingId,
        hostelOrDepartment: form.hostelOrDepartment.trim(),
        floor: form.floor.trim() || undefined,
        roomNumber: form.roomNumber.trim() || undefined,
        priority: form.priority,
      };

      const complaint = await createComplaintRequest(payload);

      if (attachments.length > 0) {
        try {
          await uploadAttachmentsRequest(
            complaint.id,
            attachments.map((item) => item.file),
            'issue'
          );
        } catch (uploadErr) {
          addToast({
            type: 'info',
            title: 'Issue submitted, image upload incomplete',
            message:
              uploadErr.response?.data?.message ||
              'Your complaint was saved. You can upload photos on the details page.',
          });
          navigate(`/student/complaints/${complaint.id}`);
          return;
        }
      }

      addToast({
        type: 'success',
        title: 'Complaint submitted',
        message: `Ticket ${complaint.ticketNumber || ''} has been logged with campus maintenance.`,
      });
      navigate(`/student/complaints/${complaint.id}`);
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Submission failed',
        message:
          err.response?.data?.message ||
          err.response?.data?.details?.[0]?.message ||
          'Failed to submit complaint',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const selectedBuilding = buildings.find((b) => String(b.id) === String(form.buildingId));
  const SelectedCategoryMeta = form.category ? CATEGORY_META[form.category] : null;
  const SelectedCategoryIcon = SelectedCategoryMeta?.icon || Sparkles;
  const selectedPriorityMeta = PRIORITY_META[form.priority] || PRIORITY_META.Medium;

  return (
    <div className="cf-page-enter mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/student/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-cf-muted hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to dashboard</span>
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-cf-text">
            Report a Campus Issue
          </h1>
          <p className="mt-1 text-sm text-cf-muted">
            Log a maintenance request so campus operations can dispatch the right team quickly.
          </p>
        </div>
      </div>

      {buildingsError && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Unable to load buildings</p>
            <p className="mt-0.5 text-xs opacity-90">{buildingsError}</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Step 1: Category cards */}
          <section className="cf-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="inline-flex items-center rounded-full bg-orange-500/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                  Step 1 of 4
                </span>
                <h2 className="mt-2 text-base font-semibold text-cf-text">
                  Select Issue Category <span className="text-red-500">*</span>
                </h2>
              </div>
              {form.category && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  <Check className="h-3.5 w-3.5" />
                  {form.category}
                </span>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
              {COMPLAINT_CATEGORIES.map((category) => {
                const meta = CATEGORY_META[category];
                const Icon = meta?.icon || Sparkles;
                const active = form.category === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => handleCategorySelect(category)}
                    className={`group flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all duration-150 ${
                      active
                        ? 'border-orange-500 bg-orange-500/10 ring-2 ring-orange-500/20'
                        : 'border-cf-border bg-cf-surface hover:border-cf-border-strong hover:bg-cf-elevated/60'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                        active
                          ? 'bg-orange-600 text-white'
                          : 'bg-cf-elevated text-cf-muted group-hover:text-orange-600 dark:group-hover:text-orange-400'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-cf-text truncate">{category}</p>
                      <p className="mt-0.5 text-xs text-cf-muted line-clamp-2">{meta?.hint}</p>
                    </div>
                  </button>
                );
              })}
            </div>
            {errors.category && (
              <p className="mt-2.5 text-xs font-medium text-red-600 dark:text-red-400">
                {errors.category}
              </p>
            )}
          </section>

          {/* Step 2: Issue Details & Priority */}
          <section className="cf-card p-5 sm:p-6 space-y-5">
            <div>
              <span className="inline-flex items-center rounded-full bg-orange-500/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                Step 2 of 4
              </span>
              <h2 className="mt-2 text-base font-semibold text-cf-text">Describe the Problem</h2>
            </div>

            <div>
              <label htmlFor="title" className="block text-sm font-medium text-cf-text">
                Issue title <span className="text-red-500">*</span>
              </label>
              <input
                id="title"
                type="text"
                maxLength={150}
                value={form.title}
                onChange={handleFieldChange('title')}
                placeholder="e.g., Overhead light flickering in Corridor B"
                className="cf-input mt-1.5"
              />
              {errors.title && (
                <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  {errors.title}
                </p>
              )}
            </div>

            <div>
              <span className="block text-sm font-medium text-cf-text">
                Urgency &amp; Priority
              </span>
              <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {COMPLAINT_PRIORITIES.map((priority) => {
                  const meta = PRIORITY_META[priority];
                  const active = form.priority === priority;
                  const urgentTone = priority === 'Urgent';
                  return (
                    <button
                      key={priority}
                      type="button"
                      onClick={() => handlePrioritySelect(priority)}
                      className={`rounded-xl border p-3 text-left transition-all ${
                        active
                          ? urgentTone
                            ? 'border-red-500 bg-red-500/10 ring-2 ring-red-500/20'
                            : 'border-orange-500 bg-orange-500/10 ring-2 ring-orange-500/20'
                          : 'border-cf-border bg-cf-surface hover:border-cf-border-strong'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-sm font-semibold text-cf-text">{priority}</span>
                        {urgentTone && (
                          <ShieldAlert className="h-3.5 w-3.5 text-red-500 shrink-0" />
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] font-medium text-orange-600 dark:text-orange-400">
                        {meta.sla}
                      </p>
                      <p className="mt-0.5 text-[11px] text-cf-muted line-clamp-1">{meta.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="description" className="block text-sm font-medium text-cf-text">
                  Detailed description <span className="text-red-500">*</span>
                </label>
                <span className="text-xs text-cf-muted">{form.description.length}/3000</span>
              </div>
              <textarea
                id="description"
                rows={4}
                maxLength={3000}
                value={form.description}
                onChange={handleFieldChange('description')}
                placeholder="Explain what happened, when it started, and any visible safety risks or access instructions..."
                className="cf-input mt-1.5"
              />
              {errors.description && (
                <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  {errors.description}
                </p>
              )}
            </div>
          </section>

          {/* Step 3: Campus Location */}
          <section className="cf-card p-5 sm:p-6 space-y-5">
            <div>
              <span className="inline-flex items-center rounded-full bg-orange-500/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                Step 3 of 4
              </span>
              <h2 className="mt-2 text-base font-semibold text-cf-text">Pinpoint the Location</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="buildingId" className="block text-sm font-medium text-cf-text">
                  Building / Facility <span className="text-red-500">*</span>
                </label>
                <div className="relative mt-1.5">
                  <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cf-muted" />
                  <select
                    id="buildingId"
                    value={form.buildingId}
                    onChange={handleFieldChange('buildingId')}
                    disabled={buildingsLoading}
                    className="cf-select w-full pl-9 pr-3 py-2.5"
                  >
                    <option value="">
                      {buildingsLoading ? 'Loading campus buildings...' : 'Select a building'}
                    </option>
                    {buildings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.code}) — {b.type}
                      </option>
                    ))}
                  </select>
                </div>
                {errors.buildingId && (
                  <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                    {errors.buildingId}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="hostelOrDepartment"
                  className="block text-sm font-medium text-cf-text"
                >
                  Hostel Wing / Department <span className="text-red-500">*</span>
                </label>
                <div className="relative mt-1.5">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cf-muted" />
                  <input
                    id="hostelOrDepartment"
                    type="text"
                    value={form.hostelOrDepartment}
                    onChange={handleFieldChange('hostelOrDepartment')}
                    placeholder="e.g., Block A, Computer Science Dept"
                    className="cf-input pl-9"
                  />
                </div>
                {errors.hostelOrDepartment && (
                  <p className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                    {errors.hostelOrDepartment}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="floor" className="block text-sm font-medium text-cf-text">
                  Floor <span className="text-xs font-normal text-cf-muted">(optional)</span>
                </label>
                <input
                  id="floor"
                  type="text"
                  value={form.floor}
                  onChange={handleFieldChange('floor')}
                  placeholder="e.g., Ground, 2nd Floor"
                  className="cf-input mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="roomNumber" className="block text-sm font-medium text-cf-text">
                  Room / Spot <span className="text-xs font-normal text-cf-muted">(optional)</span>
                </label>
                <input
                  id="roomNumber"
                  type="text"
                  value={form.roomNumber}
                  onChange={handleFieldChange('roomNumber')}
                  placeholder="e.g., Room 214, Washroom East"
                  className="cf-input mt-1.5"
                />
              </div>
            </div>
          </section>

          {/* Step 4: Photos */}
          <section className="cf-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="inline-flex items-center rounded-full bg-orange-500/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                  Step 4 of 4
                </span>
                <h2 className="mt-2 text-base font-semibold text-cf-text">
                  Photo Evidence <span className="text-xs font-normal text-cf-muted">(optional)</span>
                </h2>
                <p className="mt-0.5 text-xs text-cf-muted">
                  Attach up to {MAX_FILES} photos (JPEG, PNG, WEBP, max 5 MB each).
                </p>
              </div>
              <span className="rounded-full bg-cf-elevated px-2.5 py-1 text-xs font-medium text-cf-muted">
                {attachments.length}/{MAX_FILES}
              </span>
            </div>

            <label
              htmlFor="issue-photos"
              className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-cf-border-strong bg-cf-elevated/40 px-4 py-7 text-center transition-colors hover:border-orange-500/70 hover:bg-orange-500/5"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400">
                <ImagePlus className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-medium text-cf-text">
                Click to select issue images
              </p>
              <p className="mt-1 text-xs text-cf-muted">
                Clear photos help technicians bring the right tools on the first visit
              </p>
              <input
                id="issue-photos"
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            {attachments.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                {attachments.map((item) => (
                  <div
                    key={item.id}
                    className="group relative overflow-hidden rounded-xl border border-cf-border bg-cf-surface"
                  >
                    <img
                      src={item.previewUrl}
                      alt={item.file.name}
                      className="h-24 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeAttachment(item.id)}
                      aria-label={`Remove ${item.file.name}`}
                      className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white hover:bg-red-600 transition-colors"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                    <div className="px-2 py-1.5">
                      <p className="truncate text-[11px] font-medium text-cf-text">
                        {item.file.name}
                      </p>
                      <p className="text-[10px] text-cf-muted">
                        {(item.file.size / 1024).toFixed(0)} KB
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Sticky Summary Sidebar */}
        <aside className="lg:col-span-4">
          <div className="cf-card sticky top-24 p-5 sm:p-6 space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-cf-text">Ticket Summary</h3>
              <p className="mt-0.5 text-xs text-cf-muted">
                Review details before logging your maintenance request.
              </p>
            </div>

            <div className="space-y-3 rounded-xl border border-cf-border bg-cf-elevated/45 p-4 text-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400">
                  <SelectedCategoryIcon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-cf-muted">Category</p>
                  <p className="truncate font-semibold text-cf-text">
                    {form.category || 'Not selected'}
                  </p>
                </div>
              </div>

              <div className="border-t border-cf-border pt-3 flex items-center justify-between">
                <span className="text-xs text-cf-muted">Priority</span>
                <span className="text-xs font-semibold text-cf-text">
                  {form.priority} ({selectedPriorityMeta.sla})
                </span>
              </div>

              <div className="flex items-start justify-between gap-3">
                <span className="text-xs text-cf-muted shrink-0">Location</span>
                <span className="text-right text-xs font-medium text-cf-text">
                  {selectedBuilding ? `${selectedBuilding.name} (${selectedBuilding.code})` : '—'}
                  {form.hostelOrDepartment ? `, ${form.hostelOrDepartment}` : ''}
                  {form.roomNumber ? ` · Room ${form.roomNumber}` : ''}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-cf-muted">Photos attached</span>
                <span className="text-xs font-medium text-cf-text">
                  {attachments.length} / {MAX_FILES}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button type="submit" disabled={submitting} className="cf-btn-primary w-full py-3">
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Submitting ticket...</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    <span>Submit Complaint</span>
                  </>
                )}
              </button>
              <Link to="/student/dashboard" className="cf-btn-secondary w-full py-2.5 text-center">
                Cancel
              </Link>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}
