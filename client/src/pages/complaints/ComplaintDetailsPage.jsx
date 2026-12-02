import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  History,
  ImagePlus,
  Loader2,
  Lock,
  MessageSquare,
  Paperclip,
  Pencil,
  RotateCcw,
  Send,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useSocket } from '../../hooks/useSocket';
import { useToast } from '../../hooks/useToast';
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
import { PriorityBadge, StatusBadge } from '../../components/ui/StatusBadge';
import { AuthenticatedImage } from '../../components/AuthenticatedImage';
import { COMPLAINT_PRIORITIES, formatDateTime } from '../../utils/constants';

export function ComplaintDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { subscribe } = useSocket();
  const toast = useToast();

  const listPath = `/${user?.role || 'student'}/complaints`;

  const [complaint, setComplaint] = useState(null);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Admin assignment state
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');
  const [assigning, setAssigning] = useState(false);

  // Admin priority state
  const [priorityDraft, setPriorityDraft] = useState('');
  const [updatingPriority, setUpdatingPriority] = useState(false);

  // Status transition state (Staff / Admin)
  const [targetStatus, setTargetStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Staff assignment response
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [respondingAssignment, setRespondingAssignment] = useState(false);

  // Reopen state (Student / Admin)
  const [reopenReason, setReopenReason] = useState('');
  const [showReopenBox, setShowReopenBox] = useState(false);
  const [reopening, setReopening] = useState(false);

  // Student Edit state (only when status === Submitted)
  const [showEditBox, setShowEditBox] = useState(false);
  const [editDraft, setEditDraft] = useState({ title: '', description: '', roomNumber: '' });
  const [savingEdit, setSavingEdit] = useState(false);

  // Comments & Attachments state
  const [commentBody, setCommentBody] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [postingComment, setPostingComment] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [uploadType, setUploadType] = useState(
    user?.role === 'staff' ? 'completion_evidence' : 'issue'
  );

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getComplaintDetailsRequest(id);
      setComplaint(data);
      setPriorityDraft(data.priority);
      setResolutionNotes(data.resolutionNotes || '');
      if (data.allowedNextStatuses?.length > 0) {
        setTargetStatus(data.allowedNextStatuses[0]);
      } else {
        setTargetStatus('');
      }
      if (data.assignedTo) {
        setSelectedStaffId(data.assignedTo);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load complaint details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  useEffect(() => {
    return subscribe('complaint:updated', (payload) => {
      if (payload?.complaintId === id) {
        loadDetails();
      }
    });
  }, [subscribe, id, loadDetails]);

  useEffect(() => {
    if (user?.role === 'admin') {
      getStaffWorkloadRequest()
        .then((list) => setStaffList(list.filter((s) => s.isActive)))
        .catch(() => {});
    }
  }, [user?.role]);

  async function handleAssign(e) {
    e.preventDefault();
    if (!selectedStaffId) {
      toast.error('Please select a maintenance staff member.');
      return;
    }
    setAssigning(true);
    try {
      await assignComplaintRequest(id, {
        staffId: selectedStaffId,
        notes: assignNotes.trim() || null,
      });
      toast.success('Complaint assigned to maintenance staff.');
      setAssignNotes('');
      await loadDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Assignment failed.');
    } finally {
      setAssigning(false);
    }
  }

  async function handlePriorityUpdate() {
    if (!priorityDraft || priorityDraft === complaint.priority) return;
    setUpdatingPriority(true);
    try {
      await updateComplaintRequest(id, { priority: priorityDraft });
      toast.success(`Priority updated to ${priorityDraft}.`);
      await loadDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update priority.');
    } finally {
      setUpdatingPriority(false);
    }
  }

  async function handleAssignmentDecision(decision) {
    if (decision === 'rejected' && rejectReason.trim().length < 5) {
      toast.error('Please enter a rejection reason (at least 5 characters).');
      return;
    }
    setRespondingAssignment(true);
    try {
      await respondAssignmentRequest(id, {
        decision,
        ...(decision === 'rejected' ? { reason: rejectReason.trim() } : {}),
      });
      toast.success(
        decision === 'accepted'
          ? 'Assignment accepted. Ticket moved to In Progress.'
          : 'Assignment rejected and returned to admin queue.'
      );
      setShowRejectBox(false);
      setRejectReason('');
      await loadDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not respond to assignment.');
    } finally {
      setRespondingAssignment(false);
    }
  }

  async function handleStatusTransition(e) {
    e.preventDefault();
    if (!targetStatus) return;
    setUpdatingStatus(true);
    try {
      await transitionStatusRequest(id, {
        status: targetStatus,
        note: statusNote.trim() || null,
        resolutionNotes:
          targetStatus === 'Resolved' ? resolutionNotes.trim() : undefined,
      });
      toast.success(`Status updated to ${targetStatus}.`);
      setStatusNote('');
      await loadDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed.');
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleReopen(e) {
    e.preventDefault();
    if (reopenReason.trim().length < 5) {
      toast.error('Please explain why this issue needs to be reopened.');
      return;
    }
    setReopening(true);
    try {
      await reopenComplaintRequest(id, { reason: reopenReason.trim() });
      toast.success('Complaint reopened.');
      setShowReopenBox(false);
      setReopenReason('');
      await loadDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to reopen complaint.');
    } finally {
      setReopening(false);
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!commentBody.trim()) return;
    setPostingComment(true);
    try {
      await addCommentRequest(id, {
        body: commentBody.trim(),
        isInternal: user?.role !== 'student' && isInternalNote,
      });
      setCommentBody('');
      setIsInternalNote(false);
      toast.success('Update posted.');
      await loadDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to post comment.');
    } finally {
      setPostingComment(false);
    }
  }

  async function handleUploadAttachments(e) {
    const files = Array.from(e.target.files || []).slice(0, 5);
    e.target.value = '';
    if (files.length === 0) return;

    setUploadingFiles(true);
    try {
      const effectiveType = user?.role === 'student' ? 'issue' : uploadType;
      await uploadAttachmentsRequest(id, files, effectiveType);
      toast.success(`${files.length} image(s) uploaded.`);
      await loadDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload image(s).');
    } finally {
      setUploadingFiles(false);
    }
  }

  function openEditBox() {
    setEditDraft({
      title: complaint.title || '',
      description: complaint.description || '',
      roomNumber: complaint.roomNumber || '',
    });
    setShowEditBox(true);
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    if (editDraft.title.trim().length < 5 || editDraft.description.trim().length < 10) {
      toast.error('Title (5+ chars) and description (10+ chars) are required.');
      return;
    }
    setSavingEdit(true);
    try {
      await updateComplaintRequest(id, {
        title: editDraft.title.trim(),
        description: editDraft.description.trim(),
        roomNumber: editDraft.roomNumber.trim() || null,
      });
      toast.success('Complaint updated.');
      setShowEditBox(false);
      await loadDetails();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update complaint.');
    } finally {
      setSavingEdit(false);
    }
  }

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-48 rounded bg-slate-200" />
        <div className="h-64 rounded-xl bg-white border border-slate-200" />
      </div>
    );
  }

  if (error || !complaint) {
    return (
      <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
        <p className="text-sm font-medium text-red-700">{error || 'Complaint not found.'}</p>
        <Link
          to={listPath}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Complaints</span>
        </Link>
      </div>
    );
  }

  const canStudentEdit =
    user?.role === 'student' &&
    complaint.createdBy === user.id &&
    complaint.status === 'Submitted';

  const canReopen =
    (user?.role === 'student' || user?.role === 'admin') &&
    (complaint.status === 'Resolved' || complaint.status === 'Closed');

  const isPendingStaffAcceptance =
    user?.role === 'staff' &&
    complaint.assignedTo === user.id &&
    complaint.activeAssignmentStatus === 'pending';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to={listPath}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-indigo-600">
                {complaint.ticketNumber}
              </span>
              <StatusBadge status={complaint.status} />
              <PriorityBadge priority={complaint.priority} />
              {complaint.isOverdue && (
                <span className="rounded bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">
                  Overdue
                </span>
              )}
            </div>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              {complaint.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canStudentEdit && (
            <button
              type="button"
              onClick={openEditBox}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Pencil className="h-4 w-4" />
              <span>Edit Details</span>
            </button>
          )}
          {canReopen && (
            <button
              type="button"
              onClick={() => setShowReopenBox((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-lg border border-rose-300 bg-white px-3.5 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reopen Complaint</span>
            </button>
          )}
        </div>
      </div>

      {showEditBox && (
        <form
          onSubmit={handleSaveEdit}
          className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-5 space-y-3"
        >
          <h2 className="text-sm font-semibold text-slate-900">Edit Submitted Complaint</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              value={editDraft.title}
              onChange={(e) => setEditDraft((p) => ({ ...p, title: e.target.value }))}
              placeholder="Title"
              className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
            <input
              type="text"
              value={editDraft.roomNumber}
              onChange={(e) => setEditDraft((p) => ({ ...p, roomNumber: e.target.value }))}
              placeholder="Room Number"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>
          <textarea
            rows={3}
            required
            value={editDraft.description}
            onChange={(e) => setEditDraft((p) => ({ ...p, description: e.target.value }))}
            placeholder="Description"
            className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowEditBox(false)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {savingEdit && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      )}

      {showReopenBox && (
        <form
          onSubmit={handleReopen}
          className="rounded-xl border border-rose-200 bg-rose-50/60 p-5 space-y-3"
        >
          <h2 className="text-sm font-semibold text-rose-900">Reopen Resolved Complaint</h2>
          <textarea
            rows={3}
            required
            value={reopenReason}
            onChange={(e) => setReopenReason(e.target.value)}
            placeholder="Describe why this issue is still unresolved..."
            className="block w-full rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-sm focus:border-rose-500 focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowReopenBox(false)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={reopening}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {reopening && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Confirm Reopen</span>
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Details + History */}
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Issue Description</h2>
            <p className="whitespace-pre-wrap text-sm text-slate-700 leading-relaxed">
              {complaint.description}
            </p>

            {complaint.resolutionNotes && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                  Resolution Notes
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-emerald-900">
                  {complaint.resolutionNotes}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 text-sm">
              <div className="flex items-start gap-2.5">
                <Building2 className="mt-0.5 h-4 w-4 text-slate-400 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-slate-500">Location</p>
                  <p className="font-medium text-slate-900">
                    {complaint.buildingName} ({complaint.buildingCode})
                  </p>
                  <p className="text-xs text-slate-600">
                    {[
                      complaint.hostelOrDepartment,
                      complaint.floor ? `Floor: ${complaint.floor}` : null,
                      complaint.roomNumber ? `Room: ${complaint.roomNumber}` : null,
                    ]
                      .filter(Boolean)
                      .join(' • ') || 'General building area'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <CalendarClock className="mt-0.5 h-4 w-4 text-slate-400 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-slate-500">Timestamps</p>
                  <p className="text-xs text-slate-700">
                    Created: {formatDateTime(complaint.createdAt)}
                  </p>
                  <p className="text-xs text-slate-700">
                    Due SLA: {formatDateTime(complaint.dueAt)}
                  </p>
                  {complaint.resolvedAt && (
                    <p className="text-xs text-emerald-700">
                      Resolved: {formatDateTime(complaint.resolvedAt)}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Attachments Gallery & Upload */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Paperclip className="h-4 w-4 text-slate-500" />
                <h2 className="text-base font-semibold text-slate-900">
                  Attachments &amp; Evidence ({complaint.attachments?.length || 0})
                </h2>
              </div>

              {(user?.role !== 'student' || complaint.status !== 'Closed') && (
                <div className="flex flex-wrap items-center gap-2">
                  {user?.role !== 'student' && (
                    <select
                      aria-label="Attachment type"
                      value={uploadType}
                      onChange={(e) => setUploadType(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-indigo-600 focus:outline-none"
                    >
                      <option value="completion_evidence">Completion Evidence</option>
                      <option value="issue">Issue Photo</option>
                    </select>
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                    {uploadingFiles ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="h-3.5 w-3.5" />
                    )}
                    <span>{uploadingFiles ? 'Uploading...' : 'Upload Photos'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      disabled={uploadingFiles}
                      onChange={handleUploadAttachments}
                      className="sr-only"
                    />
                  </label>
                </div>
              )}
            </div>

            {!complaint.attachments || complaint.attachments.length === 0 ? (
              <p className="text-sm text-slate-500">No photos attached to this ticket yet.</p>
            ) : (
              <div className="space-y-4">
                {['issue', 'completion_evidence'].map((groupType) => {
                  const groupItems = complaint.attachments.filter(
                    (a) => a.attachmentType === groupType
                  );
                  if (groupItems.length === 0) return null;
                  return (
                    <div key={groupType} className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {groupType === 'completion_evidence'
                          ? 'Completion Evidence'
                          : 'Issue Photos'}
                      </p>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {groupItems.map((att) => (
                          <AuthenticatedImage
                            key={att.id}
                            complaintId={complaint.id}
                            attachment={att}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Comments & Work Notes */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-slate-500" />
              <h2 className="text-base font-semibold text-slate-900">
                Comments &amp; Updates ({complaint.comments?.length || 0})
              </h2>
            </div>

            {!complaint.comments || complaint.comments.length === 0 ? (
              <p className="text-sm text-slate-500">
                No comments yet. Post an update or ask a clarifying question below.
              </p>
            ) : (
              <ul className="space-y-3">
                {complaint.comments.map((comment) => (
                  <li
                    key={comment.id}
                    className={`rounded-lg border p-3.5 text-sm ${
                      comment.isInternal
                        ? 'border-amber-200 bg-amber-50/60'
                        : 'border-slate-200 bg-slate-50/50'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">{comment.authorName}</span>
                        <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[11px] font-medium capitalize text-slate-700">
                          {comment.authorRole}
                        </span>
                        {comment.isInternal && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                            <Lock className="h-3 w-3" />
                            <span>Internal Note</span>
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-500">
                        {formatDateTime(comment.createdAt)}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-slate-700">{comment.body}</p>
                  </li>
                ))}
              </ul>
            )}

            <form onSubmit={handleAddComment} className="space-y-3 border-t border-slate-100 pt-4">
              <textarea
                rows={3}
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder={
                  user?.role === 'student'
                    ? 'Add a comment or follow-up details...'
                    : 'Add a public update or internal maintenance work note...'
                }
                className="block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                {user?.role !== 'student' ? (
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isInternalNote}
                      onChange={(e) => setIsInternalNote(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-amber-600"
                    />
                    <span>Internal work note (visible only to staff &amp; admins)</span>
                  </label>
                ) : (
                  <span />
                )}
                <button
                  type="submit"
                  disabled={postingComment || !commentBody.trim()}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {postingComment ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span>Post Comment</span>
                </button>
              </div>
            </form>
          </section>

          {/* Status History Timeline */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-slate-500" />
              <h2 className="text-base font-semibold text-slate-900">Status History</h2>
            </div>

            <ol className="mt-5 space-y-4 border-l-2 border-slate-200 pl-4">
              {(complaint.statusHistory || []).map((entry) => (
                <li key={entry.id} className="relative">
                  <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-indigo-600 ring-4 ring-white" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm">
                      {entry.fromStatus ? (
                        <span className="text-slate-500">{entry.fromStatus} →</span>
                      ) : null}
                      <StatusBadge status={entry.toStatus} />
                    </div>
                    <span className="text-xs text-slate-500">
                      {formatDateTime(entry.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    By <span className="font-medium text-slate-800">{entry.actor.fullName}</span> (
                    {entry.actor.role})
                  </p>
                  {entry.note && <p className="mt-1 text-sm text-slate-700">{entry.note}</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* Right Column: People & Role Actions */}
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4 text-sm">
            <h2 className="text-base font-semibold text-slate-900">Ticket Summary</h2>
            <div>
              <p className="text-xs font-medium text-slate-500">Category</p>
              <p className="font-medium text-slate-900">{complaint.category}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Reported By</p>
              <p className="font-medium text-slate-900">{complaint.creatorName}</p>
              <p className="text-xs text-slate-500">{complaint.creatorEmail}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Assigned Maintenance Staff</p>
              {complaint.assigneeName ? (
                <>
                  <p className="font-medium text-slate-900">{complaint.assigneeName}</p>
                  <p className="text-xs text-slate-500">
                    {complaint.assigneeSpecialization || complaint.assigneeEmail}
                  </p>
                </>
              ) : (
                <p className="text-slate-500">Unassigned</p>
              )}
            </div>
          </section>

          {/* Staff: Pending Assignment Acceptance */}
          {isPendingStaffAcceptance && (
            <section className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-5 space-y-3">
              <div className="flex items-center gap-2 text-indigo-900">
                <Clock className="h-4 w-4" />
                <h2 className="text-sm font-semibold">Assignment Action Required</h2>
              </div>
              <p className="text-xs text-indigo-800">
                Accept this assignment to move it to In Progress, or reject with a reason so an
                administrator can reassign it.
              </p>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={respondingAssignment}
                  onClick={() => handleAssignmentDecision('accepted')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Accept Task</span>
                </button>
                <button
                  type="button"
                  disabled={respondingAssignment}
                  onClick={() => setShowRejectBox((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  <XCircle className="h-4 w-4" />
                  <span>Reject</span>
                </button>
              </div>

              {showRejectBox && (
                <div className="space-y-2 pt-2">
                  <textarea
                    rows={2}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Reason for rejecting this assignment..."
                    className="block w-full rounded-lg border border-red-200 bg-white px-3 py-2 text-xs focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={respondingAssignment}
                    onClick={() => handleAssignmentDecision('rejected')}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                  >
                    Submit Rejection
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Admin: Assign Staff & Priority */}
          {user?.role === 'admin' && complaint.status !== 'Closed' && (
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-5">
              <div className="space-y-2">
                <h2 className="text-sm font-semibold text-slate-900">Priority Level</h2>
                <div className="flex gap-2">
                  <select
                    value={priorityDraft}
                    onChange={(e) => setPriorityDraft(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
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
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    {updatingPriority ? 'Saving...' : 'Update'}
                  </button>
                </div>
              </div>

              <form onSubmit={handleAssign} className="space-y-3 border-t border-slate-100 pt-4">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-indigo-600" />
                  <h2 className="text-sm font-semibold text-slate-900">Assign Maintenance Staff</h2>
                </div>
                <select
                  value={selectedStaffId}
                  onChange={(e) => setSelectedStaffId(e.target.value)}
                  className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                >
                  <option value="">Select staff member...</option>
                  {staffList.map((staff) => (
                    <option key={staff.id} value={staff.id}>
                      {staff.fullName}
                      {staff.staffSpecialization ? ` (${staff.staffSpecialization})` : ''} —{' '}
                      {staff.activeTasks} active
                    </option>
                  ))}
                </select>
                <textarea
                  rows={2}
                  value={assignNotes}
                  onChange={(e) => setAssignNotes(e.target.value)}
                  placeholder="Optional instructions for technician..."
                  className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={assigning}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {assigning && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{complaint.assignedTo ? 'Reassign Staff' : 'Assign Staff'}</span>
                </button>
              </form>
            </section>
          )}

          {/* Staff / Admin: Status Transition */}
          {(user?.role === 'admin' || user?.role === 'staff') &&
            complaint.allowedNextStatuses?.length > 0 && (
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <form onSubmit={handleStatusTransition} className="space-y-3">
                  <h2 className="text-sm font-semibold text-slate-900">Update Workflow Status</h2>

                  <div>
                    <label htmlFor="targetStatus" className="block text-xs font-medium text-slate-600">
                      Next Valid Status
                    </label>
                    <select
                      id="targetStatus"
                      value={targetStatus}
                      onChange={(e) => setTargetStatus(e.target.value)}
                      className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                    >
                      {complaint.allowedNextStatuses.map((statusOption) => (
                        <option key={statusOption} value={statusOption}>
                          {statusOption}
                        </option>
                      ))}
                    </select>
                  </div>

                  {targetStatus === 'Resolved' && (
                    <div>
                      <label
                        htmlFor="resolutionNotes"
                        className="block text-xs font-medium text-slate-600"
                      >
                        Resolution Notes <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        id="resolutionNotes"
                        rows={3}
                        required
                        value={resolutionNotes}
                        onChange={(e) => setResolutionNotes(e.target.value)}
                        placeholder="Summarize the repair or resolution performed..."
                        className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                      />
                    </div>
                  )}

                  <div>
                    <label htmlFor="statusNote" className="block text-xs font-medium text-slate-600">
                      Transition Note (Optional)
                    </label>
                    <input
                      id="statusNote"
                      type="text"
                      value={statusNote}
                      onChange={(e) => setStatusNote(e.target.value)}
                      placeholder="Add context for audit log..."
                      className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={updatingStatus}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                  >
                    {updatingStatus && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>Apply Status Update</span>
                  </button>
                </form>
              </section>
            )}
        </div>
      </div>
    </div>
  );
}
