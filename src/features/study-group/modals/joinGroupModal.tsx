"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, Lock, Send, Clock, CheckCircle2, AlertCircle, Loader2, Users, Tag } from "lucide-react";
import { MyRequestsResponse } from "@/lib/api/studyGroup.service";

const MAX_LEN = 500;

interface JoinGroupModalProps {
  group: { groupId: string; title: string; visibility: string; category?: string; currentMemberCount?: number; capacity?: number };
  onClose: () => void;
  /** @deprecated join codes were removed — private groups use leader approval */
  onJoin?: (joinCode: string) => Promise<void>;
  onRequest: (message: string) => Promise<void>;
  isLoading: boolean;
  existingRequest?: MyRequestsResponse | null;
}

export default function JoinGroupModal({
  group, onClose, onRequest, isLoading, existingRequest,
}: JoinGroupModalProps) {
  const [error, setError] = useState('');
  const [requested, setRequested] = useState(false);
  const [requestMessage, setRequestMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const busy = submitting || isLoading;
  const isPending = existingRequest?.status === 'pending';
  const isRejected = existingRequest?.status === 'rejected';
  const showForm = !requested && !isPending;

  const handleRequest = async () => {
    if (busy) return;
    setError('');
    setSubmitting(true);
    try {
      await onRequest(requestMessage.trim());
      setRequested(true);
    } catch (err: any) {
      setError(err?.message || 'Failed to send request');
    } finally {
      setSubmitting(false);
    }
  };

  // Escape closes (unless sending)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  // Lock page scroll while open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  if (typeof document === 'undefined') return null;

  const memberCount = group.currentMemberCount;

  return createPortal(
    <div
      className="fixed inset-0 z-[200] flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={() => !busy && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Request to join private group"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-[#e6ddd3] bg-white shadow-2xl sm:max-w-md sm:rounded-3xl"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {/* Mobile drag handle */}
        <div className="mx-auto mt-2.5 h-1 w-10 flex-shrink-0 rounded-full bg-[#e0d8cf] sm:hidden" />

        {/* Header */}
        <div className="relative flex-shrink-0 border-b border-[#efe7de] bg-gradient-to-br from-[#fbf7f2] via-[#f6ede5] to-[#f1e6da] px-5 pb-4 pt-4 sm:pt-5">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close"
            className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-lg text-[#6b5847] transition hover:bg-[#e4d9cd] disabled:opacity-50"
          >
            <X size={18} />
          </button>

          <div className="flex items-center gap-3 pr-8">
            <div className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#8b7355] to-[#4a3728] text-white shadow-sm">
              <Lock size={20} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#8b7355]">Private group</p>
              <h2 className="truncate text-lg font-bold leading-tight text-[#3a2a1e]">{group.title}</h2>
            </div>
          </div>

          {(group.category || memberCount != null) && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {group.category && (
                <span className="inline-flex items-center gap-1 rounded-md border border-[#e0d6cb] bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-[#4a3728]">
                  <Tag size={11} className="text-[#8b7355]" />
                  {group.category}
                </span>
              )}
              {memberCount != null && (
                <span className="inline-flex items-center gap-1 rounded-md border border-[#e0d6cb] bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-[#4a3728]">
                  <Users size={11} className="text-[#8b7355]" />
                  {memberCount}{group.capacity ? `/${group.capacity}` : ''} members
                </span>
              )}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {requested ? (
            /* Just sent */
            <div className="flex flex-col items-center py-4 text-center">
              <div className="mb-3 grid h-14 w-14 place-items-center rounded-full bg-emerald-50">
                <CheckCircle2 className="h-8 w-8 text-emerald-600" />
              </div>
              <h3 className="text-base font-bold text-[#3a2a1e]">Request sent!</h3>
              <p className="mt-1 max-w-xs text-sm text-[#6b5847]">
                The group leader will review your request. You can track it in My Groups → Requested.
              </p>
            </div>
          ) : isPending ? (
            /* Already requested */
            <div className="flex flex-col items-center py-2 text-center">
              <div className="mb-3 grid h-14 w-14 place-items-center rounded-full bg-amber-50">
                <Clock className="h-7 w-7 text-amber-600" />
              </div>
              <h3 className="text-base font-bold text-[#3a2a1e]">Request already sent</h3>
              <p className="mt-1 max-w-xs text-sm text-[#6b5847]">
                Your request is pending. The group leader will review it soon.
              </p>
              {existingRequest?.message?.trim() && (
                <div className="mt-4 w-full rounded-xl border border-[#e6ddd3] bg-[#faf7f4] px-4 py-3 text-left">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-[#8b7355]">Your message</p>
                  <p className="mt-1 text-sm italic text-[#6b5847]">&ldquo;{existingRequest.message.trim()}&rdquo;</p>
                </div>
              )}
              <p className="mt-3 text-xs text-[#9c8777]">
                Sent on {new Date(existingRequest!.createdAt).toLocaleDateString()}
              </p>
            </div>
          ) : (
            /* Fresh request, or re-request after a rejection */
            <>
              {isRejected && (
                <div className="mb-4 flex gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3">
                  <AlertCircle size={16} className="mt-0.5 flex-shrink-0 text-red-500" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-red-600">Previous request was rejected</p>
                    {existingRequest?.rejectionReason && (
                      <p className="mt-0.5 break-words text-xs text-red-500">
                        Reason: {existingRequest.rejectionReason}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <p className="text-sm leading-relaxed text-[#6b5847]">
                {isRejected
                  ? 'You can send a new request with a different message.'
                  : 'This group needs approval to join. Send a request and the group leader will review it.'}
              </p>

              <label htmlFor="join-message" className="mb-1.5 mt-4 block text-xs font-semibold text-[#4a3728]">
                Message to the leader <span className="font-normal text-[#9c8777]">(optional)</span>
              </label>
              <textarea
                id="join-message"
                value={requestMessage}
                onChange={(e) => { setRequestMessage(e.target.value.slice(0, MAX_LEN)); if (error) setError(''); }}
                disabled={busy}
                rows={4}
                maxLength={MAX_LEN}
                placeholder="Tell them a bit about yourself and why you'd like to join…"
                className="w-full resize-none rounded-xl border border-[#e6ddd3] bg-[#faf7f4] px-3.5 py-3 text-sm text-[#3a2a1e] outline-none transition placeholder:text-[#9c8777] focus:border-[#8b7355] focus:bg-white focus:ring-2 focus:ring-[#8b7355]/15 disabled:opacity-60"
              />
              <div className="mt-1.5 flex items-center justify-between gap-3 text-[11px]">
                <span className="text-red-600">{error}</span>
                <span className="flex-shrink-0 tabular-nums text-[#9c8777]">{requestMessage.length}/{MAX_LEN}</span>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-shrink-0 flex-col-reverse gap-2 border-t border-[#efe7de] bg-[#fdfaf7] px-5 py-4 sm:flex-row sm:justify-end">
          {showForm ? (
            <>
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="w-full rounded-xl px-5 py-2.5 text-sm font-semibold text-[#4a3728] transition hover:bg-[#f6ede8] disabled:opacity-50 sm:w-auto"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRequest}
                disabled={busy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#4a3728] to-[#6b4e3d] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-[#3a2a1e] hover:to-[#4a3728] active:scale-[0.99] disabled:opacity-60 sm:w-auto"
              >
                {busy ? (
                  <><Loader2 size={15} className="animate-spin" /> Sending…</>
                ) : (
                  <><Send size={15} /> {isRejected ? 'Send new request' : 'Send request'}</>
                )}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl bg-[#4a3728] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3a2a1e] sm:w-auto"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}