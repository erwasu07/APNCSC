import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  Check,
  CheckCircle2,
  Edit3,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Send,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import {
  formatIstDateTime,
  SocialQueueJobDto,
  socialApiRequest,
} from './socialTypes';

interface QueueProps {
  adminToken: string;
  queue: SocialQueueJobDto[];
  onRefresh: () => Promise<void>;
}

export function SocialScheduledQueueTab({ adminToken, queue, onRefresh }: QueueProps) {
  const activeQueue = useMemo(
    () =>
      queue.filter((q) =>
        ['pending_approval', 'scheduled', 'publishing', 'paused', 'retry_scheduled'].includes(q.status)
      ),
    [queue]
  );

  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [editJob, setEditJob] = useState<SocialQueueJobDto | null>(null);
  const [editCaption, setEditCaption] = useState('');
  const [rescheduleJob, setRescheduleJob] = useState<SocialQueueJobDto | null>(null);
  const [rescheduleIst, setRescheduleIst] = useState('');

  const runAction = async (jobId: string, action: string, extraBody: Record<string, any> = {}) => {
    setBusyId(jobId);
    setMessage(null);
    try {
      await socialApiRequest(adminToken, `/queue/${encodeURIComponent(jobId)}/action`, {
        method: 'POST',
        body: { action, ...extraBody },
      });
      await onRefresh();
      setMessage({ type: 'success', text: `Queue action "${action}" completed.` });
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.message || `Action "${action}" failed.` });
    } finally {
      setBusyId(null);
    }
  };

  const openEdit = (job: SocialQueueJobDto) => {
    setEditJob(job);
    setEditCaption(job.captionText);
  };

  const openReschedule = (job: SocialQueueJobDto) => {
    setRescheduleJob(job);
    const ist = new Date(Date.parse(job.scheduledFor) + 19_800_000).toISOString().slice(0, 16);
    setRescheduleIst(ist);
  };

  const badgeForStatus = (status: string) => {
    switch (status) {
      case 'pending_approval':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'scheduled':
        return 'bg-blue-50 text-[#2563EB] border-blue-200';
      case 'publishing':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'paused':
        return 'bg-slate-100 text-slate-700 border-slate-300';
      case 'retry_scheduled':
        return 'bg-orange-50 text-orange-800 border-orange-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-4">
      {message && (
        <div
          className={`p-3 rounded-2xl border text-xs font-medium flex items-center justify-between ${
            message.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <span>{message.text}</span>
          <button type="button" onClick={() => setMessage(null)} className="text-[11px] underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {activeQueue.length === 0 ? (
        <div className="bg-white border border-dashed border-[#CBD5E1] rounded-2xl p-10 text-center space-y-1.5">
          <CalendarClock className="w-7 h-7 text-[#64748B] mx-auto" />
          <p className="text-sm font-bold text-[#111827]">No Scheduled or Pending Social Posts</p>
          <p className="text-xs text-[#64748B]">
            Use the Post Composer to schedule an article or enable Auto Publishing with Admin Approval.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {activeQueue.map((job) => {
            const isBusy = busyId === job.id;
            return (
              <div key={job.id} className="bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-md border ${badgeForStatus(
                          job.status
                        )}`}
                      >
                        {job.status.replace(/_/g, ' ')}
                      </span>
                      <span className="px-2 py-0.5 text-[10px] font-semibold bg-slate-100 text-slate-700 rounded-md uppercase">
                        {job.publishMode} · {job.postFormat}
                      </span>
                      <span className="text-[11px] text-[#64748B]">{job.accountName || job.connectedAccountId}</span>
                    </div>

                    <h4 className="text-sm font-bold text-[#111827] leading-snug">{job.articleTitle}</h4>

                    <p className="text-xs text-[#475569] line-clamp-3 whitespace-pre-wrap bg-[#F6F8FC] p-2.5 rounded-xl border border-[#E2E8F0]">
                      {job.captionText}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#64748B]">
                      <span>Scheduled: {formatIstDateTime(job.nextRetryAt || job.scheduledFor)}</span>
                      <span>Category: {job.articleCategory}</span>
                      <span>Source: {job.triggerSource}</span>
                      {job.aiFactConflict && (
                        <span className="text-amber-700 font-semibold">
                          Fact Check Flagged: {job.aiConflictReason || 'Verify facts before publishing'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Queue Controls */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {job.status === 'pending_approval' && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => runAction(job.id, 'approve')}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => runAction(job.id, 'reject')}
                          className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold rounded-xl flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEdit(job)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-[#111827] text-xs font-semibold rounded-xl flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openReschedule(job)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-[#111827] text-xs font-semibold rounded-xl flex items-center gap-1 cursor-pointer"
                    >
                      <CalendarClock className="w-3.5 h-3.5" /> Reschedule
                    </button>

                    {job.status === 'paused' ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => runAction(job.id, 'resume')}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-[#111827] text-xs font-semibold rounded-xl flex items-center gap-1 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" /> Resume
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => runAction(job.id, 'pause')}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-[#111827] text-xs font-semibold rounded-xl flex items-center gap-1 cursor-pointer"
                      >
                        <Pause className="w-3.5 h-3.5" /> Pause
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => runAction(job.id, 'publish_now')}
                      className="px-3 py-1.5 bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1 cursor-pointer"
                    >
                      {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      <span>Publish Now</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => runAction(job.id, 'cancel')}
                      className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold rounded-xl cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Caption Modal */}
      {editJob && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-[#111827]">Edit Queued Caption</h3>
            <p className="text-xs text-[#64748B] truncate">{editJob.articleTitle}</p>
            <textarea
              rows={7}
              value={editCaption}
              onChange={(e) => setEditCaption(e.target.value)}
              className="w-full p-3 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs focus:outline-none focus:border-[#2563EB]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditJob(null)}
                className="px-4 py-2 text-xs font-semibold text-[#64748B] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const j = editJob;
                  setEditJob(null);
                  await runAction(j.id, 'edit', { captionText: editCaption });
                }}
                className="px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-xl cursor-pointer"
              >
                Save Caption
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleJob && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-[#111827]">Reschedule Post (IST)</h3>
            <p className="text-xs text-[#64748B] truncate">{rescheduleJob.articleTitle}</p>
            <input
              type="datetime-local"
              value={rescheduleIst}
              onChange={(e) => setRescheduleIst(e.target.value)}
              className="w-full px-3 py-2 bg-[#F6F8FC] border border-[#E2E8F0] rounded-xl text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRescheduleJob(null)}
                className="px-4 py-2 text-xs font-semibold text-[#64748B] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const ms = Date.parse(`${rescheduleIst}:00+05:30`);
                  if (Number.isNaN(ms)) return;
                  const j = rescheduleJob;
                  setRescheduleJob(null);
                  await runAction(j.id, 'reschedule', { scheduledForIso: new Date(ms).toISOString() });
                }}
                className="px-4 py-2 bg-[#2563EB] text-white text-xs font-semibold rounded-xl cursor-pointer"
              >
                Save Schedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface FailedProps {
  adminToken: string;
  failedItems: Array<SocialQueueJobDto & { accountStatus?: string }>;
  onRefresh: () => Promise<void>;
  onNavigateAccounts: () => void;
}

export function SocialFailedPostsTab({
  adminToken,
  failedItems,
  onRefresh,
  onNavigateAccounts,
}: FailedProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const runAction = async (jobId: string, action: 'reconcile' | 'retry' | 'cancel') => {
    setBusyId(jobId);
    setBanner(null);
    try {
      const res = await socialApiRequest<{ result?: { reconciled?: boolean; published?: boolean; error?: string } }>(
        adminToken,
        `/queue/${encodeURIComponent(jobId)}/action`,
        { method: 'POST', body: { action } }
      );
      await onRefresh();
      setBanner({
        type: res?.result?.published || action === 'cancel' ? 'success' : 'error',
        text:
          action === 'reconcile'
            ? res?.result?.reconciled
              ? 'Reconciled! Post already existed on Facebook Page and was recorded without duplicating.'
              : 'Reconciliation checked Facebook Page — post was not created; safe to Retry now.'
            : res?.result?.error || `Action "${action}" executed.`,
      });
    } catch (err: any) {
      setBanner({ type: 'error', text: err?.message || 'Operation failed.' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {banner && (
        <div
          className={`p-3 rounded-2xl border text-xs font-medium flex items-center justify-between ${
            banner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <span>{banner.text}</span>
          <button type="button" onClick={() => setBanner(null)} className="text-[11px] underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {failedItems.length === 0 ? (
        <div className="bg-white border border-dashed border-[#CBD5E1] rounded-2xl p-10 text-center space-y-1.5">
          <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
          <p className="text-sm font-bold text-[#111827]">No Failed or Ambiguous Posts</p>
          <p className="text-xs text-[#64748B]">
            All Facebook publishing tasks and timeout reconciliations are clean.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {failedItems.map((item) => {
            const isRecon = item.status === 'reconciliation_required';
            const isAuthError = item.lastErrorClassification === 'permanent_auth';
            const isBusy = busyId === item.id;

            return (
              <div
                key={item.id}
                className={`bg-white border rounded-2xl p-5 space-y-3 ${
                  isRecon ? 'border-amber-300 bg-amber-50/20' : 'border-red-200'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-md border ${
                          isRecon
                            ? 'bg-amber-100 text-amber-900 border-amber-300'
                            : item.status === 'retry_scheduled'
                            ? 'bg-orange-100 text-orange-900 border-orange-200'
                            : 'bg-red-100 text-red-800 border-red-200'
                        }`}
                      >
                        {isRecon ? 'RECONCILIATION REQUIRED' : item.status.replace(/_/g, ' ')}
                      </span>
                      {item.lastErrorCode && (
                        <code className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-mono rounded">
                          Code: {item.lastErrorCode}
                        </code>
                      )}
                      {item.lastErrorClassification && (
                        <span className="text-[11px] font-semibold text-[#64748B]">
                          Class: {item.lastErrorClassification}
                        </span>
                      )}
                      <span className="text-[11px] text-[#64748B] tabular-nums">
                        Retries: {item.retryCount}/{item.maxRetries}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-[#111827]">{item.articleTitle}</h4>
                    <p className="text-xs text-red-700 font-medium flex items-start gap-1.5">
                      {isRecon ? (
                        <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      )}
                      <span>{item.lastError || 'Publish attempt failed.'}</span>
                    </p>

                    {item.recommendedFix && (
                      <p className="text-xs text-[#475569] bg-slate-50 border border-[#E2E8F0] rounded-xl px-3 py-2">
                        <strong>Recommended Action:</strong> {item.recommendedFix}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#64748B]">
                      <span>Page: {item.accountName || item.connectedAccountId}</span>
                      <span>Last Attempt: {formatIstDateTime(item.updatedAt)}</span>
                      {item.nextRetryAt && <span>Next Auto Retry: {formatIstDateTime(item.nextRetryAt)}</span>}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isRecon ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => runAction(item.id, 'reconcile')}
                        className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
                      >
                        {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                        <span>Verify on Facebook (Reconcile)</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => runAction(item.id, 'retry')}
                        className="px-3.5 py-2 bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
                      >
                        {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                        <span>Retry Now</span>
                      </button>
                    )}

                    {isAuthError && (
                      <button
                        type="button"
                        onClick={onNavigateAccounts}
                        className="px-3.5 py-2 bg-[#0B1F3A] text-white text-xs font-semibold rounded-xl cursor-pointer"
                      >
                        Reconnect Facebook Page
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => runAction(item.id, 'cancel')}
                      className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold rounded-xl flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Cancel
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
