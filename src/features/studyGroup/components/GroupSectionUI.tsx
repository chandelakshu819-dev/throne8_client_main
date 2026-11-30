import React from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

/** One grid for every section on the groups home page. */
export const GROUP_GRID =
  "mx-auto grid w-full max-w-7xl grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

/** Primary button used inside every group card. */
export const GROUP_BTN =
  "w-full rounded-lg py-2 text-sm font-semibold shadow-sm transition-colors";
export const GROUP_BTN_PRIMARY = `${GROUP_BTN} bg-[#4a3728] text-white hover:bg-[#3a2a1e]`;
export const GROUP_BTN_DISABLED = `${GROUP_BTN} cursor-not-allowed bg-gray-200 text-gray-400`;

/** Same heading block for every section (icon, title, subtitle, accent line). */
export const SectionHeader: React.FC<{
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
}> = ({ title, subtitle, icon }) => (
  <div className="mb-3.5 text-center sm:mb-4">
    {icon && (
      <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-[#4a3728] text-white shadow-sm">
        {icon}
      </div>
    )}
    <h2 className="text-xl font-bold tracking-tight text-[#4a3728] sm:text-2xl lg:text-[1.75rem]">
      {title}
    </h2>
    {subtitle && (
      <p className="mt-1 text-xs text-[#6b5847] sm:text-sm">{subtitle}</p>
    )}
    <div className="mx-auto mt-2.5 h-0.5 w-10 rounded-full bg-gradient-to-r from-[#4a3728] via-[#8b6f47] to-[#d4a574]" />
  </div>
);

/** Same card frame for every group card. */
export const CardShell: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <div className="flex h-full flex-col overflow-hidden rounded-xl border border-[#e0d8cf] bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#d4a574] hover:shadow-md">
    <div className="h-1 bg-gradient-to-r from-[#4a3728] via-[#8b6f47] to-[#d4a574]" />
    <div className="flex flex-1 flex-col p-4">{children}</div>
  </div>
);

/** Same Show More / Show Less button for every section. */
export const ShowMoreButton: React.FC<{
  expanded: boolean;
  onClick: () => void;
}> = ({ expanded, onClick }) => (
  <div className="mt-4 flex justify-center">
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 rounded-xl border border-[#d4c4b5] bg-white/80 px-5 py-2 text-xs font-semibold text-[#4a3728] shadow-xs transition-colors hover:bg-white sm:text-sm"
    >
      {expanded ? (
        <>
          Show Less <ChevronUp size={16} />
        </>
      ) : (
        <>
          Show More <ChevronDown size={16} />
        </>
      )}
    </button>
  </div>
);
