"use client";

import { BellRing, Loader2, Send } from "lucide-react";

export interface SessionLinkInfo {
  state: "upcoming" | "link_sent" | "pending" | "completed" | "cancelled" | "none";
  meetingLink: string | null;
  linkSentAt: string | null;
  reminderSentAt: string | null;
}

export type SessionAction = "send-link" | "remind";

interface Props {
  linkInfo?: SessionLinkInfo;
  busyAction?: SessionAction;
  disabled?: boolean;
  onAction: (action: SessionAction) => void;
}

const formatWhen = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default function SessionNotifyActions({ linkInfo, busyAction, disabled, onAction }: Props) {
  if (linkInfo?.state !== "upcoming" && linkInfo?.state !== "link_sent") {
    return (
      <span
        className="px-2 text-[#8a7a6a]"
        title={linkInfo?.state === "pending" ? "The mentor has not confirmed this booking yet" : undefined}
      >
        —
      </span>
    );
  }

  const sent = linkInfo.state === "link_sent";
  const isDisabled = disabled || Boolean(busyAction);

  return (
    <>
      <button
        type="button"
        onClick={() => onAction("send-link")}
        disabled={isDisabled}
        title={linkInfo.linkSentAt ? `Link sent: ${formatWhen(linkInfo.linkSentAt)}` : undefined}
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors disabled:opacity-50 ${
          sent
            ? "border-[#e0d8cf] text-[#4a3728] hover:bg-[#fbf7f3]"
            : "border-[#4a3728] bg-[#4a3728] text-white hover:bg-[#38291e]"
        }`}
      >
        {busyAction === "send-link" ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
        <span>{sent ? "Resend" : "Send link"}</span>
      </button>
      <button
        type="button"
        onClick={() => onAction("remind")}
        disabled={isDisabled}
        title={linkInfo.reminderSentAt ? `Last reminder: ${formatWhen(linkInfo.reminderSentAt)}` : undefined}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border border-[#e0d8cf] bg-[#f3ece4] text-[#4a3728] hover:bg-[#ece4db] disabled:opacity-50 transition-colors"
      >
        {busyAction === "remind" ? <Loader2 className="w-3 h-3 animate-spin" /> : <BellRing className="w-3 h-3" />}
        <span>Remind</span>
      </button>
    </>
  );
}
