"use client";

import { useCallback, useEffect, useMemo, useState, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  Trash2,
  UserPlus,
  UserCheck,
  UserX,
  Video,
  BellRing,
  type LucideIcon,
} from "lucide-react";

import StudyGroupNotificationService, {
  StudyNotification,
} from "@/lib/api/studyGroupNotification.service";
import StudyGroupService from "@/lib/api/studyGroup.service";

// Short-lived cache so switching away and back to Notifications is instant
const NOTIF_CACHE_TTL_MS = 20_000;
const notifCache = new Map<
  "all" | "unread",
  { items: StudyNotification[]; unread: number; at: number }
>();
let liveRoomsCache: { map: Record<string, string>; at: number } | null = null;

const invalidateNotifCache = () => {
  notifCache.clear();
};

// Icon + circle colors per notification type
const TYPE_STYLE: Record<string, { Icon: LucideIcon; wrap: string }> = {
  join_request_received: { Icon: UserPlus, wrap: "bg-[#f3ece4] text-[#8b7355]" },
  join_request_approved: { Icon: UserCheck, wrap: "bg-green-50 text-green-600" },
  join_request_rejected: { Icon: UserX, wrap: "bg-red-50 text-red-500" },
  live_room_started: { Icon: Video, wrap: "bg-red-50 text-red-500" },
  member_reminder: { Icon: BellRing, wrap: "bg-[#f3ece4] text-[#8b7355]" },
};
const DEFAULT_STYLE = { Icon: Bell, wrap: "bg-[#f3ece4] text-[#8b7355]" };

const timeAgo = (iso: string): string => {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return new Date(iso).toLocaleDateString();
};

// Groups notifications under Today / Yesterday / Earlier (keeps the original order)
const groupByDay = (list: StudyNotification[]) => {
  const startToday = new Date();
  startToday.setHours(0, 0, 0, 0);
  const startYesterday = startToday.getTime() - 24 * 60 * 60 * 1000;

  const today: StudyNotification[] = [];
  const yesterday: StudyNotification[] = [];
  const earlier: StudyNotification[] = [];

  list.forEach((n) => {
    const t = new Date(n.createdAt).getTime();
    if (Number.isNaN(t) || t < startYesterday) earlier.push(n);
    else if (t >= startToday.getTime()) today.push(n);
    else yesterday.push(n);
  });

  return [
    { label: "Today", items: today },
    { label: "Yesterday", items: yesterday },
    { label: "Earlier", items: earlier },
  ].filter((g) => g.items.length > 0);
};

export default function StudyNotificationsPage() {
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const initialCached = notifCache.get("all");
  const [items, setItems] = useState<StudyNotification[]>(initialCached?.items ?? []);
  const [unread, setUnread] = useState(initialCached?.unread ?? 0);
  const [loading, setLoading] = useState(!initialCached);
  const [error, setError] = useState("");
  // roomId -> groupId of live rooms that are running right now
  const [liveRooms, setLiveRooms] = useState<Record<string, string>>(liveRoomsCache?.map ?? {});

  const groups = useMemo(() => groupByDay(items), [items]);

  const refreshLive = useCallback(async (force = false) => {
    if (typeof document !== "undefined" && document.hidden && !force) return;
    if (!force && liveRoomsCache && Date.now() - liveRoomsCache.at < 15_000) {
      setLiveRooms(liveRoomsCache.map);
      return;
    }
    try {
      const rooms = await StudyGroupService.getMyActiveLiveRooms();
      const map: Record<string, string> = {};
      rooms.forEach((r: any) => {
        if (r?.roomId) map[String(r.roomId)] = String(r.groupId);
      });
      liveRoomsCache = { map, at: Date.now() };
      setLiveRooms(map);
    } catch {
      // keep existing live rooms map
    }
  }, []);

  useEffect(() => {
    void refreshLive();
    const t = setInterval(() => void refreshLive(true), 15_000);
    return () => clearInterval(t);
  }, [refreshLive]);

  const handleJoinLive = (e: MouseEvent, n: StudyNotification, groupId: string) => {
    e.stopPropagation();
    if (!n.isRead) {
      setItems((prev) => prev.map((x) => (x.notificationId === n.notificationId ? { ...x, isRead: true } : x)));
      setUnread((c) => Math.max(c - 1, 0));
      invalidateNotifCache();
      StudyGroupNotificationService.markAsRead(n.notificationId).catch(() => {});
    }
    // joinLive=1: the group page joins the live room by itself
    router.push(`/study/my-groups/${groupId}?joinLive=1`);
  };

  useEffect(() => {
    const cached = notifCache.get(filter);
    if (cached && Date.now() - cached.at < NOTIF_CACHE_TTL_MS) {
      setItems(cached.items);
      setUnread(cached.unread);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    // Show cached items while refreshing in background if available, otherwise show skeleton
    if (!cached) {
      setLoading(true);
    } else {
      setItems(cached.items);
      setUnread(cached.unread);
    }
    setError("");

    StudyGroupNotificationService.getAll(
      {
        limit: 50,
        ...(filter === "unread" ? { isRead: false } : {}),
      },
      { signal: controller.signal }
    )
      .then((res) => {
        if (controller.signal.aborted) return;
        setItems(res.notifications);
        setUnread(res.unreadCount);
        notifCache.set(filter, {
          items: res.notifications,
          unread: res.unreadCount,
          at: Date.now(),
        });
      })
      .catch((e: any) => {
        if (controller.signal.aborted) return;
        setError(e?.message || "Failed to load notifications");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [filter]);

  const handleOpen = async (n: StudyNotification) => {
    if (!n.isRead) {
      setItems((prev) => prev.map((x) => (x.notificationId === n.notificationId ? { ...x, isRead: true } : x)));
      setUnread((c) => Math.max(c - 1, 0));
      invalidateNotifCache();
      StudyGroupNotificationService.markAsRead(n.notificationId).catch(() => {});
    }
    if (n.link) router.push(n.link);
  };

  const handleMarkAll = async () => {
    try {
      await StudyGroupNotificationService.markAllAsRead();
      setItems((prev) => prev.map((x) => ({ ...x, isRead: true })));
      setUnread(0);
      invalidateNotifCache();
    } catch (e: any) {
      setError(e?.message || "Failed to mark all as read");
    }
  };

  const handleDelete = async (n: StudyNotification) => {
    try {
      await StudyGroupNotificationService.remove(n.notificationId);
      setItems((prev) => prev.filter((x) => x.notificationId !== n.notificationId));
      if (!n.isRead) setUnread((c) => Math.max(c - 1, 0));
      invalidateNotifCache();
    } catch (e: any) {
      setError(e?.message || "Failed to delete notification");
    }
  };

  return (
    // 65px = top nav height (same as the timer page)
    <div className="min-h-[calc(100dvh-65px)] bg-gradient-to-br from-[#faf6f1] via-[#f6ede8] to-[#efe3d9]">
      <div className="mx-auto w-full max-w-3xl px-3 py-4 sm:px-6 sm:py-6">
        {/* Header card */}
        <header className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-[#ece3da] bg-white p-4 shadow-[0_8px_32px_-12px_rgba(74,55,40,0.2)] sm:p-5">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <div className="relative grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#4a3728] to-[#6b4e3d] sm:h-12 sm:w-12">
              <Bell className="h-5 w-5 text-white sm:h-6 sm:w-6" />
              {unread > 0 && (
                <span className="absolute -right-2 -top-2 grid h-5 min-w-[20px] place-items-center rounded-full border-2 border-white bg-red-500 px-1 text-[10px] font-bold text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold text-[#4a3728] sm:text-2xl">Notifications</h1>
              <p className="truncate text-xs text-[#8b7355] sm:text-sm">
                {unread > 0 ? `${unread} unread` : "You're all caught up"}
              </p>
            </div>
          </div>

          <button
            onClick={handleMarkAll}
            disabled={unread === 0}
            aria-label="Mark all as read"
            className="flex shrink-0 items-center gap-1.5 rounded-xl border border-[#d4c4b5] bg-white px-3 py-2 text-sm font-semibold text-[#4a3728] transition hover:bg-[#f6ede8] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white"
          >
            <CheckCheck size={16} />
            <span className="hidden sm:inline">Mark all as read</span>
          </button>
        </header>

        {/* Tabs */}
        <div role="tablist" className="mb-4 grid w-full grid-cols-2 gap-1 rounded-xl bg-[#f6ede8] p-1 sm:w-64">
          {(["all", "unread"] as const).map((f) => {
            const selected = filter === f;
            return (
              <button
                key={f}
                role="tab"
                aria-selected={selected}
                onClick={() => setFilter(f)}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-sm font-bold capitalize transition ${
                  selected
                    ? "bg-gradient-to-r from-[#4a3728] to-[#6b4e3d] text-white shadow-sm"
                    : "text-[#4a3728] hover:bg-white/70"
                }`}
              >
                {f}
                {f === "unread" && unread > 0 && (
                  <span
                    className={`rounded-full px-1.5 text-[10px] font-bold ${
                      selected ? "bg-white/25 text-white" : "bg-red-500 text-white"
                    }`}
                  >
                    {unread}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {error && (
          <p role="alert" className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        {loading && items.length === 0 ? (
          <ul className="animate-pulse space-y-2.5" aria-label="Loading notifications">
            {[0, 1, 2, 3, 4].map((i) => (
              <li
                key={i}
                className="flex items-start gap-3 rounded-2xl border border-[#ece3da] bg-white p-3.5 sm:p-4"
              >
                <div className="h-10 w-10 shrink-0 rounded-full bg-[#e0d8cf]" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-2/5 rounded bg-[#e0d8cf]" />
                  <div className="h-3 w-4/5 rounded bg-[#e8e0d7]" />
                  <div className="h-3 w-16 rounded bg-[#e8e0d7]" />
                </div>
              </li>
            ))}
          </ul>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-[#ece3da] bg-white px-4 py-16 text-center shadow-sm">
            <div className="mb-4 grid h-16 w-16 place-items-center rounded-full bg-[#f3ece4]">
              <Bell className="h-8 w-8 text-[#8b7355]" />
            </div>
            <h2 className="text-lg font-bold text-[#4a3728]">
              {filter === "unread" ? "You're all caught up" : "No notifications yet"}
            </h2>
            <p className="mt-1 max-w-xs text-sm text-[#8b7355]">
              {filter === "unread"
                ? "You have no unread notifications right now."
                : "Join requests, reminders and live session alerts from your study groups will show up here."}
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {groups.map((group) => (
              <section key={group.label}>
                <h2 className="mb-2 pl-1 text-[11px] font-bold uppercase tracking-wider text-[#8b7355]">
                  {group.label}
                </h2>
                <ul className="space-y-2.5">
                  {group.items.map((n) => {
                    const { Icon, wrap } = TYPE_STYLE[n.type] ?? DEFAULT_STYLE;
                    return (
                      <li
                        key={n.notificationId}
                        onClick={() => handleOpen(n)}
                        className={`group flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-all hover:-translate-y-0.5 hover:shadow-md motion-reduce:transform-none sm:gap-4 sm:p-4 ${
                          n.isRead
                            ? "border-[#ece3da] bg-white"
                            : "border-[#d4a574] border-l-4 border-l-[#8b6f47] bg-[#fbf6f0]"
                        }`}
                      >
                        <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${wrap}`}>
                          <Icon size={18} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start gap-2">
                            <p
                              className={`text-sm leading-snug text-[#4a3728] sm:text-base ${
                                n.isRead ? "font-semibold" : "font-bold"
                              }`}
                            >
                              {n.title}
                            </p>
                            {!n.isRead && (
                              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#6b4e3d]" aria-label="Unread" />
                            )}
                          </div>
                          <p className="mt-0.5 break-words text-sm leading-relaxed text-[#6b5847]">{n.message}</p>
                          <p className="mt-1.5 text-xs font-medium text-[#a89080]">{timeAgo(n.createdAt)}</p>

                          {(n.type === "live_room_started" || n.type === "member_reminder") &&
                            n.data?.roomId &&
                            (liveRooms[String(n.data.roomId)] ? (
                              <button
                                onClick={(e) => handleJoinLive(e, n, liveRooms[String(n.data!.roomId)])}
                                className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#4a3728] to-[#6b4e3d] px-4 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:from-[#6b4e3d] hover:to-[#8b6f47]"
                              >
                                <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-red-500" />
                                Join live now
                              </button>
                            ) : (
                              <span className="mt-2.5 inline-block rounded-full bg-[#f0e8df] px-3 py-1 text-xs font-semibold text-[#8b7355]">
                                Session ended
                              </span>
                            ))}
                        </div>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(n);
                          }}
                          className="shrink-0 rounded-lg p-2 text-[#a89080] transition hover:bg-red-50 hover:text-red-500 focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                          aria-label="Delete notification"
                        >
                          <Trash2 size={16} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}