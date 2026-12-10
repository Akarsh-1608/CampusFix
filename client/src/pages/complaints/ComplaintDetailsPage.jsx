import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  FileCheck2,
  History,
  ImagePlus,
  Loader2,
  Lock,
  MessageSquare,
  Paperclip,
  RefreshCw,
  Send,
  ShieldCheck,
  UserCheck,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import { AuthenticatedImage } from '../../components/AuthenticatedImage';
import { EmptyState } from '../../components/ui/EmptyState';
import { PriorityBadge, StatusBadge } from '../../components/ui/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { useSocket } from '../../hooks/useSocket';
import { useToast } from '../../hooks/useToast';
import { listBuildingsRequest } from '../../services/buildingService';
import {
  addCommentRequest,
  assignComplaintRequest,
  getComplaintDetailsRequest,
  reopenComplaintRequest,
  respondAssignmentRequest,
  transitionStatusRequest,
  updateComplaintRequest,
  uploadAttachmentsRequest,
} from '../../services/complaintService';
import { getStaffWorkloadRequest } from '../../services/userService';
import {
  CATEGORY_META,
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  formatDateTime,
} from '../../utils/constants';

export function ComplaintDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { subscribe } = useSocket();
  const { addToast } = useToast();

  const [complaint, setComplaint] = useState(null);
  const [buildings, setBuildings] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Student edit mode
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    category: '',
    buildingId: '',
    hostelOrDepartment: '',
    floor: '',
    roomNumber: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  // Admin assignment & priority
  const [assignForm, setAssignForm] = useState({ staffId: '', dueAt: '', notes: '' });
  const [assigning, setAssigning] = useState(false);
  const [priorityDraft, setPriorityDraft] = useState('Medium');
  const [updatingPriority, setUpdatingPriority] = useState(false);

  // Staff assignment decision
  const [rejecting, setRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [respondingAssign, setRespondingAssign] = useState(false);

  // Status transition
  const [statusForm, setStatusForm] = useState({ status: '', note: '', resolutionNotes: '' });
  const [transitioning, setTransitioning] = useState(false);

  // Student reopen
  const [showReopen, setShowReopen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [reopening, setReopening] = useState(false);

  // Comments
  const [commentBody, setCommentBody] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [postingComment, setPostingComment] = useState(false);

  // Attachment upload
  const [uploadType, setUploadType] = useState('issue');
  const [uploadingFiles, setUploadingFiles] = useState(false);

  const listBackPath =
    user?.role === 'admin'
      ? '/admin/complaints'
      : user?.role === 'staff'
        ? '/staff/complaints'
        : '/student/complaints';

  const loadComplaint = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      setError('');
      try {
        const data = await getComplaintDetailsRequest(id);
        setComplaint(data);
        setPriorityDraft(data.priority || 'Medium');
        setAssignForm((prev) => ({
          ...prev,
          staffId: data.assignedTo || prev.staffId || '',
        }));
        setStatusForm((prev) => ({
          status: data.allowedNextStatuses?.[0] || '',
          note: '',
          resolutionNotes: prev.resolutionNotes || data.resolutionNotes || '',
        }));
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load complaint details');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [id]
  );

  useEffect(() => {
    loadComplaint();
  }, [loadComplaint]);

  useEffect(() => {
    let active = true;
    async function loadRoleDependencies() {
      try {
        if (user?.role === 'student' || user?.role === 'admin') {
          const buildingList = await listBuildingsRequest();
          if (active) setBuildings(buildingList || []);
        }
        if (user?.role === 'admin') {
          const staff = await getStaffWorkloadRequest();
          if (active) setStaffList(staff || []);
        }
      } catch {
        // Non-blocking lookups
      }
    }
    loadRoleDependencies();
    return () => {
      active = false;
    };
  }, [user?.role]);

  useEffect(() => {
    const unsubscribe = subscribe('complaint:updated', (payload) => {
      if (!payload || String(payload.complaintId) === String(id)) {
        loadComplaint({ silent: true });
      }
    });
    return unsubscribe;
  }, [subscribe, id, loadComplaint]);

  const openEditBox = () => {
    if (!complaint) return;
    setEditForm({
      title: complaint.title || '',
      description: complaint.description || '',
      category: complaint.category || '',
      buildingId: complaint.buildingId || '',
      hostelOrDepartment: complaint.hostelOrDepartment || '',
      floor: complaint.floor || '',
      roomNumber: complaint.roomNumber || '',
    });
    setEditing(true);
  };

  const handleSaveEdit = async (event) => {
    event.preventDefault();
    setSavingEdit(true);
    try {
      await updateComplaintRequest(id, {
        title: editForm.title.trim(),
        description: editForm.description.trim(),
        category: editForm.category,
        buildingId: editForm.buildingId,
        hostelOrDepartment: editForm.hostelOrDepartment.trim() || null,
        floor: editForm.floor.trim() || null,
        roomNumber: editForm.roomNumber.trim() || null,
      });
      setEditing(false);
      addToast({ type: 'success', title: 'Issue updated', message: 'Your changes have been saved.' });
      await loadComplaint({ silent: true });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Update failed',
        message: err.response?.data?.message || 'Unable to update complaint',
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const handlePriorityUpdate = async () => {
    setUpdatingPriority(true);
    try {
      await updateComplaintRequest(id, { priority: priorityDraft });
      addToast({
        type: 'success',
        title: 'Priority updated',
        message: `Ticket priority set to ${priorityDraft}.`,
      });
      await loadComplaint({ silent: true });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Priority update failed',
        message: err.response?.data?.message || 'Could not update priority',
      });
    } finally {
      setUpdatingPriority(false);
    }
  };

  const handleAssign = async (event) => {
    event.preventDefault();
    if (!assignForm.staffId) {
      addToast({ type: 'error', title: 'Select staff', message: 'Please choose a technician.' });
      return;
    }
    setAssigning(true);
    try {
      await assignComplaintRequest(id, {
        staffId: assignForm.staffId,
        dueAt: assignForm.dueAt ? new Date(assignForm.dueAt).toISOString() : undefined,
        notes: assignForm.notes.trim() || undefined,
      });
      setAssignForm((prev) => ({ ...prev, notes: '' }));
      addToast({
        type: 'success',
        title: 'Technician assigned',
        message: 'Staff member has been notified of the assignment.',
      });
      await loadComplaint({ silent: true });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Assignment failed',
        message: err.response?.data?.message || 'Could not assign technician',
      });
    } finally {
      setAssigning(false);
    }
  };

  const handleAssignmentDecision = async (decision) => {
    if (decision === 'rejected' && rejectReason.trim().length < 5) {
      addToast({
        type: 'error',
        title: 'Rejection reason required',
        message: 'Please provide at least 5 characters explaining why you are returning this task.',
      });
      return;
    }
    setRespondingAssign(true);
    try {
      await respondAssignmentRequest(id, {
        decision,
        reason: decision === 'rejected' ? rejectReason.trim() : undefined,
      });
      setRejecting(false);
      setRejectReason('');
      addToast({
        type: 'success',
        title: decision === 'accepted' ? 'Assignment accepted' : 'Assignment returned',
        message:
          decision === 'accepted'
            ? 'Ticket moved to In Progress.'
            : 'Ticket returned for admin reassignment.',
      });
      await loadComplaint({ silent: true });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Response failed',
        message: err.response?.data?.message || 'Unable to respond to assignment',
      });
    } finally {
      setRespondingAssign(false);
    }
  };

  const handleStatusTransition = async (event) => {
    event.preventDefault();
    if (!statusForm.status) return;
    setTransitioning(true);
    try {
      await transitionStatusRequest(id, {
        status: statusForm.status,
        note: statusForm.note.trim() || undefined,
        resolutionNotes: statusForm.resolutionNotes.trim() || undefined,
      });
      setStatusForm((prev) => ({ ...prev, note: '' }));
      addToast({
        type: 'success',
        title: 'Status updated',
        message: `Ticket moved to ${statusForm.status}.`,
      });
      await loadComplaint({ silent: true });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Status update failed',
        message: err.response?.data?.message || 'Invalid status transition',
      });
    } finally {
      setTransitioning(false);
    }
  };

  const handleReopen = async (event) => {
    event.preventDefault();
    if (reopenReason.trim().length < 5) {
      addToast({
        type: 'error',
        title: 'Reason too short',
        message: 'Please explain why the issue needs to be reopened (at least 5 characters).',
      });
      return;
    }
    setReopening(true);
    try {
      await reopenComplaintRequest(id, { reason: reopenReason.trim() });
      setShowReopen(false);
      setReopenReason('');
      addToast({
        type: 'success',
        title: 'Complaint reopened',
        message: 'Maintenance staff and administrators have been notified.',
      });
      await loadComplaint({ silent: true });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Reopen failed',
        message: err.response?.data?.message || 'Unable to reopen complaint',
      });
    } finally {
      setReopening(false);
    }
  };

  const handleAddComment = async (event) => {
    event.preventDefault();
    if (!commentBody.trim()) return;
    setPostingComment(true);
    try {
      await addCommentRequest(id, {
        body: commentBody.trim(),
        isInternal: user?.role !== 'student' ? isInternalNote : false,
      });
      setCommentBody('');
      setIsInternalNote(false);
      addToast({ type: 'success', title: 'Update posted', message: 'Your message was added.' });
      await loadComplaint({ silent: true });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Failed to post update',
        message: err.response?.data?.message || 'Could not post comment',
      });
    } finally {
      setPostingComment(false);
    }
  };

  const handleUploadAttachments = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length) return;
    if (files.length > 5) {
      addToast({
        type: 'error',
        title: 'Too many files',
        message: 'Upload at most 5 images at a time.',
      });
      return;
    }
    setUploadingFiles(true);
    try {
      await uploadAttachmentsRequest(
        id,
        files,
        user?.role === 'student' ? 'issue' : uploadType
      );
      addToast({
        type: 'success',
        title: 'Photos uploaded',
        message: `${files.length} image(s) attached to this ticket.`,
      });
      await loadComplaint({ silent: true });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Upload failed',
        message: err.response?.data?.message || 'Unable to upload photos',
      });
    } finally {
      setUploadingFiles(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-6 w-36 rounded bg-cf-elevated" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <div className="cf-card h-56 p-6" />
            <div className="cf-card h-48 p-6" />
          </div>
          <div className="space-y-4 lg:col-span-4">
            <div className="cf-card h-64 p-6" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !complaint) {
    return (
      <div className="space-y-4">
        <Link
          to={listBackPath}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-cf-muted hover:text-orange-600 dark:hover:text-orange-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to complaints</span>
        </Link>
        <EmptyState
          icon={AlertTriangle}
          title="Complaint unavailable"
          description={error || 'This ticket could not be found or you do not have access.'}
          action={
            <button type="button" onClick={() => loadComplaint()} className="cf-btn-secondary">
              Retry
            </button>
          }
        />
      </div>
    );
  }

  const canStudentEdit =
    user?.role === 'student' &&
    String(complaint.createdBy) === String(user.id) &&
    complaint.status === 'Submitted';

  const canReopen =
    user?.role === 'student' &&
    String(complaint.createdBy) === String(user.id) &&
    ['Resolved', 'Closed'].includes(complaint.status);

  const isPendingStaffAcceptance =
    user?.role === 'staff' &&
    String(complaint.assignedTo) === String(user.id) &&
    complaint.activeAssignmentStatus === 'pending';

  const CategoryIcon = CATEGORY_META[complaint.category]?.icon || Paperclip;
  const allowedNext = complaint.allowedNextStatuses || [];
  const canTransition =
    (user?.role === 'admin' || user?.role === 'staff') && allowedNext.length > 0;

  return (
    <div className="cf-page-enter mx-auto max-w-7xl space-y-6">
      {/* Breadcrumb & Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Link
            to={listBackPath}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-cf-muted hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to complaints</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold tracking-wide text-orange-600 dark:text-orange-400">
              {complaint.ticketNumber}
            </span>
            <StatusBadge status={complaint.status} />
            <PriorityBadge priority={complaint.priority} />
            {complaint.isOverdue && (
              <span className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-0.5 text-xs font-semibold text-red-700 dark:text-red-300">
                <AlertTriangle className="h-3 w-3" />
                Overdue SLA
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cf-border bg-cf-elevated px-2.5 py-0.5 text-xs font-medium text-cf-text">
              <CategoryIcon className="h-3 w-3 text-orange-600 dark:text-orange-400" />
              {complaint.category}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {canStudentEdit && !editing && (
            <button type="button" onClick={openEditBox} className="cf-btn-secondary">
              <Edit3 className="h-4 w-4" />
              <span>Edit Issue</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => loadComplaint({ silent: true })}
            className="cf-btn-secondary px-3"
            title="Refresh ticket"
            aria-label="Refresh ticket"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Column */}
        <div className="space-y-6 lg:col-span-8">
          {/* Primary Issue Card or Inline Edit Form */}
          <section className="cf-card p-5 sm:p-6">
            {editing ? (
              <form onSubmit={handleSaveEdit} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-cf-text">Edit Complaint Details</h2>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="rounded-lg p-1 text-cf-muted hover:bg-cf-elevated hover:text-cf-text"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-medium text-cf-muted">Title</label>
                  <input
                    type="text"
                    required
                    minLength={5}
                    maxLength={200}
                    value={editForm.title}
                    onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
                    className="cf-input mt-1"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-cf-muted">Category</label>
                    <select
                      value={editForm.category}
                      onChange={(e) => setEditForm((p) => ({ ...p, category: e.target.value }))}
                      className="cf-select mt-1 w-full"
                    >
                      {COMPLAINT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-cf-muted">Building</label>
                    <select
                      value={editForm.buildingId}
                      onChange={(e) => setEditForm((p) => ({ ...p, buildingId: e.target.value }))}
                      className="cf-select mt-1 w-full"
                    >
                      {buildings.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.code})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-medium text-cf-muted">
                      Hostel / Dept
                    </label>
                    <input
                      type="text"
                      value={editForm.hostelOrDepartment}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, hostelOrDepartment: e.target.value }))
                      }
                      className="cf-input mt-1"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-cf-muted">Floor</label>
                    <input
                      type="text"
                      value={editForm.floor}
                      onChange={(e) => setEditForm((p) => ({ ...p, floor: e.target.value }))}
                      className="cf-input mt-1"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-cf-muted">Room</label>
                    <input
                      type="text"
                      value={editForm.roomNumber}
                      onChange={(e) => setEditForm((p) => ({ ...p, roomNumber: e.target.value }))}
                      className="cf-input mt-1"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-cf-muted">Description</label>
                  <textarea
                    rows={4}
                    required
                    minLength={10}
                    value={editForm.description}
                    onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
                    className="cf-input mt-1"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="cf-btn-secondary"
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={savingEdit} className="cf-btn-primary">
                    {savingEdit && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>Save Changes</span>
                  </button>
                </div>
              </form>
            ) : (
              <>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-cf-text break-words">
                  {complaint.title}
                </h1>
                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-cf-text/90">
                  {complaint.description}
                </p>

                {complaint.resolutionNotes && (
                  <div className="mt-5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                      <FileCheck2 className="h-4 w-4" />
                      <span>Resolution Summary</span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-wrap text-sm text-cf-text">
                      {complaint.resolutionNotes}
                    </p>
                  </div>
                )}
              </>
            )}
          </section>

          {/* Attachments */}
          <section className="cf-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-cf-text">
                  Photos &amp; Evidence ({complaint.attachments?.length || 0})
                </h2>
                <p className="text-xs text-cf-muted">
                  Issue photos from reporting and completion proof from maintenance teams.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {user?.role !== 'student' && (
                  <select
                    value={uploadType}
                    onChange={(e) => setUploadType(e.target.value)}
                    className="cf-select text-xs py-1.5"
                    aria-label="Attachment type"
                  >
                    <option value="issue">Issue Photo</option>
                    <option value="resolution">Completion Proof</option>
                  </select>
                )}

                <label
                  htmlFor="detail-upload-input"
                  className="cf-btn-secondary cursor-pointer py-1.5 text-xs"
                >
                  {uploadingFiles ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" />
                  )}
                  <span>{uploadingFiles ? 'Uploading...' : 'Attach Photos'}</span>
                  <input
                    id="detail-upload-input"
                    type="file"
                    multiple
                    disabled={uploadingFiles}
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleUploadAttachments}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>

            {complaint.attachments?.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                {complaint.attachments.map((att) => (
                  <div
                    key={att.id}
                    className="overflow-hidden rounded-xl border border-cf-border bg-cf-elevated/40"
                  >
                    <div className="relative h-40 bg-cf-elevated">
                      <AuthenticatedImage
                        complaintId={complaint.id}
                        attachmentId={att.id}
                        alt={att.fileName}
                        className="h-full w-full object-cover"
                      />
                      <span
                        className={`absolute left-2 top-2 rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-sm ${
                          att.attachmentType === 'resolution'
                            ? 'bg-emerald-600/90 text-white'
                            : 'bg-black/65 text-white'
                        }`}
                      >
                        {att.attachmentType === 'resolution' ? 'Completion Proof' : 'Issue Photo'}
                      </span>
                    </div>
                    <div className="px-3 py-2 text-xs">
                      <p className="truncate font-medium text-cf-text">{att.fileName}</p>
                      <p className="mt-0.5 truncate text-[11px] text-cf-muted">
                        By {att.uploaderName || 'User'} · {formatDateTime(att.createdAt)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-cf-border px-4 py-6 text-center text-xs text-cf-muted">
                No images attached to this complaint yet.
              </div>
            )}
          </section>

          {/* Status Timeline */}
          <section className="cf-card p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-orange-600 dark:text-orange-400" />
              <h2 className="text-base font-semibold text-cf-text">Status Timeline</h2>
            </div>

            {complaint.statusHistory?.length > 0 ? (
              <ol className="mt-5 space-y-5 border-l-2 border-cf-border pl-5">
                {complaint.statusHistory.map((entry, idx) => {
                  const isLatest = idx === complaint.statusHistory.length - 1;
                  return (
                    <li key={entry.id} className="relative">
                      <span
                        className={`absolute -left-[27px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full ring-4 ring-cf-surface ${
                          isLatest ? 'bg-orange-600' : 'bg-cf-border-strong'
                        }`}
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          {entry.fromStatus && (
                            <>
                              <span className="font-medium text-cf-muted">{entry.fromStatus}</span>
                              <span className="text-cf-muted">→</span>
                            </>
                          )}
                          <StatusBadge status={entry.toStatus} />
                        </div>
                        <span className="text-[11px] text-cf-muted">
                          {formatDateTime(entry.createdAt)}
                        </span>
                      </div>
                      {entry.note && (
                        <p className="mt-1.5 text-sm text-cf-text">{entry.note}</p>
                      )}
                      <p className="mt-1 text-xs text-cf-muted">
                        Updated by {entry.actor?.fullName || 'System'} ({entry.actor?.role || 'user'})
                      </p>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="mt-3 text-xs text-cf-muted">No status events recorded yet.</p>
            )}
          </section>

          {/* Comments & Work Notes */}
          <section className="cf-card p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-orange-600 dark:text-orange-400" />
              <h2 className="text-base font-semibold text-cf-text">
                Updates &amp; Comments ({complaint.comments?.length || 0})
              </h2>
            </div>

            <div className="space-y-3">
              {complaint.comments?.length > 0 ? (
                complaint.comments.map((comment) => (
                  <div
                    key={comment.id}
                    className={`rounded-xl border p-4 ${
                      comment.isInternal
                        ? 'border-amber-500/30 bg-amber-500/10'
                        : 'border-cf-border bg-cf-elevated/40'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500/15 text-xs font-bold text-orange-600 dark:text-orange-400">
                          {comment.authorName?.charAt(0)?.toUpperCase() || 'U'}
                        </span>
                        <div>
                          <span className="text-xs font-semibold text-cf-text">
                            {comment.authorName || 'User'}
                          </span>
                          <span className="ml-2 rounded-md bg-cf-elevated px-1.5 py-0.5 text-[10px] font-medium uppercase text-cf-muted">
                            {comment.authorRole}
                          </span>
                        </div>
                        {comment.isInternal && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                            <Lock className="h-3 w-3" />
                            Internal Note
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-cf-muted">
                        {formatDateTime(comment.createdAt)}
                      </span>
                    </div>
                    <p className="mt-2.5 whitespace-pre-wrap text-sm text-cf-text">
                      {comment.body}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-xs text-cf-muted">
                  No updates or comments yet. Start the conversation below.
                </p>
              )}
            </div>

            <form onSubmit={handleAddComment} className="space-y-3 border-t border-cf-border pt-4">
              <textarea
                rows={3}
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder={
                  user?.role === 'student'
                    ? 'Add clarification or respond to maintenance updates...'
                    : 'Share progress update or add a technician work note...'
                }
                className="cf-input"
              />
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                {user?.role !== 'student' ? (
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-cf-muted cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isInternalNote}
                      onChange={(e) => setIsInternalNote(e.target.checked)}
                      className="h-4 w-4 rounded border-cf-border-strong text-orange-600 focus:ring-orange-500"
                    />
                    <span>Internal staff/admin note (hidden from student)</span>
                  </label>
                ) : (
                  <span />
                )}

                <button
                  type="submit"
                  disabled={postingComment || !commentBody.trim()}
                  className="cf-btn-primary"
                >
                  {postingComment ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span>Post Update</span>
                </button>
              </div>
            </form>
          </section>
        </div>

        {/* Sticky Sidebar */}
        <aside className="space-y-5 lg:col-span-4">
          {/* Staff Pending Acceptance Card */}
          {isPendingStaffAcceptance && (
            <section className="cf-card border-orange-500/40 bg-orange-500/5 p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white">
                  <UserCheck className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-cf-text">New Assignment</h3>
                  <p className="mt-0.5 text-xs text-cf-muted">
                    Accept this task to start work, or return it with a reason for reassignment.
                  </p>
                </div>
              </div>

              {!rejecting ? (
                <div className="flex flex-col min-[360px]:flex-row gap-2">
                  <button
                    type="button"
                    disabled={respondingAssign}
                    onClick={() => handleAssignmentDecision('accepted')}
                    className="cf-btn-primary flex-1"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Accept Task</span>
                  </button>
                  <button
                    type="button"
                    disabled={respondingAssign}
                    onClick={() => setRejecting(true)}
                    className="cf-btn-secondary text-red-600 dark:text-red-400"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>Reject</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <textarea
                    rows={2}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Reason for returning assignment (min 5 chars)..."
                    className="cf-input"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={respondingAssign}
                      onClick={() => handleAssignmentDecision('rejected')}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                    >
                      Confirm Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRejecting(false);
                        setRejectReason('');
                      }}
                      className="cf-btn-secondary py-2 text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Status Transition Card (Admin & Staff) */}
          {canTransition && (
            <section className="cf-card p-5 space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                <h3 className="text-sm font-semibold text-cf-text">Update Issue Status</h3>
              </div>

              <form onSubmit={handleStatusTransition} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-cf-muted">Next status</label>
                  <select
                    value={statusForm.status}
                    onChange={(e) => setStatusForm((p) => ({ ...p, status: e.target.value }))}
                    className="cf-select mt-1 w-full"
                  >
                    {allowedNext.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>

                {(statusForm.status === 'Resolved' || statusForm.status === 'Closed') && (
                  <div>
                    <label className="block text-xs font-medium text-cf-muted">
                      Resolution notes
                    </label>
                    <textarea
                      rows={3}
                      value={statusForm.resolutionNotes}
                      onChange={(e) =>
                        setStatusForm((p) => ({ ...p, resolutionNotes: e.target.value }))
                      }
                      placeholder="Summarize the fix performed..."
                      className="cf-input mt-1"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-cf-muted">
                    Transition note (optional)
                  </label>
                  <input
                    type="text"
                    value={statusForm.note}
                    onChange={(e) => setStatusForm((p) => ({ ...p, note: e.target.value }))}
                    placeholder="Add context for timeline..."
                    className="cf-input mt-1"
                  />
                </div>

                <button type="submit" disabled={transitioning} className="cf-btn-primary w-full">
                  {transitioning && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Apply Status</span>
                </button>
              </form>
            </section>
          )}

          {/* Admin Priority & Dispatch */}
          {user?.role === 'admin' && (
            <section className="cf-card p-5 space-y-5">
              <div>
                <h3 className="text-sm font-semibold text-cf-text">Triage &amp; Dispatch</h3>
                <p className="mt-0.5 text-xs text-cf-muted">
                  Adjust SLA priority or assign a campus technician.
                </p>
              </div>

              <div className="space-y-2 border-b border-cf-border pb-4">
                <label className="block text-xs font-medium text-cf-muted">Priority level</label>
                <div className="flex flex-col min-[340px]:flex-row gap-2">
                  <select
                    value={priorityDraft}
                    onChange={(e) => setPriorityDraft(e.target.value)}
                    className="cf-select flex-1 min-w-0"
                  >
                    {COMPLAINT_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={updatingPriority || priorityDraft === complaint.priority}
                    onClick={handlePriorityUpdate}
                    className="cf-btn-secondary shrink-0"
                  >
                    {updatingPriority ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save'}
                  </button>
                </div>
              </div>

              <form onSubmit={handleAssign} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-cf-muted">
                    Assign technician
                  </label>
                  <select
                    value={assignForm.staffId}
                    onChange={(e) => setAssignForm((p) => ({ ...p, staffId: e.target.value }))}
                    className="cf-select mt-1 w-full"
                  >
                    <option value="">Select staff member...</option>
                    {staffList.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.fullName}
                        {member.staffSpecialization ? ` (${member.staffSpecialization})` : ''} ·{' '}
                        {member.activeTasks ?? 0} active
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-cf-muted">
                    Target SLA due date (optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={assignForm.dueAt}
                    onChange={(e) => setAssignForm((p) => ({ ...p, dueAt: e.target.value }))}
                    className="cf-input mt-1"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-cf-muted">
                    Dispatch instructions
                  </label>
                  <input
                    type="text"
                    value={assignForm.notes}
                    onChange={(e) => setAssignForm((p) => ({ ...p, notes: e.target.value }))}
                    placeholder="Tools needed or room access notes..."
                    className="cf-input mt-1"
                  />
                </div>

                <button type="submit" disabled={assigning} className="cf-btn-primary w-full">
                  {assigning ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UserPlus className="h-4 w-4" />
                  )}
                  <span>{complaint.assignedTo ? 'Reassign Staff' : 'Assign Staff'}</span>
                </button>
              </form>
            </section>
          )}

          {/* Student Reopen */}
          {canReopen && (
            <section className="cf-card p-5 space-y-3">
              <h3 className="text-sm font-semibold text-cf-text">Issue not resolved?</h3>
              <p className="text-xs text-cf-muted">
                If the problem returned or remains incomplete, you can reopen this ticket.
              </p>

              {!showReopen ? (
                <button
                  type="button"
                  onClick={() => setShowReopen(true)}
                  className="cf-btn-secondary w-full"
                >
                  <RefreshCw className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                  <span>Reopen Complaint</span>
                </button>
              ) : (
                <form onSubmit={handleReopen} className="space-y-3">
                  <textarea
                    rows={3}
                    value={reopenReason}
                    onChange={(e) => setReopenReason(e.target.value)}
                    placeholder="Describe what is still broken or unresolved..."
                    className="cf-input"
                  />
                  <div className="flex flex-col min-[360px]:flex-row gap-2">
                    <button type="submit" disabled={reopening} className="cf-btn-primary flex-1">
                      {reopening && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>Confirm Reopen</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowReopen(false)}
                      className="cf-btn-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </section>
          )}

          {/* Metadata Card */}
          <section className="cf-card p-5 space-y-4 text-sm">
            <h3 className="text-sm font-semibold text-cf-text">Ticket Metadata</h3>
            <dl className="space-y-3 text-xs">
              <div className="flex items-start justify-between gap-3">
                <dt className="flex items-center gap-1.5 text-cf-muted shrink-0">
                  <Building2 className="h-3.5 w-3.5" />
                  Location
                </dt>
                <dd className="text-right font-medium text-cf-text min-w-0 break-words">
                  {complaint.buildingName || 'Campus'}
                  {complaint.buildingCode ? ` (${complaint.buildingCode})` : ''}
                  {complaint.hostelOrDepartment && (
                    <div className="text-cf-muted font-normal">{complaint.hostelOrDepartment}</div>
                  )}
                  {(complaint.floor || complaint.roomNumber) && (
                    <div className="text-cf-muted font-normal">
                      {[
                        complaint.floor ? `Floor ${complaint.floor}` : null,
                        complaint.roomNumber ? `Room ${complaint.roomNumber}` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                  )}
                </dd>
              </div>

              <div className="border-t border-cf-border pt-3 flex items-start justify-between gap-3">
                <dt className="text-cf-muted shrink-0">Reported by</dt>
                <dd className="text-right font-medium text-cf-text min-w-0 break-words">
                  {complaint.creatorName || 'Student'}
                  {complaint.creatorStudentId && (
                    <div className="text-cf-muted font-normal">{complaint.creatorStudentId}</div>
                  )}
                </dd>
              </div>

              <div className="border-t border-cf-border pt-3 flex items-start justify-between gap-3">
                <dt className="text-cf-muted shrink-0">Assigned to</dt>
                <dd className="text-right font-medium text-cf-text min-w-0 break-words">
                  {complaint.assigneeName ? (
                    <>
                      <span>{complaint.assigneeName}</span>
                      {complaint.assigneeSpecialization && (
                        <div className="text-cf-muted font-normal">
                          {complaint.assigneeSpecialization}
                        </div>
                      )}
                      {complaint.activeAssignmentStatus && (
                        <div className="mt-0.5 inline-block rounded bg-cf-elevated px-1.5 py-0.5 text-[10px] uppercase text-cf-muted">
                          {complaint.activeAssignmentStatus}
                        </div>
                      )}
                    </>
                  ) : (
                    <span className="text-cf-muted font-normal">Unassigned</span>
                  )}
                </dd>
              </div>

              <div className="border-t border-cf-border pt-3 flex flex-wrap items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-cf-muted">
                  <Clock className="h-3.5 w-3.5" />
                  SLA Due
                </dt>
                <dd className="font-medium text-cf-text text-right">{formatDateTime(complaint.dueAt)}</dd>
              </div>

              <div className="border-t border-cf-border pt-3 flex flex-wrap items-center justify-between gap-2">
                <dt className="flex items-center gap-1.5 text-cf-muted">
                  <Calendar className="h-3.5 w-3.5" />
                  Created
                </dt>
                <dd className="text-cf-muted text-right">{formatDateTime(complaint.createdAt)}</dd>
              </div>
            </dl>
          </section>

          {/* Assignment History */}
          {complaint.assignments?.length > 0 && (
            <section className="cf-card p-5 space-y-3">
              <h3 className="text-sm font-semibold text-cf-text">Assignment Log</h3>
              <div className="space-y-2.5">
                {complaint.assignments.map((row) => (
                  <div
                    key={row.id}
                    className="rounded-xl border border-cf-border bg-cf-elevated/40 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-cf-text">{row.staff?.fullName}</span>
                      <span className="rounded-md bg-cf-surface px-2 py-0.5 text-[10px] font-semibold uppercase text-cf-muted border border-cf-border">
                        {row.status}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-cf-muted">
                      Assigned by {row.assignedByName} · {formatDateTime(row.assignedAt)}
                    </p>
                    {row.notes && <p className="mt-1 text-cf-text">{row.notes}</p>}
                    {row.rejectionReason && (
                      <p className="mt-1 text-red-600 dark:text-red-400">
                        Rejection reason: {row.rejectionReason}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
