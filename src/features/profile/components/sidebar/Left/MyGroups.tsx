import React from 'react';
import { Users, Target, TrendingUp, Award, Clock, Send, Globe, Lock, VideoOff } from 'lucide-react';

interface RequestedGroup {
  id: string;
  name: string;
  description: string;
  category: string;
  isPrivate: boolean;
  cameraOff?: boolean;
  memberCount: number;
  maxMembers: number;
  dailyGoalHours?: number;
  requestedAt: string;
}

interface Props {
  group: RequestedGroup;
  isDarkMode?: boolean;
  onCancel: (id: string) => void;
}

const Chip: React.FC<{ icon?: React.ReactNode; label: string; isDarkMode?: boolean }> = ({ icon, label, isDarkMode }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
      isDarkMode ? 'bg-slate-800 border-slate-600 text-slate-200' : 'bg-white border-[#4a3728]/20 text-[#4a3728]'
    }`}
  >
    {icon}
    {label}
  </span>
);

const Stat: React.FC<{ icon: React.ReactNode; value: string; label: string; isDarkMode?: boolean }> = ({
  icon, value, label, isDarkMode,
}) => (
  <div
    className={`flex flex-col items-center justify-center rounded-lg border py-2 ${
      isDarkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-white/70 border-[#4a3728]/10'
    }`}
  >
    <div className={`flex items-center gap-1 text-sm font-bold ${isDarkMode ? 'text-white' : 'text-[#4a3728]'}`}>
      {icon}
      {value}
    </div>
    <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-[#4a3728]/60'}`}>{label}</span>
  </div>
);

const RequestedGroupCard: React.FC<Props> = ({ group, isDarkMode, onCancel }) => {
  const muted = isDarkMode ? 'text-slate-400' : 'text-[#4a3728]/60';
  const text = isDarkMode ? 'text-white' : 'text-[#4a3728]';

  return (
    <div
      className={`overflow-hidden rounded-2xl border transition-all duration-300 hover:shadow-lg ${
        isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-[#4a3728]/15'
      }`}
    >
      {/* Header */}
      <div
        className={`px-5 pt-4 pb-4 ${
          isDarkMode ? 'bg-slate-800/60' : 'bg-gradient-to-b from-[#f6ede8] to-[#efe3da]'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <h3 className={`text-lg font-bold ${text}`}>{group.name}</h3>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
            <Clock size={10} /> Pending approval
          </span>
        </div>
        <p className={`mt-1 line-clamp-2 text-sm ${muted}`}>{group.description}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Chip label={group.category} isDarkMode={isDarkMode} />
          <Chip
            isDarkMode={isDarkMode}
            icon={group.isPrivate ? <Lock size={11} /> : <Globe size={11} />}
            label={group.isPrivate ? 'Private' : 'Public'}
          />
          {group.cameraOff && <Chip isDarkMode={isDarkMode} icon={<VideoOff size={11} />} label="Camera Off" />}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3 px-5 py-4">
        <Stat isDarkMode={isDarkMode} icon={<Users size={14} />} value={`${group.memberCount}/${group.maxMembers}`} label="Members" />
        <Stat isDarkMode={isDarkMode} icon={<Target size={14} />} value={group.dailyGoalHours ? `${group.dailyGoalHours}h` : '—'} label="Daily Goal" />
        <Stat isDarkMode={isDarkMode} icon={<TrendingUp size={14} />} value="—" label="Streak" />
        <Stat isDarkMode={isDarkMode} icon={<Award size={14} />} value="—" label="Rank" />
      </div>

      {/* Progress (locked until approved) */}
      <div className={`space-y-3 border-t px-5 py-4 opacity-50 ${isDarkMode ? 'border-slate-700' : 'border-[#4a3728]/10'}`}>
        {['Study Time', 'Attendance'].map((label) => (
          <div key={label}>
            <div className={`flex justify-between text-xs font-semibold ${text}`}>
              <span>{label}</span>
              <span>—</span>
            </div>
            <div className={`mt-1 h-1.5 w-full rounded-full ${isDarkMode ? 'bg-slate-700' : 'bg-[#4a3728]/10'}`} />
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className={`flex items-center justify-between border-t px-5 py-3 ${isDarkMode ? 'border-slate-700' : 'border-[#4a3728]/10'}`}>
        <div className={`flex items-center gap-1.5 text-xs ${muted}`}>
          <Send size={12} />
          Requested on {new Date(group.requestedAt).toLocaleDateString()}
        </div>
        <button
          onClick={() => onCancel(group.id)}
          className="rounded-full border border-red-200 px-4 py-1.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
        >
          Cancel request
        </button>
      </div>
    </div>
  );
};

export default RequestedGroupCard;