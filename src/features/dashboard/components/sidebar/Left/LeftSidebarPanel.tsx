// src/features/dashboard/components/sidebar/Left/LeftSidebarPanel.tsx
'use client';
import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import ProfileCard from './ProfileCard';
// import CompanyCard from './CompanyCard';
// import MyGroups from './MyGroups';

interface LeftSidebarPanelProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserId?: string;
  isDarkMode: boolean;
}

const LeftSidebarPanel: React.FC<LeftSidebarPanelProps> = ({
  isOpen,
  onClose,
  currentUserId,
  isDarkMode,
}) => {
  // Close on Escape and stop the page behind from scrolling while the panel is open
  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onClose]);

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Slide panel: 85% width on mobile, slides in from the left, sits below the 64px top nav */}
      <aside
        aria-label="Profile panel"
        aria-hidden={!isOpen}
        className={`fixed left-0 top-16 z-50 h-[calc(100dvh-64px)] w-[85%] overflow-y-auto bg-[#e0d8cf] shadow-2xl transition-transform duration-300 ease-in-out lg:hidden ${
          isOpen ? 'translate-x-0' : '-translate-x-full pointer-events-none'
        }`}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#d9d1c8] bg-[#e0d8cf] p-4">
          <h2 className="text-lg font-semibold text-[#4a3728]">Profile</h2>
          <button
            onClick={onClose}
            aria-label="Close profile panel"
            className="rounded-lg p-2 text-[#4a3728] transition-colors duration-300 hover:bg-[#f6ede8]"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-6 p-4">
          <ProfileCard currentUserId={currentUserId || ''} isDarkMode={isDarkMode} />
          {/* <CompanyCard isDarkMode={isDarkMode} />
          <MyGroups isDarkMode={isDarkMode} /> */}
        </div>
      </aside>
    </>
  );
};

export default LeftSidebarPanel;