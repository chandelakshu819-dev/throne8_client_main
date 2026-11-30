import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { usePublicGroupStats, formatStat } from '@/features/studyGroup/hooks/usePublicGroupStats';
import { useAppDispatch, useAppSelector } from '@/core/store/store.hooks';
import { setBrowseSearchQuery as setSearchQuery, selectBrowseSearchQuery as selectSearchQuery } from '@/hooks/studyGroup/features/groups/groupsSlice';

const SearchDropdown = dynamic(() => import('@/features/study-group/components/study/dropdown'), { ssr: false });
const FilterModal = dynamic(() => import('@/features/study-group/modals/FilterModal'), { ssr: false });

const GroupHeader = () => {
  const dispatch = useAppDispatch();
  const searchQuery = useAppSelector(selectSearchQuery);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  // Real numbers from the server; null while loading or if the request failed
  const stats = usePublicGroupStats();

  return (
    <div className="relative overflow-visible py-3 sm:py-4 lg:py-6">
      <section className="w-full relative">
        <div className="backdrop-blur-2xl bg-white/40 border-2 border-white/60 rounded-3xl shadow-xs overflow-visible">
          <div className="flex flex-col items-center justify-center px-5 sm:px-8 lg:px-10 py-6 sm:py-8 lg:py-10 relative">

            {/* Soft background blobs (smaller) */}
            <div className="absolute top-4 left-8 w-36 h-36 bg-gradient-to-br from-[#8b7355]/25 to-[#6b5847]/15 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-6 right-10 w-44 h-44 bg-gradient-to-tl from-[#6b5847]/20 to-[#8b7355]/20 rounded-full blur-3xl pointer-events-none" />

            <div className="flex flex-col gap-5 max-w-4xl mx-auto text-center z-[100] w-full">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 backdrop-blur-xl bg-gradient-to-r from-[#8b7355]/20 to-[#6b5847]/20 px-4 py-2 rounded-full border border-white/40 shadow-sm">
                  <span className="text-xl">🎓</span>
                  <span className="text-[#4a3728] font-bold text-sm sm:text-base">Discover & Learn Together</span>
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#4a3728] leading-tight">
                  Find Your{' '}
                  <span className="block sm:inline bg-gradient-to-r from-[#6b5847] via-[#8b7355] to-[#6b5847] bg-clip-text text-transparent">
                    Study Group
                  </span>
                </h1>

                <p className="mx-auto max-w-2xl text-base sm:text-lg text-[#6b5847] font-medium leading-relaxed">
                  Connect with passionate learners, collaborate on projects, and reach your academic goals together.
                </p>
              </div>

              {/* Search — controlled by Redux */}
              <div className="flex flex-col sm:flex-row justify-center gap-3 relative w-full max-w-2xl mx-auto" style={{ zIndex: 100 }}>
                <div className="flex-1 relative group">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      dispatch(setSearchQuery(e.target.value));
                      setIsDropdownOpen(true);
                    }}
                    onFocus={() => setIsDropdownOpen(true)}
                    placeholder="Search by topic, university, subject..."
                    className="w-full pl-5 pr-11 py-3.5 text-left rounded-2xl backdrop-blur-xl bg-white text-[#1a0f0a] border-2 border-[#e0d8cf] focus:border-[#8b7355] focus:bg-white outline-none transition-all placeholder:text-[#a89080] shadow-lg text-base font-semibold"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8b7355] opacity-50 group-focus-within:opacity-100 transition-opacity">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setIsFilterOpen(true);
                    setIsDropdownOpen(false); // close search dropdown when filter opens
                  }}
                  className="bg-gradient-to-r from-[#8b7355] to-[#6b5847] hover:from-[#6b5847] hover:to-[#4a3728] text-white px-8 py-3.5 rounded-2xl font-bold shadow-lg hover:shadow-xl transition-all whitespace-nowrap text-base"
                >
                  Explore Groups
                </button>

                {/* Dropdown — sits directly below search row; lazy-loaded on first open */}
                {isDropdownOpen && (
                  <SearchDropdown
                    isOpen={isDropdownOpen}
                    onClose={() => setIsDropdownOpen(false)}
                    query={searchQuery}
                    onQueryChange={(val) => dispatch(setSearchQuery(val))}
                  />
                )}
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-2xl mx-auto">
                {[
                  { value: formatStat(stats?.activeGroups), label: 'Active Groups' },
                  { value: formatStat(stats?.members), label: 'Members' },
                  { value: formatStat(stats?.subjects), label: 'Subjects' },
                  { value: formatStat(stats?.studyingNow), label: 'Studying Now', live: true },
                ].map((stat, index) => (
                  <div
                    key={index}
                    className="bg-white/70 px-3 py-3.5 rounded-2xl border border-white/70 shadow-md"
                  >
                    <div className="text-2xl sm:text-3xl font-extrabold bg-gradient-to-r from-[#4a3728] to-[#8b7355] bg-clip-text text-transparent leading-tight">
                      {stat.value}
                    </div>
                    <div className="flex items-center justify-center gap-1.5 text-xs sm:text-sm text-[#6b5847] font-semibold whitespace-nowrap">
                      {stat.live && <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />}
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {isFilterOpen && (
        <FilterModal
          isOpen={isFilterOpen}
          onClose={() => setIsFilterOpen(false)}
          onApply={() => {
            setIsFilterOpen(false);
          }}
        />
      )}
    </div>
  );
};

export default GroupHeader;