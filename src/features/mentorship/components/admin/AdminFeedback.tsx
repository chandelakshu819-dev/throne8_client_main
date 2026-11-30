"use client";

// Admin panel ke liye confirm dialog aur success / error toast.
import { useEffect } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

export interface AdminToastState {
  type: "success" | "error";
  message: string;
}

export function AdminToast({ toast, onClose }: { toast: AdminToastState | null; onClose: () => void }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onClose, toast.type === "error" ? 8000 : 4000);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;
  const success = toast.type === "success";

  return (
    <div
      role={success ? "status" : "alert"}
      className="fixed bottom-5 right-5 z-[300] flex items-start gap-2.5 max-w-sm bg-white rounded-xl border border-[#ece4db] shadow-2xl p-4"
    >
      {success ? (
        <CheckCircle2 className="w-5 h-5 shrink-0 text-green-700" />
      ) : (
        <AlertCircle className="w-5 h-5 shrink-0 text-red-600" />
      )}
      <p className="text-sm font-medium text-[#4a3728] break-words min-w-0">{toast.message}</p>
      <button type="button" onClick={onClose} aria-label="Close" className="text-[#8a7a6a] hover:text-[#4a3728]">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function AdminConfirmDialog({
  open,
  message,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[200] bg-black/40 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="bg-white rounded-2xl max-w-sm w-full border border-[#ece4db] shadow-2xl p-6"
      >
        <p className="text-sm font-semibold text-[#4a3728] leading-relaxed">{message}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-xs font-semibold border border-[#e0d8cf] bg-[#fbf7f3] text-[#4a3728] hover:bg-[#f3ece4]"
          >
            Cancel
          </button>
          <button
            type="button"
            autoFocus
            onClick={onConfirm}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#4a3728] text-white hover:bg-[#38291e]"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
}
