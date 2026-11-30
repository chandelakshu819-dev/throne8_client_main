import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { BookOpen, Compass, GraduationCap, Layers, Search, Users } from 'lucide-react';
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

  const statItems = [
    {
      value: formatStat(stats?.activeGroups),
      label: 'Active Groups',
      icon: <Layers className="w-4 h-4 text-[#6b5847]" />,
    },
    {
      value: formatStat(stats?.members),
      label: 'Members',
      icon: <Users className="w-4 h-4 text-[#6b5847]" />,
    },
    {
      value: formatStat(stats?.subjects),
      label: 'Subjects',
      icon: <BookOpen className="w-4 h-4 text-[#6b5847]" />,
    },
    {
      value: formatStat(stats?.studyingNow),
      label: 'Studying Now',
      live: true,
    },
  ];

  return (
    <div className="relative overflow-visible pt-2 sm:pt-3 lg:pt-4 pb-1 sm:pb-1.5">
      <section className="w-full relative">
        <div className="relative overflow-visible rounded-3xl border border-white/75 bg-gradient-to-br from-[#fbf7f2]/85 via-[#f4ece3]/80 to-[#eadfd3]/75 backdrop-blur-2xl shadow-[0_20px_50px_-24px_rgba(74,55,40,0.2)] ring-1 ring-inset ring-white/60">
          {/* Clipped decorative background layer so ambient elements never overflow the rounded card */}
          <div className="absolute inset-0 rounded-3xl overflow-hidden pointer-events-none">
            <div className="absolute -top-16 -left-12 w-64 h-64 bg-gradient-to-br from-[#8b7355]/20 via-[#b89f86]/15 to-transparent rounded-full blur-3xl" />
            <div className="absolute -bottom-20 -right-12 w-72 h-72 bg-gradient-to-tl from-[#6b5847]/20 via-[#8b7355]/10 to-transparent rounded-full blur-3xl" />
            <div
              className="absolute inset-0 opacity-[0.035]"
              style={{
                backgroundImage: 'radial-gradient(#4a3728 1px, transparent 1px)',
                backgroundSize: '24px 24px',
              }}
            />
          </div>

          <div className="relative flex flex-col items-start justify-center px-4 sm:px-7 lg:px-10 py-5 sm:py-6 lg:py-7">
            <div className="flex flex-col items-start gap-4 sm:gap-5 text-left z-[100] w-full">
              {/* Heading Area */}
              <div className="flex flex-col items-start space-y-2 sm:space-y-2.5 w-full">
                <div className="inline-flex items-center gap-2 bg-white/80 backdrop-blur-md px-3 py-1 rounded-full border border-[#8b7355]/20 shadow-[0_2px_10px_-2px_rgba(74,55,40,0.08)]">
                  <span className="flex items-center justify-center w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#8b7355]/15 text-[#4a3728]">
                    <GraduationCap className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  </span>
                  <span className="text-[#4a3728] font-semibold text-xs sm:text-sm tracking-wide">
                    Discover &amp; Learn Together
                  </span>
                </div>

                <h1 className="text-2xl sm:text-4xl lg:text-[2.625rem] font-extrabold tracking-[-0.025em] text-[#3a2a1e] leading-[1.12]">
                  Find Your{' '}
                  <span className="bg-gradient-to-r from-[#4a3728] via-[#8b7355] to-[#6b5847] bg-clip-text text-transparent">
                    Study Group
                  </span>
                </h1>

                <p className="max-w-2xl text-sm sm:text-[15px] lg:text-base text-[#6b5847]/90 font-medium leading-relaxed">
                  Connect with{' '}
                  <span className="text-[#4a3728] font-semibold">passionate learners</span>,
                  collaborate on projects, and reach your{' '}
                  <span className="text-[#4a3728] font-semibold">academic goals</span> together.
                </p>
              </div>

              {/* Search — controlled by Redux */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-start gap-2.5 sm:gap-3 relative w-full max-w-2xl" style={{ zIndex: 100 }}>
                <div className="flex-1 relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8b7355]/70 group-focus-within:text-[#4a3728] transition-colors duration-200 pointer-events-none">
                    <Search className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      dispatch(setSearchQuery(e.target.value));
                      setIsDropdownOpen(true);
                    }}
                    onFocus={() => setIsDropdownOpen(true)}
                    placeholder="Search by topic, university, subject..."
                    className="w-full h-11 sm:h-12 pl-11 pr-4 text-left rounded-2xl bg-white/95 text-[#2c1e16] border border-[#dfd5ca] hover:border-[#c9b9a8] focus:border-[#8b7355] focus:bg-white focus:ring-4 focus:ring-[#8b7355]/15 outline-none transition-all duration-200 placeholder:text-[#9c8777] shadow-[0_6px_20px_-6px_rgba(74,55,40,0.12)] text-sm sm:text-base font-medium"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsFilterOpen(true);
                    setIsDropdownOpen(false); // close search dropdown when filter opens
                  }}
                  className="inline-flex items-center justify-center gap-2 h-11 sm:h-12 px-5 sm:px-6 rounded-2xl bg-gradient-to-b from-[#6b5847] to-[#4a3728] hover:from-[#5c4a3b] hover:to-[#3b2b1f] text-white font-semibold text-sm sm:text-base shadow-[0_8px_20px_-6px_rgba(74,55,40,0.42)] hover:shadow-[0_12px_24px_-6px_rgba(74,55,40,0.5)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 whitespace-nowrap cursor-pointer"
                >
                  <Compass className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
                  <span>Explore Groups</span>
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
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 w-full">
                {statItems.map((stat) => (
                  <div
                    key={stat.label}
                    className="group/stat flex items-center gap-3 bg-white/80 hover:bg-white/95 backdrop-blur-md px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-2xl border border-white/85 hover:border-[#8b7355]/25 shadow-[0_4px_16px_-6px_rgba(74,55,40,0.08)] hover:shadow-[0_10px_24px_-8px_rgba(74,55,40,0.16)] hover:-translate-y-0.5 transition-all duration-200 text-left"
                  >
                    {stat.live ? (
                      <span className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex-shrink-0">
                        <span className="relative flex h-2.5 w-2.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                        </span>
                      </span>
                    ) : (
                      <span className="flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[#8b7355]/15 to-[#6b5847]/10 border border-[#8b7355]/15 flex-shrink-0 group-hover/stat:from-[#8b7355]/20 group-hover/stat:to-[#6b5847]/15 transition-colors">
                        {stat.icon}
                      </span>
                    )}
                    <div className="min-w-0 flex flex-col items-start">
                      <span className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#3a2a1e] tabular-nums leading-tight">
                        {stat.value}
                      </span>
                      <span className="text-xs sm:text-[13px] text-[#6b5847] font-semibold tracking-wide truncate w-full">
                        {stat.label}
                      </span>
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