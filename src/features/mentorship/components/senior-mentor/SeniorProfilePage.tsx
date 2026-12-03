"use client";

import React, { useState, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  User,
  CheckCircle2,
  FileText,
  Linkedin,
  Github,
  Globe,
  AlertCircle,
  Camera,
  Loader2,
  Pencil,
  X,
  Check,
  Plus,
  ExternalLink,
  Sparkles,
  Star,
  Award,
  Zap,
  Eye,
  Users,
} from "lucide-react";
import type { SeniorMentorApplication } from "@/lib/api/seniorMentorApplication.service";
import SeniorMentorApplicationService, {
  isPlaceholderStorageUrl,
} from "@/lib/api/seniorMentorApplication.service";
import { calculateSeniorMentorRank } from "@/lib/constants/seniorMentorRank.constants";
import BadgesAchievementsSection from "./BadgesAchievementsSection";
import { useAppSelector } from "@/core/store/store.hooks";
import { useNavbarData, useNavbarProfileImage } from "@/features/profile/components/home/NavbarProvider";
import { useProfile } from "@/features/profile/hooks/useProfile";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  syncProfilePhotoToAllRoles,
  removeProfilePhotoFromAllRoles,
} from "@/features/mentorship/utils/syncProfilePhoto";

// ============================================================================
// Constants & Option Lists (Mirrored from original Senior Mentor Application)
// ============================================================================

export const EXPERIENCE_LEVEL_OPTIONS = [
  { value: "junior", label: "Junior Level (0-2 yrs)" },
  { value: "mid", label: "Mid Level (2-5 yrs)" },
  { value: "senior", label: "Senior Level (5-8 yrs)" },
  { value: "lead", label: "Lead Level (8-12 yrs)" },
  { value: "principal", label: "Principal Level (12+ yrs)" },
  { value: "architect", label: "Architect Level" },
];

export const DOMAIN_OPTIONS = [
  { value: "web_development", label: "Web Development" },
  { value: "mobile_development", label: "Mobile Development" },
  { value: "data_science", label: "Data Science" },
  { value: "machine_learning", label: "Machine Learning / AI" },
  { value: "devops", label: "DevOps & SRE" },
  { value: "cloud_computing", label: "Cloud Computing" },
  { value: "cybersecurity", label: "Cybersecurity" },
  { value: "blockchain", label: "Blockchain & Web3" },
  { value: "ui_ux_design", label: "UI / UX Design" },
  { value: "product_management", label: "Product Management" },
  { value: "digital_marketing", label: "Digital Marketing" },
  { value: "business_analytics", label: "Business Analytics" },
  { value: "career_guidance", label: "Career Guidance" },
  { value: "interview_prep", label: "Interview Preparation" },
  { value: "leadership", label: "Engineering Leadership" },
];

export const HELP_AREA_OPTIONS = [
  { value: "dsa_problem_solving", label: "DSA & Problem Solving" },
  { value: "development_coding", label: "Development & Coding" },
  { value: "project_guidance", label: "Project Guidance" },
  { value: "resume_linkedin", label: "Resume & LinkedIn Review" },
  { value: "interview_preparation", label: "Interview Preparation" },
  { value: "placement_preparation", label: "Placement Preparation" },
  { value: "career_guidance", label: "Career Guidance" },
];

export const POPULAR_TECH_SUGGESTIONS = [
  "React",
  "Node.js",
  "TypeScript",
  "Next.js",
  "Python",
  "Java",
  "Go",
  "AWS",
  "Docker",
  "Kubernetes",
  "PostgreSQL",
  "MongoDB",
  "GraphQL",
  "Tailwind CSS",
  "Redis",
  "System Design",
  "Microservices",
];

export const POPULAR_SKILLS_SUGGESTIONS = [
  "System Design",
  "Architecture",
  "Code Review",
  "Agile / Scrum",
  "API Design",
  "Performance Optimization",
  "Mentoring",
];

interface SeniorProfilePageProps {
  seniorData: SeniorMentorApplication | null;
  onUpdateApplication?: (updated: SeniorMentorApplication) => void;
  isEditMode?: boolean;
  onEditModeChange?: (isEdit: boolean) => void;
}

/**
 * Resume / Proof link helper component
 */
function DocumentLink({
  type,
  label,
  url,
  isOwner,
  onReuploaded,
  onMessage,
}: {
  type: "resume" | "proof";
  label: string;
  url: string;
  isOwner: boolean;
  onReuploaded: (app: SeniorMentorApplication) => void;
  onMessage: (msg: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const btn =
    "flex items-center gap-2 px-4 py-2 bg-white border border-[#d0c4b5] rounded-xl shadow-xs text-sm font-bold text-[#4a3728] hover:bg-[#f3ece4] transition-colors focus:ring-2 focus:ring-[#4a3728] outline-none";

  const open = async () => {
    setBusy(true);
    const tab = window.open("", "_blank");
    try {
      const target = isOwner
        ? await SeniorMentorApplicationService.getMyDocumentUrl(type, url)
        : url;
      if (tab) {
        tab.opener = null;
        tab.location.href = target;
      } else {
        window.open(target, "_blank", "noopener");
      }
    } catch (e: any) {
      tab?.close();
      onMessage(e?.message || "Could not open document.");
    } finally {
      setBusy(false);
    }
  };

  const reupload = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      const updated = await SeniorMentorApplicationService.updateMyDocuments(
        type === "resume" ? { resume: file } : { proofDocument: file }
      );
      if (updated) onReuploaded(updated);
      onMessage(`${label} uploaded successfully!`);
    } catch (e: any) {
      onMessage(e?.message || "Upload failed.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const accept = type === "resume" ? ".pdf,.doc,.docx" : ".pdf,.png,.jpg,.jpeg";

  if (isPlaceholderStorageUrl(url)) {
    return (
      <div className="flex flex-col gap-1">
        <button type="button" disabled className={`${btn} opacity-60 cursor-not-allowed`}>
          <FileText className="w-4 h-4" /> {label}
        </button>
        <span className="text-[11px] text-[#b45309]">File not available.</span>
        {isOwner && (
          <>
            <input
              ref={fileRef}
              type="file"
              accept={accept}
              className="hidden"
              onChange={(e) => reupload(e.target.files?.[0])}
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="text-[11px] font-bold text-[#4a3728] underline text-left disabled:opacity-60"
            >
              {busy ? "Uploading..." : "Re-upload"}
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <button type="button" onClick={open} disabled={busy} className={`${btn} disabled:opacity-60`}>
      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />} {label}
    </button>
  );
}

const EmptyValue = () => <span className="italic text-sm text-[#b0a090]">Not set</span>;

// ============================================================================
// Main Senior Profile Page Component
// ============================================================================
export default function SeniorProfilePage({
  seniorData,
  onUpdateApplication,
  isEditMode: propIsEditMode,
  onEditModeChange,
}: SeniorProfilePageProps) {
  const { user } = useAuth();
  const globalProfile = useAppSelector((state) => state.login.profile);
  const { profileData: navbarProfileData } = useNavbarData();
  const setNavbarProfileImage = useNavbarProfileImage();
  const { loadProfile } = useProfile();

  const pathname = usePathname();
  const searchParams = useSearchParams();
  const mentorId = seniorData?.userId || (seniorData as any)?._id;

  // Edit Mode state (controlled by prop or internal state)
  const [internalEditMode, setInternalEditMode] = useState<boolean>(() => {
    return searchParams?.get("mode") === "edit";
  });
  const isEditMode = propIsEditMode !== undefined ? propIsEditMode : internalEditMode;

  const setEditMode = (mode: boolean) => {
    if (onEditModeChange) {
      onEditModeChange(mode);
    }
    setInternalEditMode(mode);
  };

  // Profile Data State
  const [data, setData] = useState<SeniorMentorApplication | null>(seniorData);
  useEffect(() => {
    setData(seniorData);
  }, [seniorData]);

  // Ownership Check: strictly ensure both user.userId and seniorData.userId are defined
  const isOwner = Boolean(
    user?.userId &&
      seniorData?.userId &&
      user.userId === seniorData.userId
  );

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [sectionError, setSectionError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // --------------------------------------------------------------------------
  // Form Draft States for Edit Mode
  // --------------------------------------------------------------------------
  const [draftFullName, setDraftFullName] = useState("");
  const [draftRole, setDraftRole] = useState("");
  const [draftCompany, setDraftCompany] = useState("");
  const [draftYearsExp, setDraftYearsExp] = useState<number>(7);
  const [draftExpLevel, setDraftExpLevel] = useState("senior");

  const [draftCollege, setDraftCollege] = useState("");
  const [draftDegree, setDraftDegree] = useState("");
  const [draftFieldOfStudy, setDraftFieldOfStudy] = useState("");
  const [draftGradYear, setDraftGradYear] = useState<number>(new Date().getFullYear());

  const [draftExpertise, setDraftExpertise] = useState("web_development");
  const [draftHelpAreas, setDraftHelpAreas] = useState<string[]>([]);
  const [draftTech, setDraftTech] = useState<string[]>([]);
  const [draftSkills, setDraftSkills] = useState<string[]>([]);

  const [draftBio, setDraftBio] = useState("");
  const [draftMotivation, setDraftMotivation] = useState("");
  const [draftAdvice, setDraftAdvice] = useState("");

  const [draftLinkedin, setDraftLinkedin] = useState("");
  const [draftGithub, setDraftGithub] = useState("");
  const [draftPortfolio, setDraftPortfolio] = useState("");

  // Tag inputs & addition states
  const [newDomainInput, setNewDomainInput] = useState("");
  const [showAddDomain, setShowAddDomain] = useState(false);
  const [newTechInput, setNewTechInput] = useState("");
  const [showAddTech, setShowAddTech] = useState(false);

  // Photo management state
  const [imgFallbackLevel, setImgFallbackLevel] = useState(0);
  const [localPhoto, setLocalPhoto] = useState<string | null>(null);
  const [selectedAvatarFile, setSelectedAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize draft states when entering edit mode or when data loads
  const seedDraftValues = (source: SeniorMentorApplication) => {
    setDraftFullName(source.fullName || "");
    setDraftRole(source.currentRole || "");
    setDraftCompany(source.currentCompany || "");
    setDraftYearsExp(source.yearsOfExperience ?? 7);
    setDraftExpLevel(source.experienceLevel || "senior");
    setDraftCollege(source.college || "");
    setDraftDegree(source.degree || "");
    setDraftFieldOfStudy(source.fieldOfStudy || "");
    setDraftGradYear(source.graduationYear || new Date().getFullYear());
    setDraftExpertise(source.primaryExpertise || "web_development");
    setDraftHelpAreas(
      source.helpAreas?.length
        ? [...source.helpAreas]
        : ["development_coding", "dsa_problem_solving", "career_guidance"]
    );
    setDraftTech(
      source.technologies?.length
        ? [...source.technologies]
        : ["React", "TypeScript", "Node.js", "Next.js", "Docker"]
    );
    setDraftSkills(
      source.otherSkills?.length
        ? [...source.otherSkills]
        : ["System Design", "Architecture", "Mentoring"]
    );
    setDraftBio(source.shortBio || "");
    setDraftMotivation(source.motivation || "");
    setDraftAdvice(source.adviceToJuniorSelf || "");
    setDraftLinkedin(source.linkedinUrl || "");
    setDraftGithub(source.githubUrl || "");
    setDraftPortfolio(source.portfolioUrl || "");
  };

  useEffect(() => {
    if (data) {
      seedDraftValues(data);
    }
  }, [data]);

  const handleEnterEditMode = () => {
    if (!data) return;
    seedDraftValues(data);
    setSectionError(null);
    setEditMode(true);
  };

  const handleCancelEditMode = () => {
    if (!data) return;
    seedDraftValues(data);
    setSectionError(null);
    setSelectedAvatarFile(null);
    if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    setAvatarPreviewUrl(null);
    setEditMode(false);
  };

  // Tag helper functions
  const handleRemoveTech = (index: number) => {
    setDraftTech((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddTech = (tech: string) => {
    const trimmed = tech.trim();
    if (!trimmed) return;
    if (draftTech.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      setSectionError(`"${trimmed}" is already in your technologies.`);
      return;
    }
    setDraftTech((prev) => [...prev, trimmed]);
    setNewTechInput("");
    setShowAddTech(false);
    setSectionError(null);
  };

  const handleRemoveDomain = (index: number) => {
    if (draftHelpAreas.length <= 3) {
      setSectionError("You must have at least 3 domain / help areas.");
      return;
    }
    setDraftHelpAreas((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddDomain = (domain: string) => {
    const trimmed = domain.trim();
    if (!trimmed) return;
    if (draftHelpAreas.some((d) => d.toLowerCase() === trimmed.toLowerCase())) {
      setSectionError(`"${trimmed}" is already in your domain list.`);
      return;
    }
    if (draftHelpAreas.length >= 7) {
      setSectionError("Cannot select more than 7 domain / help areas.");
      return;
    }
    setDraftHelpAreas((prev) => [...prev, trimmed]);
    setNewDomainInput("");
    setShowAddDomain(false);
    setSectionError(null);
  };

  // Avatar handlers
  const onAvatarFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      showToast("Please select a JPG, PNG, or WEBP image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast("Image size must be less than 2MB.");
      return;
    }

    setSelectedAvatarFile(file);
    const objectUrl = URL.createObjectURL(file);
    setAvatarPreviewUrl(objectUrl);
    setAvatarModalOpen(true);
    e.target.value = "";
  };

  const closeAvatarModal = () => {
    if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    setSelectedAvatarFile(null);
    setAvatarPreviewUrl(null);
    setAvatarError(null);
    setAvatarModalOpen(false);
  };

  const confirmAvatarUpload = async () => {
    if (!selectedAvatarFile) return;
    setUploadingAvatar(true);
    setAvatarError(null);

    try {
      const updatedApp = await SeniorMentorApplicationService.updateMyProfilePhoto(
        selectedAvatarFile
      );
      const newUrl = updatedApp?.profilePhoto;
      if (!newUrl) throw new Error("Photo upload failed. Please try again.");

      setLocalPhoto(newUrl);
      setImgFallbackLevel(0);
      if (data) {
        const merged = { ...data, profilePhoto: newUrl };
        setData(merged);
        if (onUpdateApplication) onUpdateApplication(merged);
      }
      setNavbarProfileImage(newUrl);

      const uid = (data as any)?.userId ?? (user as any)?.userId ?? (user as any)?.id;
      await syncProfilePhotoToAllRoles(selectedAvatarFile, uid, { skip: ["senior"] });

      if (typeof loadProfile === "function") loadProfile();

      closeAvatarModal();
      showToast("Profile photo updated successfully!");
    } catch (err: any) {
      setAvatarError(err?.message || "Failed to update profile photo.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleAvatarRemove = async () => {
    try {
      const uid = (data as any)?.userId ?? (user as any)?.userId ?? (user as any)?.id;
      await SeniorMentorApplicationService.removeMyProfilePhoto();
      await removeProfilePhotoFromAllRoles(uid, { skip: ["senior"] });
      setLocalPhoto(null);
      setImgFallbackLevel(3);
      if (data) {
        const merged = { ...data, profilePhoto: undefined } as SeniorMentorApplication;
        setData(merged);
        if (onUpdateApplication) onUpdateApplication(merged);
      }
      setNavbarProfileImage(null);
      if (typeof loadProfile === "function") loadProfile();
      showToast("Profile photo removed.");
    } catch (err: any) {
      showToast(err?.message || "Failed to remove photo.");
    }
  };

  // Save full profile
  const handleSaveProfile = async () => {
    if (!data || isSaving) return;
    setSectionError(null);

    // Validation
    const trimmedName = draftFullName.trim();
    if (!trimmedName || trimmedName.length < 2) {
      setSectionError("Full name must be at least 2 characters.");
      return;
    }
    if (draftRole.trim().length > 100) {
      setSectionError("Current role cannot exceed 100 characters.");
      return;
    }
    if (draftCompany.trim().length > 100) {
      setSectionError("Current company cannot exceed 100 characters.");
      return;
    }
    if (draftYearsExp < 0 || draftYearsExp > 60) {
      setSectionError("Years of experience must be between 0 and 60.");
      return;
    }
    const trimmedBio = draftBio.trim();
    if (trimmedBio.length < 50 || trimmedBio.length > 1000) {
      setSectionError("About Me / Bio must be between 50 and 1000 characters.");
      return;
    }
    if (draftHelpAreas.length < 3 || draftHelpAreas.length > 7) {
      setSectionError("Please select between 3 and 7 mentorship help areas.");
      return;
    }

    setIsSaving(true);
    try {
      const payload: Partial<SeniorMentorApplication> = {
        fullName: trimmedName,
        currentRole: draftRole.trim(),
        currentCompany: draftCompany.trim(),
        yearsOfExperience: Number(draftYearsExp),
        experienceLevel: draftExpLevel,
        shortBio: trimmedBio,
        primaryExpertise: draftExpertise,
        helpAreas: draftHelpAreas,
        technologies: draftTech,
        otherSkills: draftSkills,
        college: draftCollege.trim() || data.college,
        degree: draftDegree.trim() || data.degree,
        fieldOfStudy: draftFieldOfStudy.trim() || data.fieldOfStudy,
        graduationYear: draftGradYear || data.graduationYear,
        linkedinUrl: draftLinkedin.trim() || data.linkedinUrl,
        githubUrl: draftGithub.trim() || data.githubUrl,
        portfolioUrl: draftPortfolio.trim() || data.portfolioUrl,
      };

      const updated = await SeniorMentorApplicationService.updateMyApplication(payload);
      setData(updated);
      if (onUpdateApplication) onUpdateApplication(updated);
      setEditMode(false);
      showToast("Profile updated successfully!");
    } catch (err: any) {
      setSectionError(err?.response?.data?.message || err?.message || "Failed to update profile.");
    } finally {
      setIsSaving(false);
    }
  };

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center p-6 text-center h-full">
        <AlertCircle className="w-16 h-16 text-red-500 mb-4" />
        <h2 className="text-2xl font-black text-[#4a3728] mb-2">Error Loading Profile</h2>
        <p className="text-slate-600 font-medium mb-6">Could not retrieve application data.</p>
      </div>
    );
  }

  const {
    fullName,
    profilePhoto,
    currentRole,
    currentCompany,
    shortBio,
    yearsOfExperience,
    experienceLevel,
    primaryExpertise,
    technologies,
    helpAreas,
    college,
    degree,
    fieldOfStudy,
    graduationYear,
    linkedinUrl,
    githubUrl,
    portfolioUrl,
    verificationStatus,
    stats,
  } = data;

  const initials = fullName
    ? fullName
        .split(" ")
        .map((p) => p[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "SM";

  const getPhotoForLevel = (level: number): string | null => {
    if (localPhoto) return localPhoto;
    if (level === 0 && profilePhoto) return profilePhoto;
    const accountPhoto =
      navbarProfileData?.profileImage || globalProfile?.profilePic || globalProfile?.profilePhoto;
    if (level <= 1 && accountPhoto) return accountPhoto;
    return null;
  };

  const currentPhoto = getPhotoForLevel(imgFallbackLevel);
  const isApproved =
    String(verificationStatus).toLowerCase() === "approved" ||
    String(verificationStatus).toLowerCase() === "verified";

  // Dynamic Rank & XP data
  const currentXP = stats?.xp ?? 30;
  const rankResult = calculateSeniorMentorRank(currentXP);

  // Format domain strings
  const formatDomainLabel = (key: string) => {
    const found = DOMAIN_OPTIONS.find((d) => d.value === key);
    if (found) return found.label;
    const foundArea = HELP_AREA_OPTIONS.find((h) => h.value === key);
    if (foundArea) return foundArea.label;
    return key
      .replace(/_/g, " ")
      .split(" ")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");
  };

  return (
    <div className="space-y-6 font-sans pb-16 animate-fadeIn">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#4a3728] text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-sm font-bold animate-slideUp">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Mode Control Header / Top Actions Bar */}
      <div className="flex items-center justify-between flex-wrap gap-4 px-1 pb-2 border-b border-[#e0d8cf]">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl shadow-sm flex items-center justify-center bg-[#4a3728] text-white">
            {isEditMode ? <Pencil className="w-5 h-5 text-white" /> : <User className="w-5 h-5 text-white" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-extrabold tracking-tight text-[#4a3728]">
                {isEditMode ? "Edit Profile" : "Senior Mentor Profile"}
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold tracking-wide ${
                  isEditMode
                    ? "bg-[#fffbeb] text-[#d97706] border border-[#fde68a]"
                    : "bg-[#fbf7f3] text-[#7a5c3e] border border-[#e0d8cf]"
                }`}
              >
                {isEditMode ? "Editing Configuration" : "Public View"}
              </span>
            </div>
            <p className="text-xs font-medium text-[#8a7a6a] mt-0.5">
              {isEditMode
                ? "Update your professional credentials, configuration values, and bio."
                : "Public / read-only view of your verified Senior Mentor portfolio."}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5">
          {isEditMode ? (
            <>
              <button
                type="button"
                onClick={handleCancelEditMode}
                disabled={isSaving}
                className="px-4 py-2 rounded-xl text-xs font-bold border border-[#e0d8cf] text-[#7a5c3e] bg-white hover:bg-[#f6ede8] transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveProfile}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-[#4a3728] text-white hover:bg-[#382a1e] shadow-xs transition disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Save Changes</span>
                  </>
                )}
              </button>
            </>
          ) : (
            isOwner && (
              <button
                type="button"
                onClick={handleEnterEditMode}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#4a3728] text-white hover:bg-[#684e3a] shadow-xs transition"
              >
                <Pencil className="w-4 h-4" />
                <span>Edit Profile</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Global Section Error Alert */}
      {sectionError && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{sectionError}</span>
          </div>
          <button onClick={() => setSectionError(null)} className="underline text-[11px] font-bold">
            Dismiss
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 1: VIEW MODE (Read-Only Portfolio)                                   */}
      {/* ========================================================================= */}
      {!isEditMode && (
        <div className="space-y-4 sm:space-y-5 animate-fadeIn">
          {/* Identity Header Card */}
          <div className="bg-white p-4 sm:p-6 rounded-3xl border border-[#e0d8cf] shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6">
              <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-4 sm:gap-5">
                {/* Avatar block */}
                <div className="relative shrink-0">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden shadow-sm border-2 border-[#e0d8cf] bg-[#fbf7f3]">
                    {currentPhoto ? (
                      <img
                        src={currentPhoto}
                        alt={fullName}
                        className="w-full h-full object-cover"
                        onError={() => setImgFallbackLevel((prev) => prev + 1)}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-[#4a3728] text-white font-extrabold text-2xl">
                        {initials}
                      </div>
                    )}
                  </div>
                  {isApproved && (
                    <div
                      className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#4a3728] border-2 border-white flex items-center justify-center text-white text-xs shadow-xs"
                      title="Verified Senior Mentor"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>

                {/* Identity Info */}
                <div className="space-y-1">
                  <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                    <h1 className="text-xl sm:text-2xl font-black text-[#4a3728] tracking-tight">
                      {fullName || "Nisita Chandel"}
                    </h1>
                    <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[11px] sm:text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Verified Senior Mentor
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-[#7a5c3e]">
                    {currentRole || "Senior Software Engineer"}{" "}
                    {currentCompany ? `@ ${currentCompany}` : "@ Throne8 Technologies"}
                  </p>
                  <p className="text-[11px] sm:text-xs text-[#8a7a6a] font-medium">
                    {experienceLevel ? `${experienceLevel.toUpperCase()} LEVEL` : "SENIOR LEVEL"} ·{" "}
                    {yearsOfExperience ?? 7} Years of Experience
                  </p>
                </div>
              </div>
            </div>

            {/* Performance Metrics Bar (4 Cards) */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3 mt-5 pt-5 sm:mt-6 sm:pt-6 border-t border-[#f0e8df]">
              <div className="p-3 sm:p-3.5 rounded-2xl bg-[#fbf7f3] border border-[#e0d8cf] text-center">
                <div className="text-lg sm:text-xl font-extrabold text-[#4a3728]">
                  {stats?.completedSessions ?? 3}
                </div>
                <div className="text-[10px] sm:text-[11px] font-bold text-[#8a7a6a] uppercase tracking-wider mt-0.5">
                  Completed Sessions
                </div>
              </div>

              <div className="p-3 sm:p-3.5 rounded-2xl bg-[#fbf7f3] border border-[#e0d8cf] text-center">
                <div className="text-lg sm:text-xl font-extrabold text-[#4a3728]">
                  {stats?.juniorsHelped ?? 1}
                </div>
                <div className="text-[10px] sm:text-[11px] font-bold text-[#8a7a6a] uppercase tracking-wider mt-0.5">
                  Junior Helped
                </div>
              </div>

              <div className="p-3 sm:p-3.5 rounded-2xl bg-[#fbf7f3] border border-[#e0d8cf] text-center">
                <div className="text-lg sm:text-xl font-extrabold text-[#d97706] flex items-center justify-center gap-1">
                  <span>{stats?.averageRating ? Number(stats.averageRating).toFixed(1) : "4.5"}</span>
                  <span className="text-xs sm:text-sm">★</span>
                </div>
                <div className="text-[10px] sm:text-[11px] font-bold text-[#8a7a6a] uppercase tracking-wider mt-0.5">
                  Rating
                </div>
              </div>

              <div className="p-3 sm:p-3.5 rounded-2xl bg-[#fbf7f3] border border-[#e0d8cf] text-center">
                <div className="text-lg sm:text-xl font-extrabold text-[#4a3728]">
                  {stats?.totalReviews ?? 2}
                </div>
                <div className="text-[10px] sm:text-[11px] font-bold text-[#8a7a6a] uppercase tracking-wider mt-0.5">
                  Reviews
                </div>
              </div>
            </div>
          </div>

          {/* Rank & Experience (XP) Card */}
          <div className="bg-white p-4 sm:p-6 rounded-3xl border border-[#e0d8cf] shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3 sm:gap-3.5">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#4a3728] text-[#c9932a] flex items-center justify-center font-bold text-base sm:text-lg shadow-xs shrink-0">
                  ⚡
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-extrabold text-[#4a3728]">Senior Mentor Rank & XP</h3>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-[#4a3728] text-[#fbf7f3] tracking-wide uppercase">
                      {rankResult.name} Rank
                    </span>
                  </div>
                  <p className="text-xs text-[#8a7a6a] font-medium mt-0.5">
                    Earn XP by completing sessions, guiding new juniors, and receiving positive feedback.
                  </p>
                </div>
              </div>

              <div className="text-left sm:text-right shrink-0">
                <div className="text-lg font-extrabold text-[#4a3728]">
                  {currentXP}{" "}
                  <span className="text-xs font-bold text-[#8a7a6a]">
                    / {rankResult.nextRankMinXP ?? 100} XP
                  </span>
                </div>
                <div className="text-xs font-bold text-[#c9932a]">
                  {rankResult.nextRankName ? `Progress toward ${rankResult.nextRankName}` : "Max Rank Achieved"}
                </div>
              </div>
            </div>

            {/* XP Progress Bar */}
            <div className="space-y-1.5">
              <div className="w-full bg-[#f6ede8] h-3 rounded-full overflow-hidden border border-[#e0d8cf]">
                <div
                  className="bg-gradient-to-r from-[#4a3728] via-[#7a5c3e] to-[#c9932a] h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(0, rankResult.progress))}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] font-semibold text-[#8a7a6a]">
                <span>{rankResult.progress}% Progress</span>
                <span>
                  {rankResult.xpNeededForNextRank > 0
                    ? `${rankResult.xpNeededForNextRank} XP needed for ${rankResult.nextRankName}`
                    : "Rank Complete"}
                </span>
              </div>
            </div>

            {/* Unlocked Rank Perks Summary */}
            <div className="pt-3 border-t border-[#f0e8df] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-[#8a7a6a] uppercase tracking-wider">
                  Active Rank Perks:
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#fbf7f3] border border-[#e0d8cf] font-bold text-[#4a3728]">
                  <Eye className="w-3.5 h-3.5 text-[#7a5c3e]" />
                  <span>{rankResult.perks.visibility} Visibility</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#fbf7f3] border border-[#e0d8cf] font-bold text-[#4a3728]">
                  <Users className="w-3.5 h-3.5 text-[#7a5c3e]" />
                  <span>Up to {rankResult.perks.groupCapacity} Mentees</span>
                </span>
              </div>
              <div className="text-[11px] font-semibold text-[#8a7a6a]">
                Manage via <span className="font-bold text-[#4a3728]">Rank & XP</span> in sidebar
              </div>
            </div>
          </div>

          {/* Badges & Achievements Section */}
          <BadgesAchievementsSection
            mentorId={mentorId}
            stats={stats}
          />

          {/* About Me Section Card */}
          <div className="bg-white p-6 rounded-3xl border border-[#e0d8cf] shadow-sm space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase text-[#a08070] tracking-wider">About Me</h3>
            <p className="text-sm leading-relaxed text-[#4a3728] font-medium whitespace-pre-wrap">
              {shortBio || (
                <span className="text-[#8a7a6a] italic">
                  Hi! I'm Nisita. I have spent the last 7 years architecting resilient backend services and delightful frontend applications. My goal as a Senior Mentor is to help you break through technical barriers, understand complex system design trade-offs, and accelerate your engineering career with confidence and clarity.
                </span>
              )}
            </p>
          </div>

          {/* Domains & Technologies Grid (Read-Only Chips) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Domain Expertise */}
            <div className="bg-white p-6 rounded-3xl border border-[#e0d8cf] shadow-sm space-y-3">
              <h3 className="text-xs font-extrabold uppercase text-[#a08070] tracking-wider">
                Domain Expertise
              </h3>
              <div className="flex flex-wrap gap-2">
                {/* Primary expertise + help areas */}
                <span className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#fbf7f3] text-[#4a3728] border border-[#e0d8cf]">
                  {formatDomainLabel(primaryExpertise || "web_development")}
                </span>
                {helpAreas && helpAreas.length > 0 ? (
                  helpAreas.map((area, idx) => (
                    <span
                      key={idx}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#fbf7f3] text-[#4a3728] border border-[#e0d8cf]"
                    >
                      {formatDomainLabel(area)}
                    </span>
                  ))
                ) : (
                  <>
                    <span className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#fbf7f3] text-[#4a3728] border border-[#e0d8cf]">
                      System Design
                    </span>
                    <span className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#fbf7f3] text-[#4a3728] border border-[#e0d8cf]">
                      Career Guidance
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Technologies */}
            <div className="bg-white p-6 rounded-3xl border border-[#e0d8cf] shadow-sm space-y-3">
              <h3 className="text-xs font-extrabold uppercase text-[#a08070] tracking-wider">
                Technologies
              </h3>
              <div className="flex flex-wrap gap-2">
                {technologies && technologies.length > 0 ? (
                  technologies.map((tech, idx) => (
                    <span
                      key={idx}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#f6ede8] text-[#7a5c3e] border border-[#e0d8cf]"
                    >
                      {tech}
                    </span>
                  ))
                ) : (
                  <>
                    <span className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#f6ede8] text-[#7a5c3e] border border-[#e0d8cf]">
                      React
                    </span>
                    <span className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#f6ede8] text-[#7a5c3e] border border-[#e0d8cf]">
                      TypeScript
                    </span>
                    <span className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#f6ede8] text-[#7a5c3e] border border-[#e0d8cf]">
                      Node.js
                    </span>
                    <span className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#f6ede8] text-[#7a5c3e] border border-[#e0d8cf]">
                      Next.js
                    </span>
                    <span className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#f6ede8] text-[#7a5c3e] border border-[#e0d8cf]">
                      Docker
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Education & Credentials (Read-Only) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white p-6 rounded-3xl border border-[#e0d8cf] shadow-sm space-y-3">
              <h3 className="text-xs font-extrabold uppercase text-[#a08070] tracking-wider">
                Education & Background
              </h3>
              <div>
                <p className="text-sm font-bold text-[#4a3728]">
                  {degree || "B.Tech"} in {fieldOfStudy || "Computer Science & Engineering"}
                </p>
                <p className="text-xs font-semibold text-[#7a5c3e] mt-0.5">
                  {college || "Indian Institute of Information Technology"} · Class of {graduationYear || "2019"}
                </p>
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-[#e0d8cf] shadow-sm space-y-3">
              <h3 className="text-xs font-extrabold uppercase text-[#a08070] tracking-wider">
                Verified Social Links
              </h3>
              <div className="flex items-center gap-3 flex-wrap">
                {linkedinUrl && (
                  <a
                    href={linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#fbf7f3] border border-[#e0d8cf] text-xs font-bold text-[#4a3728] hover:bg-[#f6ede8]"
                  >
                    <Linkedin className="w-3.5 h-3.5 text-[#0a66c2]" />
                    <span>LinkedIn</span>
                  </a>
                )}
                {githubUrl && (
                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#fbf7f3] border border-[#e0d8cf] text-xs font-bold text-[#4a3728] hover:bg-[#f6ede8]"
                  >
                    <Github className="w-3.5 h-3.5" />
                    <span>GitHub</span>
                  </a>
                )}
                {portfolioUrl && (
                  <a
                    href={portfolioUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-[#fbf7f3] border border-[#e0d8cf] text-xs font-bold text-[#4a3728] hover:bg-[#f6ede8]"
                  >
                    <Globe className="w-3.5 h-3.5 text-[#c9932a]" />
                    <span>Portfolio</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 2: EDIT MODE (Editable Form State)                                    */}
      {/* ========================================================================= */}
      {isEditMode && (
        <div className="space-y-5 animate-fadeIn">
          {/* Identity Section (Editable) */}
          <div className="bg-white p-6 rounded-3xl border border-[#e0d8cf] shadow-sm space-y-5">
            <h3 className="text-xs font-extrabold uppercase text-[#a08070] tracking-wider">
              Profile Identity & Photo
            </h3>

            <div className="flex flex-col sm:flex-row sm:items-start gap-6">
              {/* Photo Upload & Preview Controls */}
              <div className="relative shrink-0 flex flex-col items-center">
                <div className="w-24 h-24 rounded-2xl overflow-hidden shadow-sm border-2 border-[#e0d8cf] bg-[#fbf7f3] relative group">
                  {currentPhoto ? (
                    <img
                      src={currentPhoto}
                      alt={fullName}
                      className="w-full h-full object-cover"
                      onError={() => setImgFallbackLevel((prev) => prev + 1)}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-[#4a3728] text-white font-extrabold text-2xl">
                      {initials}
                    </div>
                  )}

                  {/* Photo Action Overlay */}
                  <label
                    className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white cursor-pointer transition-opacity"
                    title="Change Profile Photo"
                  >
                    <Camera className="w-5 h-5 mb-1" />
                    <span className="text-[10px] font-bold">Change</span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={onAvatarFileSelected}
                    />
                  </label>
                </div>

                <div className="flex items-center gap-2 mt-2.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-[11px] font-bold text-[#4a3728] hover:underline flex items-center gap-1"
                  >
                    <Camera className="w-3 h-3" /> Upload Photo
                  </button>
                  {currentPhoto && (
                    <>
                      <span className="text-[#e0d8cf]">·</span>
                      <button
                        type="button"
                        onClick={handleAvatarRemove}
                        className="text-[11px] font-bold text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Identity Form Fields */}
              <div className="flex-1 space-y-3.5">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase text-[#a08070] tracking-wider mb-1">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={draftFullName}
                    onChange={(e) => setDraftFullName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#e0d8cf] bg-[#fbf7f3] text-sm font-bold text-[#4a3728] focus:border-[#4a3728] focus:ring-1 focus:ring-[#4a3728] outline-none transition"
                    placeholder="e.g. Nisita Chandel"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase text-[#a08070] tracking-wider mb-1">
                      Current Role
                    </label>
                    <input
                      type="text"
                      value={draftRole}
                      onChange={(e) => setDraftRole(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#e0d8cf] bg-[#fbf7f3] text-sm font-medium text-[#4a3728] focus:border-[#4a3728] focus:ring-1 focus:ring-[#4a3728] outline-none transition"
                      placeholder="e.g. Senior Software Engineer"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase text-[#a08070] tracking-wider mb-1">
                      Current Company
                    </label>
                    <input
                      type="text"
                      value={draftCompany}
                      onChange={(e) => setDraftCompany(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#e0d8cf] bg-[#fbf7f3] text-sm font-medium text-[#4a3728] focus:border-[#4a3728] focus:ring-1 focus:ring-[#4a3728] outline-none transition"
                      placeholder="e.g. Throne8 Technologies"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Mentor Configuration / Metrics Fields */}
          <div className="bg-white p-6 rounded-3xl border border-[#e0d8cf] shadow-sm space-y-4">
            <h3 className="text-xs font-extrabold uppercase text-[#a08070] tracking-wider">
              Mentor Configuration
            </h3>
            <p className="text-xs text-[#8a7a6a]">
              These configuration values power your mentorship offerings and public badge presentation.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {/* Level Dropdown */}
              <div>
                <label className="block text-[11px] font-extrabold uppercase text-[#a08070] tracking-wider mb-1">
                  Experience Level
                </label>
                <select
                  value={draftExpLevel}
                  onChange={(e) => setDraftExpLevel(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#e0d8cf] bg-[#fbf7f3] text-xs font-bold text-[#4a3728] outline-none focus:border-[#4a3728] focus:ring-1 focus:ring-[#4a3728] transition"
                >
                  {EXPERIENCE_LEVEL_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Years of Experience Input */}
              <div>
                <label className="block text-[11px] font-extrabold uppercase text-[#a08070] tracking-wider mb-1">
                  Years of Experience
                </label>
                <input
                  type="number"
                  min="0"
                  max="60"
                  value={draftYearsExp}
                  onChange={(e) => setDraftYearsExp(Number(e.target.value))}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#e0d8cf] bg-[#fbf7f3] text-xs font-bold text-[#4a3728] outline-none focus:border-[#4a3728] focus:ring-1 focus:ring-[#4a3728] transition"
                />
              </div>
            </div>
          </div>

          {/* Rank & XP Context Card (Read-Only Synchronization during Edit) */}
          <div className="bg-[#fbf7f3] p-5 rounded-3xl border border-[#e0d8cf] shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#4a3728] text-[#c9932a] flex items-center justify-center font-bold text-base shadow-xs">
                  ⚡
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-[#4a3728]">Rank & Experience (Synchronized)</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[#4a3728] text-white tracking-wide uppercase">
                      {rankResult.name} Rank
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8a7a6a]">
                    Your XP is managed via session completion and ratings. Profile edits will not reset your XP.
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-sm font-extrabold text-[#4a3728]">{currentXP} XP</span>
                <span className="text-xs text-[#8a7a6a]"> / {rankResult.nextRankMinXP ?? 100} XP ({rankResult.progress}% → {rankResult.nextRankName})</span>
              </div>
            </div>
            {/* Synchronized progress bar */}
            <div className="w-full bg-white h-2 rounded-full overflow-hidden border border-[#e0d8cf]">
              <div
                className="bg-gradient-to-r from-[#4a3728] to-[#c9932a] h-full rounded-full"
                style={{ width: `${Math.min(100, Math.max(0, rankResult.progress))}%` }}
              />
            </div>
            <div className="flex items-center justify-between pt-1 text-[11px] text-[#8a7a6a] font-medium">
              <span>{rankResult.perks.visibility} Visibility • Up to {rankResult.perks.groupCapacity} Mentees</span>
              <span>Manage in Rank & XP sidebar</span>
            </div>
          </div>

          {/* Badges & Achievements Section */}
          <BadgesAchievementsSection
            mentorId={mentorId}
            stats={stats}
          />

          {/* About Me (Bio Textarea) */}
          <div className="bg-white p-6 rounded-3xl border border-[#e0d8cf] shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-extrabold uppercase text-[#a08070] tracking-wider">
                About Me / Bio <span className="text-red-500">*</span>
              </label>
              <span
                className={`text-[11px] font-bold ${
                  draftBio.length < 50 || draftBio.length > 1000
                    ? "text-amber-600"
                    : "text-emerald-700"
                }`}
              >
                {draftBio.length} / 1000 characters (min 50)
              </span>
            </div>

            <textarea
              rows={4}
              value={draftBio}
              onChange={(e) => setDraftBio(e.target.value)}
              className="w-full p-4 rounded-2xl border border-[#e0d8cf] bg-[#fbf7f3] text-sm leading-relaxed text-[#4a3728] font-medium outline-none focus:border-[#4a3728] focus:ring-2 focus:ring-[#4a3728]/10 transition"
              placeholder="Write a clear, inspiring bio describing your background, architecture experience, and how you help junior mentees..."
            />
            <p className="text-[11px] text-[#8a7a6a]">
              Make sure to provide at least 50 characters describing your real-world experience.
            </p>
          </div>

          {/* Domains & Technologies Editable Chips */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Domain Expertise (Editable Chips) */}
            <div className="bg-white p-6 rounded-3xl border border-[#e0d8cf] shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-xs font-extrabold uppercase text-[#a08070] tracking-wider block">
                    Domain & Help Areas
                  </label>
                  <span className="text-[11px] text-[#8a7a6a]">Select 3 to 7 mentorship domains</span>
                </div>
                {!showAddDomain && draftHelpAreas.length < 7 && (
                  <button
                    type="button"
                    onClick={() => setShowAddDomain(true)}
                    className="text-xs font-bold text-[#c9932a] hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                )}
              </div>

              {/* Editable Domain Chips */}
              <div className="flex flex-wrap gap-2">
                {draftHelpAreas.map((area, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#fbf7f3] text-[#4a3728] border border-[#e0d8cf]"
                  >
                    <span>{formatDomainLabel(area)}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveDomain(idx)}
                      className="w-4 h-4 rounded-full flex items-center justify-center text-[#8a7a6a] hover:text-red-600 hover:bg-red-50 transition"
                      title="Remove domain"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>

              {/* Add Domain Selector */}
              {showAddDomain && (
                <div className="p-3 bg-[#fbf7f3] rounded-2xl border border-[#e0d8cf] space-y-2 mt-2">
                  <span className="text-[11px] font-bold text-[#4a3728] block">Select Domain to Add</span>
                  <div className="flex items-center gap-2">
                    <select
                      value={newDomainInput}
                      onChange={(e) => setNewDomainInput(e.target.value)}
                      className="flex-1 px-3 py-1.5 rounded-xl border border-[#e0d8cf] bg-white text-xs font-semibold text-[#4a3728] outline-none"
                    >
                      <option value="">-- Choose Domain --</option>
                      {HELP_AREA_OPTIONS.filter((h) => !draftHelpAreas.includes(h.value)).map((h) => (
                        <option key={h.value} value={h.value}>
                          {h.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleAddDomain(newDomainInput)}
                      disabled={!newDomainInput}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#4a3728] text-white disabled:opacity-50"
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddDomain(false)}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-[#7a5c3e]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Technologies (Editable Chips) */}
            <div className="bg-white p-6 rounded-3xl border border-[#e0d8cf] shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <label className="text-xs font-extrabold uppercase text-[#a08070] tracking-wider block">
                    Technologies
                  </label>
                  <span className="text-[11px] text-[#8a7a6a]">{draftTech.length} / 30 technologies</span>
                </div>
                {!showAddTech && draftTech.length < 30 && (
                  <button
                    type="button"
                    onClick={() => setShowAddTech(true)}
                    className="text-xs font-bold text-[#c9932a] hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                )}
              </div>

              {/* Editable Tech Chips */}
              <div className="flex flex-wrap gap-2">
                {draftTech.map((tech, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#f6ede8] text-[#7a5c3e] border border-[#e0d8cf]"
                  >
                    <span>{tech}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTech(idx)}
                      className="w-4 h-4 rounded-full flex items-center justify-center text-[#8a7a6a] hover:text-red-600 hover:bg-red-50 transition"
                      title="Remove technology"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>

              {/* Add Tech Input & Popular Suggestions */}
              {showAddTech && (
                <div className="p-3 bg-[#fbf7f3] rounded-2xl border border-[#e0d8cf] space-y-2 mt-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newTechInput}
                      onChange={(e) => setNewTechInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddTech(newTechInput);
                        }
                      }}
                      placeholder="e.g. GraphQL, Tailwind CSS"
                      className="flex-1 px-3 py-1.5 rounded-xl border border-[#e0d8cf] bg-white text-xs font-semibold text-[#4a3728] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddTech(newTechInput)}
                      disabled={!newTechInput.trim()}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#4a3728] text-white disabled:opacity-50"
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddTech(false)}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-[#7a5c3e]"
                    >
                      Cancel
                    </button>
                  </div>

                  {/* Suggestions */}
                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    <span className="text-[10px] font-bold text-[#a08070]">Suggestions:</span>
                    {POPULAR_TECH_SUGGESTIONS.filter(
                      (s) => !draftTech.some((t) => t.toLowerCase() === s.toLowerCase())
                    )
                      .slice(0, 5)
                      .map((sugg) => (
                        <button
                          key={sugg}
                          type="button"
                          onClick={() => handleAddTech(sugg)}
                          className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white border border-[#e0d8cf] text-[#7a5c3e] hover:bg-[#4a3728] hover:text-white transition"
                        >
                          + {sugg}
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Education & Social Links Edit Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Education Fields */}
            <div className="bg-white p-6 rounded-3xl border border-[#e0d8cf] shadow-sm space-y-3">
              <h3 className="text-xs font-extrabold uppercase text-[#a08070] tracking-wider">
                Education & Background
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase text-[#a08070] tracking-wider mb-1">
                    College / University
                  </label>
                  <input
                    type="text"
                    value={draftCollege}
                    onChange={(e) => setDraftCollege(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#e0d8cf] bg-[#fbf7f3] text-xs font-medium text-[#4a3728] outline-none"
                    placeholder="e.g. IIIT Allahabad"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase text-[#a08070] tracking-wider mb-1">
                      Degree
                    </label>
                    <input
                      type="text"
                      value={draftDegree}
                      onChange={(e) => setDraftDegree(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#e0d8cf] bg-[#fbf7f3] text-xs font-medium text-[#4a3728] outline-none"
                      placeholder="e.g. B.Tech"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase text-[#a08070] tracking-wider mb-1">
                      Graduation Year
                    </label>
                    <input
                      type="number"
                      value={draftGradYear}
                      onChange={(e) => setDraftGradYear(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-xl border border-[#e0d8cf] bg-[#fbf7f3] text-xs font-medium text-[#4a3728] outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Social Links Fields */}
            <div className="bg-white p-6 rounded-3xl border border-[#e0d8cf] shadow-sm space-y-3">
              <h3 className="text-xs font-extrabold uppercase text-[#a08070] tracking-wider">
                Professional Social Links
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase text-[#a08070] tracking-wider mb-1">
                    LinkedIn Profile URL
                  </label>
                  <input
                    type="text"
                    value={draftLinkedin}
                    onChange={(e) => setDraftLinkedin(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#e0d8cf] bg-[#fbf7f3] text-xs font-medium text-[#4a3728] outline-none"
                    placeholder="https://www.linkedin.com/in/username"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold uppercase text-[#a08070] tracking-wider mb-1">
                    GitHub URL (optional)
                  </label>
                  <input
                    type="text"
                    value={draftGithub}
                    onChange={(e) => setDraftGithub(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#e0d8cf] bg-[#fbf7f3] text-xs font-medium text-[#4a3728] outline-none"
                    placeholder="https://github.com/username"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Actions Bar */}
          <div className="flex items-center justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={handleCancelEditMode}
              disabled={isSaving}
              className="px-5 py-2.5 rounded-xl text-xs font-bold border border-[#e0d8cf] text-[#7a5c3e] bg-white hover:bg-[#f6ede8] transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveProfile}
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold bg-[#4a3728] text-white hover:bg-[#382a1e] shadow-xs transition disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Profile Photo Preview & Confirmation Modal */}
      {avatarModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-[#e0d8cf] animate-scaleUp">
            <h3 className="text-base font-extrabold text-[#4a3728] mb-1">
              Preview New Profile Photo
            </h3>
            <p className="text-xs text-[#8a7a6a] mb-5">
              Confirm your new Senior Mentor avatar photo.
            </p>

            {avatarError && (
              <p className="text-red-500 text-xs font-bold mb-3">{avatarError}</p>
            )}

            <div className="flex flex-col items-center justify-center py-2">
              <div className="w-32 h-32 rounded-2xl overflow-hidden shadow-md border-4 border-[#e0d8cf] mb-3 relative bg-[#fbf7f3]">
                {avatarPreviewUrl ? (
                  <img src={avatarPreviewUrl} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-3xl font-bold text-[#a08070]">
                    {initials}
                  </div>
                )}
              </div>
              <p className="text-xs font-bold text-[#4a3728]">{selectedAvatarFile?.name}</p>
              <p className="text-[11px] font-medium text-[#a08070] mt-0.5">
                {selectedAvatarFile ? `${(selectedAvatarFile.size / (1024 * 1024)).toFixed(2)} MB` : ""}
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#f0e8df] mt-4">
              <button
                type="button"
                onClick={closeAvatarModal}
                disabled={uploadingAvatar}
                className="px-4 py-2 rounded-xl text-xs font-bold border border-[#e0d8cf] text-[#7a5c3e] hover:bg-[#fbf7f3] transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmAvatarUpload}
                disabled={uploadingAvatar}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-bold bg-[#4a3728] text-white hover:bg-[#684e3a] shadow-xs transition disabled:opacity-50"
              >
                {uploadingAvatar ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Confirm & Upload</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
