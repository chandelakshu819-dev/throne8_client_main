"use client";

// Admin > Notifications: email template text aur automatic reminder timing.
import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import AdminService, { SessionNotificationSettings } from "@/lib/api/admin.service";
import { AdminToast, AdminToastState } from "./AdminFeedback";

type TemplateKey = "link" | "reminder";
type ReminderKey = "firstReminder" | "finalReminder";

const TEMPLATE_LABELS: Record<TemplateKey, string> = {
  link: "Session link email",
  reminder: "Reminder email",
};

const REMINDERS: { key: ReminderKey; label: string; unit: string; factor: number; min: number; max: number }[] = [
  { key: "firstReminder", label: "First reminder", unit: "hours before", factor: 60, min: 1, max: 168 },
  { key: "finalReminder", label: "Final reminder", unit: "minutes before", factor: 1, min: 5, max: 55 },
];

const inputClass =
  "w-full text-sm px-3 py-2 rounded-lg border border-[#e0d8cf] bg-[#fbf7f3] text-[#4a3728] focus:outline-none focus:border-[#4a3728]";

export default function NotificationSettingsView() {
  const [settings, setSettings] = useState<SessionNotificationSettings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<AdminToastState | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const load = useCallback(async () => {
    setError(null);
    try {
      setSettings(await AdminService.getNotificationSettings());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load settings.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (!settings) {
    return error ? (
      <div className="p-3 rounded-lg text-sm bg-red-50 text-red-800 border border-red-200 flex justify-between gap-3">
        <span>{error}</span>
        <button type="button" onClick={() => void load()} className="font-semibold underline">
          Retry
        </button>
      </div>
    ) : (
      <div className="flex justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-[#7a5c3e]" />
      </div>
    );
  }

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      setSettings(await AdminService.updateNotificationSettings(settings));
      setToast({ type: "success", message: "Settings saved" });
    } catch (err: unknown) {
      setToast({ type: "error", message: err instanceof Error ? err.message : "Save failed." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-5 max-w-3xl">
      <section className="bg-white rounded-2xl border border-[#ece4db] p-5 space-y-4">
        <h2 className="text-sm font-bold text-[#4a3728]">Automatic reminder timing</h2>
        {REMINDERS.map(({ key, label, unit, factor, min, max }) => (
          <div key={key} className="flex flex-wrap items-center gap-3 text-sm text-[#4a3728]">
            <label className="flex items-center gap-2 w-40 font-semibold">
              <input
                type="checkbox"
                className="accent-[#4a3728]"
                checked={settings[key].enabled}
                onChange={(e) =>
                  setSettings({ ...settings, [key]: { ...settings[key], enabled: e.target.checked } })
                }
              />
              {label}
            </label>
            <input
              type="number"
              required
              step="any"
              min={min}
              max={max}
              aria-label={`${label} (${unit})`}
              className={`${inputClass} !w-28`}
              value={settings[key].minutesBefore ? settings[key].minutesBefore / factor : ""}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  [key]: { ...settings[key], minutesBefore: Math.round(Number(e.target.value) * factor) },
                })
              }
            />
            <span className="text-[#8a7a6a]">{unit}</span>
          </div>
        ))}
      </section>

      {(Object.keys(TEMPLATE_LABELS) as TemplateKey[]).map((key) => (
        <section key={key} className="bg-white rounded-2xl border border-[#ece4db] p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#4a3728]">{TEMPLATE_LABELS[key]}</h2>
          {(["subject", "heading", "message"] as const).map((field) => {
            const props = {
              required: true,
              maxLength: field === "message" ? 1000 : 200,
              className: inputClass,
              value: settings.templates[key][field],
              onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
                setSettings({
                  ...settings,
                  templates: {
                    ...settings.templates,
                    [key]: { ...settings.templates[key], [field]: e.target.value },
                  },
                }),
            };
            return (
              <label key={field} className="block text-xs font-semibold capitalize text-[#7a5c3e] space-y-1">
                <span>{field}</span>
                {field === "message" ? <textarea rows={3} {...props} /> : <input type="text" {...props} />}
              </label>
            );
          })}
        </section>
      ))}

      <p className="text-xs text-[#8a7a6a]">
        Placeholders: {"{date} {time} {title} {recipientName} {mentorName} {menteeName}"}. Session details, &quot;Join
        session&quot; button and the Throne8 footer are added to every email automatically.
      </p>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#4a3728] text-white hover:bg-[#38291e] disabled:opacity-60"
      >
        {saving && <Loader2 className="w-4 h-4 animate-spin" />}
        Save settings
      </button>
      <AdminToast toast={toast} onClose={closeToast} />
    </form>
  );
}
