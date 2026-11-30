import React, { useState } from "react";
import { User, Briefcase, Calendar, BarChart3, Bell, Star, Pencil, Zap, Award } from "lucide-react";
import type { SeniorMentorApplication } from "@/lib/api/seniorMentorApplication.service";
import { useAppSelector } from "@/core/store/store.hooks";
import { useNavbarData } from "@/features/profile/components/home/NavbarProvider";
import Link from "next/link";
import PhotoLightbox from "../shared/PhotoLightbox";


interface SeniorMentorSidebarProps {
  application: SeniorMentorApplication;
  activeTab?: 'profile' | 'services' | 'availability' | 'bookings' | 'analytics' | 'notifications' | 'reviews' | 'rank' | 'badges';
  unreadNotificationCount?: number;
  isEditMode?: boolean;
  onToggleEditMode?: () => void;
  isMobileDrawer?: boolean;
  onCloseMobileDrawer?: () => void;
}

export default function SeniorMentorSidebar({
  application,
  activeTab = 'profile',
  unreadNotificationCount = 0,
  isEditMode = false,
  onToggleEditMode,
  isMobileDrawer = false,
  onCloseMobileDrawer,
}: SeniorMentorSidebarProps) {
  const { fullName, profilePhoto, currentRole, primaryExpertise } = application;
  const initials = fullName ? fullName[0] : "S";
  const [imgFallbackLevel, setImgFallbackLevel] = useState(0);
  const [showPhoto, setShowPhoto] = useState(false);  
  const globalProfile = useAppSelector((state) => state.login.profile);
  const { profileData: navbarProfileData } = useNavbarData();

  const isProfileActive = activeTab === 'profile';
  const isRankActive = activeTab === 'rank';
  const isBadgesActive = activeTab === 'badges';
  const mentorXP = application?.stats?.xp ?? 0;
  
  

  const getPhotoForLevel = (level: number): string | null => {

       // Account photo (state.login.profile) pehle: ek hi photo sab roles me dikhe
       if (level === 0 && profilePhoto) return profilePhoto;
       const accountPhoto = navbarProfileData?.profileImage || globalProfile?.profilePic || globalProfile?.profilePhoto;
       if (level <= 1 && accountPhoto) return accountPhoto;

    return null;
  };
  const currentPhoto = getPhotoForLevel(imgFallbackLevel);

  const domain = (primaryExpertise?.replace(/_/g, " ") ?? "Senior Mentor")
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");

  return (
    <aside
      className={`w-80 max-w-[85vw] h-full flex flex-col ${isMobileDrawer ? 'w-full' : ''}`}
      style={{ backgroundColor: '#fff', borderRight: isMobileDrawer ? 'none' : '1px solid #ece4db' }}
    >
      {/* Profile Card */}
      <div
        className="mx-4 sm:mx-6 mt-4 sm:mt-6 mb-3 p-4 sm:p-5 rounded-3xl"
        style={{ backgroundColor: '#fbf7f3', border: '1px solid #e0d8cf' }}
      >
        <div className="flex flex-col items-center text-center">
          <div
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden mb-3 shadow-xs"
            style={{ border: '3px solid #e0d8cf' }}
          >
            {currentPhoto ? (
              <>
              <img
                src={currentPhoto}
                alt={fullName}
                title="Click to view photo"
                className="w-full h-full object-cover cursor-zoom-in"
                onClick={() => setShowPhoto(true)}
                onError={() => setImgFallbackLevel(prev => prev + 1)}
              />
              {showPhoto && (
                <PhotoLightbox src={currentPhoto} alt={fullName} onClose={() => setShowPhoto(false)} />
              )}
            </>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-2xl font-black text-white" style={{ backgroundColor: '#4a3728' }}>
                {initials}
              </div>
            )}
          </div>

          <h2 className="text-base sm:text-lg font-black tracking-tight" style={{ color: '#4a3728' }}>{fullName}</h2>

          <span
            className="mt-1.5 px-3 py-1 rounded-full text-[11px] font-bold border border-[#e0d8cf] shadow-xs"
            style={{ backgroundColor: '#fff', color: '#7a5c3e' }}
          >
            {domain}
          </span>
          <span className="text-xs font-semibold mt-1" style={{ color: '#8a7a6a' }}>{currentRole}</span>
        </div>
      </div>

      {/* Menu */}
      <nav className="flex-1 overflow-y-auto px-4 sm:px-5 py-3">
        <div className="space-y-1">
            <Link
            href={`/mentorship/senior-mentor-profile/${application.userId}`}
            onClick={onCloseMobileDrawer}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors duration-150"
            style={{
                backgroundColor: isProfileActive ? '#4a3728' : 'transparent',
                color: isProfileActive ? '#fff' : '#8a7a6a',
            }}
            >
            <span
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 relative transition-colors"
                style={{ backgroundColor: isProfileActive ? 'rgba(255,255,255,0.15)' : 'rgba(138,122,106,0.1)' }}
            >
                {isEditMode && isProfileActive ? (
                  <Pencil className="w-4 h-4" style={{ color: '#fff' }} />
                ) : (
                  <User className="w-4 h-4" style={{ color: isProfileActive ? '#fff' : '#8a7a6a' }} />
                )}
            </span>
            <span className="flex-1 text-left">
              {isEditMode && isProfileActive ? 'Edit Profile' : 'Profile'}
            </span>
            {isProfileActive && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
            </Link>

            <Link
            href={`/mentorship/senior-mentor-profile/${application.userId}/services`}
            onClick={onCloseMobileDrawer}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors duration-150"
            style={{
                backgroundColor: activeTab === 'services' ? '#4a3728' : 'transparent',
                color: activeTab === 'services' ? '#fff' : '#8a7a6a',
            }}
            >
            <span
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 relative transition-colors"
                style={{ backgroundColor: activeTab === 'services' ? 'rgba(255,255,255,0.15)' : 'rgba(138,122,106,0.1)' }}
            >
                <Briefcase className="w-4 h-4" style={{ color: activeTab === 'services' ? '#fff' : '#8a7a6a' }} />
            </span>
            <span className="flex-1 text-left">Services</span>
            {activeTab === 'services' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
            </Link>

            <Link
            href={`/mentorship/senior-mentor-profile/${application.userId}/availability`}
            onClick={onCloseMobileDrawer}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors duration-150"
            style={{
                backgroundColor: activeTab === 'availability' ? '#4a3728' : 'transparent',
                color: activeTab === 'availability' ? '#fff' : '#8a7a6a',
            }}
            >
            <span
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 relative transition-colors"
                style={{ backgroundColor: activeTab === 'availability' ? 'rgba(255,255,255,0.15)' : 'rgba(138,122,106,0.1)' }}
            >
                <Calendar className="w-4 h-4" style={{ color: activeTab === 'availability' ? '#fff' : '#8a7a6a' }} />
            </span>
            <span className="flex-1 text-left">Availability</span>
            {activeTab === 'availability' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
            </Link>

            <Link
            href={`/mentorship/senior-mentor-profile/${application.userId}/bookings`}
            onClick={onCloseMobileDrawer}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors duration-150"
            style={{
                backgroundColor: activeTab === 'bookings' ? '#4a3728' : 'transparent',
                color: activeTab === 'bookings' ? '#fff' : '#8a7a6a',
            }}
            >
            <span
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 relative transition-colors"
                style={{ backgroundColor: activeTab === 'bookings' ? 'rgba(255,255,255,0.15)' : 'rgba(138,122,106,0.1)' }}
            >
                <Calendar className="w-4 h-4" style={{ color: activeTab === 'bookings' ? '#fff' : '#8a7a6a' }} />
            </span>
            <span className="flex-1 text-left">Bookings</span>
            {activeTab === 'bookings' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
            </Link>

            <Link
            href={`/mentorship/senior-mentor-profile/${application.userId}/analytics`}
            onClick={onCloseMobileDrawer}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors duration-150"
            style={{
                backgroundColor: activeTab === 'analytics' ? '#4a3728' : 'transparent',
                color: activeTab === 'analytics' ? '#fff' : '#8a7a6a',
            }}
            >
            <span
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 relative transition-colors"
                style={{ backgroundColor: activeTab === 'analytics' ? 'rgba(255,255,255,0.15)' : 'rgba(138,122,106,0.1)' }}
            >
                <BarChart3 className="w-4 h-4" style={{ color: activeTab === 'analytics' ? '#fff' : '#8a7a6a' }} />
            </span>
            <span className="flex-1 text-left">Analytics</span>
            {activeTab === 'analytics' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
            </Link>

            <Link
            href={`/mentorship/senior-mentor-profile/${application.userId}/reviews`}
            onClick={onCloseMobileDrawer}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors duration-150"
            style={{
                backgroundColor: activeTab === 'reviews' ? '#4a3728' : 'transparent',
                color: activeTab === 'reviews' ? '#fff' : '#8a7a6a',
            }}
            >
            <span
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 relative transition-colors"
                style={{ backgroundColor: activeTab === 'reviews' ? 'rgba(255,255,255,0.15)' : 'rgba(138,122,106,0.1)' }}
            >
                <Star className="w-4 h-4" style={{ color: activeTab === 'reviews' ? '#fff' : '#8a7a6a' }} />
            </span>
            <span className="flex-1 text-left">Reviews</span>
            {activeTab === 'reviews' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
            </Link>

            <Link
            href={`/mentorship/senior-mentor-profile/${application.userId}/rank`}
            onClick={onCloseMobileDrawer}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors duration-150"
            style={{
                backgroundColor: isRankActive ? '#4a3728' : 'transparent',
                color: isRankActive ? '#fff' : '#8a7a6a',
            }}
            >
            <span
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 relative transition-colors"
                style={{ backgroundColor: isRankActive ? 'rgba(255,255,255,0.15)' : 'rgba(138,122,106,0.1)' }}
            >
                <Zap className="w-4 h-4" style={{ color: isRankActive ? '#fff' : '#8a7a6a' }} />
            </span>
            <span className="flex-1 text-left">Rank & XP</span>
            <span
                className="text-xs font-bold px-2 py-0.5 rounded-full shrink-0 transition-colors"
                style={{
                  backgroundColor: isRankActive ? 'rgba(255,255,255,0.2)' : 'rgba(138,122,106,0.12)',
                  color: isRankActive ? '#fff' : '#7a5c3e',
                }}
            >
                {mentorXP} XP
            </span>
            {isRankActive && <span className="w-1.5 h-1.5 rounded-full bg-white shrink-0" />}
            </Link>

            <Link
            href={`/mentorship/senior-mentor-profile/${application.userId}/badges`}
            onClick={onCloseMobileDrawer}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors duration-150"
            style={{
                backgroundColor: isBadgesActive ? '#4a3728' : 'transparent',
                color: isBadgesActive ? '#fff' : '#8a7a6a',
            }}
            >
            <span
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 relative transition-colors"
                style={{ backgroundColor: isBadgesActive ? 'rgba(255,255,255,0.15)' : 'rgba(138,122,106,0.1)' }}
            >
                <Award className="w-4 h-4" style={{ color: isBadgesActive ? '#fff' : '#8a7a6a' }} />
            </span>
            <span className="flex-1 text-left">Badges</span>
            {isBadgesActive && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
            </Link>

            <Link
            href={`/mentorship/senior-mentor-profile/${application.userId}/notifications`}
            onClick={onCloseMobileDrawer}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors duration-150"
            style={{
                backgroundColor: activeTab === 'notifications' ? '#4a3728' : 'transparent',
                color: activeTab === 'notifications' ? '#fff' : '#8a7a6a',
            }}
            >
            <span
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 relative transition-colors"
                style={{ backgroundColor: activeTab === 'notifications' ? 'rgba(255,255,255,0.15)' : 'rgba(138,122,106,0.1)' }}
            >
                <Bell className="w-4 h-4" style={{ color: activeTab === 'notifications' ? '#fff' : '#8a7a6a' }} />
                {unreadNotificationCount > 0 && activeTab !== 'notifications' && (
                  <span
                    className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border-2 border-white"
                    style={{ backgroundColor: "#b91c1c" }}
                  />
                )}
            </span>
            <span className="flex-1 text-left">Notifications</span>
            {unreadNotificationCount > 0 && activeTab !== 'notifications' && (
              <span
                className="px-2 py-0.5 rounded-full text-xs font-bold text-white shrink-0"
                style={{ backgroundColor: "#b91c1c" }}
              >
                {unreadNotificationCount > 9 ? "9+" : unreadNotificationCount}
              </span>
            )}
            {activeTab === 'notifications' && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
            </Link>
        </div>
      </nav>
    </aside>
  );
}
