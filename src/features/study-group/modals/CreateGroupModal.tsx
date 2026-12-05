//src/features/study-group/modals/StudySidebar.tsx
// CreateGroupModal.tsx - Next.js TypeScript Version
'use client';

import React, { useEffect, useState } from 'react';
import {
  X,
  CheckCircle,
  Download,
  Copy,
  Share2,
  Users,
  Target,
  Globe,
  Lock,
  Camera,
  CameraOff,
  QrCode,
  Link2,
  Loader2,
  RefreshCw,
  UserPlus,
  Crown,
  Plus,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/core/store/store.hooks';
import {
  selectApiError,
  selectApiLoading,
  selectShareInviteLink,
  selectShareInviteLinkLoading,
  selectShareQRCode,
  selectShareQRCodeLoading,
  selectShareSocialLinks,
  selectShareSocialLinksLoading,
} from '@/hooks/studyGroup/features/groups/groupsSlice';
import { CreateGroupData, GroupCategory, GroupVisibility } from '@/lib/api/studyGroup.service';
import { createGroupSchema } from '@/features/study-group/validators/group.validation';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useProfileData } from '@/features/profile/hooks/useProfileData';
import { createGroupThunk } from '@/hooks/studyGroup/features/groups/group.thunks';
import {
  generateInviteLinkThunk,
  generateQRCodeThunk,
  fetchSocialShareLinksThunk,
} from '@/hooks/studyGroup/features/groups/group.thunks';

// ==========================================
// TYPE DEFINITIONS
// ==========================================

type ModalStep = 'form' | 'success';
type Visibility = 'public' | 'private';

interface FormData {
  title: string;
  description: string;
  category: GroupCategory | '';
  visibility: GroupVisibility;
  capacity: number | ''; // '' while the user is typing/clearing the field
  goalHours: number | ''; // '' while the user is typing/clearing the field
  tags: string[];
  cameraOn: boolean;
  attendanceRequired: boolean;
  attendanceAvg: number;
}

interface CreateGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGroupCreated?: (formData: FormData, groupLink: string) => void;
}

// Fields that can show an inline (red) error
type FieldKey = 'title' | 'description' | 'category' | 'goalHours' | 'capacity';
type FieldErrors = Partial<Record<FieldKey, string>>;

// Display order + element ids, used to focus the first invalid field
const FIELD_ORDER: FieldKey[] = ['title', 'description', 'category', 'goalHours', 'capacity'];
const FIELD_ID: Record<FieldKey, string> = {
  title: 'cg-title',
  description: 'cg-desc',
  category: 'cg-category',
  goalHours: 'cg-goal',
  capacity: 'cg-capacity',
};

// ==========================================
// NUMBER FIELD HELPERS
// ==========================================

const GOAL_MIN = 1;
const GOAL_MAX = 24;
const GOAL_DEFAULT = 8;
const CAPACITY_MIN = 5;
const CAPACITY_MAX = 100;
const CAPACITY_DEFAULT = 20;

// Turns raw input text into number | '' so the field can be fully cleared
const parseNumberInput = (raw: string): number | '' => {
  const digits = raw.replace(/[^\d]/g, '');
  return digits === '' ? '' : parseInt(digits, 10);
};

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

// ==========================================
// SHARED STYLES + SMALL BUILDING BLOCKS
// ==========================================

const INPUT_BASE =
  'w-full rounded-xl border px-3 py-2.5 text-base sm:text-sm text-[#4a3728] placeholder:text-[#4a3728]/40 focus:outline-none focus:ring-2';
const INPUT_OK =
  'border-[#d4c4b5] bg-white focus:border-[#8b7355] focus:ring-[#8b7355]/25';
const INPUT_ERR =
  'border-red-500 bg-red-50 focus:border-red-500 focus:ring-red-500/25';

const Label = ({
  children,
  htmlFor,
  hint,
}: {
  children: React.ReactNode;
  htmlFor?: string;
  hint?: string;
}) => (
  <label htmlFor={htmlFor} className="mb-1.5 flex items-baseline justify-between text-xs font-semibold text-[#4a3728]">
    <span>{children}</span>
    {hint && <span className="font-normal text-[#8b7355]">{hint}</span>}
  </label>
);

const FieldError = ({ message }: { message?: string }) =>
  message ? (
    <p role="alert" className="mt-1 text-xs font-medium text-red-600">
      {message}
    </p>
  ) : null;

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="space-y-3">
    <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#8b7355]">{title}</h3>
    {children}
  </section>
);

const Switch = ({
  icon,
  title,
  description,
  active,
  onToggle,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  active: boolean;
  onToggle: () => void;
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={active}
    onClick={onToggle}
    className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#ece3da] bg-[#fdf9f6] px-3 py-3 text-left transition hover:bg-[#f6ede8]"
  >
    <span className="flex items-center gap-3">
      <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-lg bg-[#f3ece4] text-[#6b4e3d]">
        {icon}
      </span>
      <span>
        <span className="block text-sm font-semibold text-[#4a3728]">{title}</span>
        <span className="block text-xs text-[#8b7355]">{description}</span>
      </span>
    </span>
    <span
      className={`relative h-6 w-11 flex-shrink-0 rounded-full transition ${
        active ? 'bg-[#6b4e3d]' : 'bg-[#d4c4b8]'
      }`}
    >
      <span
        className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all ${
          active ? 'left-6' : 'left-1'
        }`}
      />
    </span>
  </button>
);

// Shared dialog shell: bottom sheet on phones, centered card on larger screens.
// The overlay starts below the 65px navbar (and right of the 18rem sidebar on lg+),
// so the navbar and sidebar stay clear and clickable while the modal is open.
const Shell = ({
  title,
  subtitle,
  icon,
  onClose,
  maxWidth = 'sm:max-w-2xl',
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  onClose: () => void;
  maxWidth?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) => (
  <div className="fixed inset-x-0 bottom-0 top-[65px] z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-4 lg:left-72">
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={`flex max-h-full w-full flex-col overflow-hidden rounded-t-2xl border border-[#ece3da] bg-white shadow-2xl sm:max-h-[85vh] sm:rounded-2xl ${maxWidth}`}
    >
      {/* Header */}
      <div className="flex flex-shrink-0 items-center justify-between border-b border-[#ece3da] px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-[#6b4e3d] to-[#4a3728] text-white">
            {icon}
          </div>
          <div>
            <h2 className="text-lg font-bold leading-tight text-[#2a1810]">{title}</h2>
            {subtitle && <p className="text-xs text-[#8b7355]">{subtitle}</p>}
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label="Close"
          className="grid h-8 w-8 place-items-center rounded-lg text-[#8b7355] transition hover:bg-[#f6ede8]"
        >
          <X size={18} />
        </button>
      </div>

      {/* Scrollable body */}
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>

      {/* Fixed footer */}
      {footer && <div className="flex-shrink-0 border-t border-[#ece3da] bg-white px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">{footer}</div>}
    </div>
  </div>
);

// ==========================================
// COMPONENT
// ==========================================

const CreateGroupModal: React.FC<CreateGroupModalProps> = ({
  isOpen,
  onClose,
  onGroupCreated,
}) => {
  const dispatch = useAppDispatch();

  // ==========================================
  // STATE
  // ==========================================

  const [step, setStep] = useState<ModalStep>('form');
  const [createdGroupId, setCreatedGroupId] = useState<string>('');
  const [formData, setFormData] = useState<FormData>({
    title: '',
    description: '',
    category: '',
    visibility: GroupVisibility.PUBLIC,
    capacity: CAPACITY_DEFAULT,
    goalHours: GOAL_DEFAULT,
    tags: [],
    cameraOn: false,
    attendanceRequired: false,
    attendanceAvg: 75,
  });

  const [copied, setCopied] = useState<boolean>(false);
  const [copiedQR, setCopiedQR] = useState<boolean>(false);
  const { user } = useAuth();
  const [error, setError] = useState<string>(''); // general (non-field) errors
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [tagInput, setTagInput] = useState<string>('');
  const [showTags, setShowTags] = useState<boolean>(false);
  const [shareTab, setShareTab] = useState<'link' | 'qr' | 'social'>('link');

  // ==========================================
  // REDUX SELECTORS
  // ==========================================

  const isLoading = useAppSelector(selectApiLoading);
  const apiError = useAppSelector(selectApiError);

  // Share selectors
  const inviteLinkData = useAppSelector(selectShareInviteLink);
  const inviteLinkLoading = useAppSelector(selectShareInviteLinkLoading);
  const qrCodeData = useAppSelector(selectShareQRCode);
  const qrCodeLoading = useAppSelector(selectShareQRCodeLoading);
  const socialLinksData = useAppSelector(selectShareSocialLinks);
  const socialLinksLoading = useAppSelector(selectShareSocialLinksLoading);

  // Derived values — use real API data if available, fallback to empty string
  const inviteLink = inviteLinkData?.inviteLink ?? '';
  const inviteCode = inviteLinkData?.inviteCode ?? '';
  const qrCodeBase64 = qrCodeData?.qrCode ?? '';

  // ==========================================
  // CONSTANTS
  // ==========================================

  const categories = Object.values(GroupCategory);

  // Input class: red when the field has an error
  const inputCls = (key: FieldKey, extra = ''): string =>
    `${INPUT_BASE} ${fieldErrors[key] ? INPUT_ERR : INPUT_OK} ${extra}`.trim();

  const clearFieldError = (key: FieldKey): void => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  // ==========================================
  // EFFECTS
  // ==========================================

  // When step becomes 'success', trigger all 3 share APIs in parallel
  useEffect(() => {
    if (step === 'success' && createdGroupId) {
      dispatch(generateInviteLinkThunk({ groupId: createdGroupId }));
      dispatch(generateQRCodeThunk(createdGroupId));
      dispatch(fetchSocialShareLinksThunk(createdGroupId));
    }
  }, [step, createdGroupId, dispatch]);

  // ==========================================
  // EVENT HANDLERS
  // ==========================================

  const focusFirstInvalid = (errors: FieldErrors): void => {
    const first = FIELD_ORDER.find((k) => errors[k]);
    if (!first) return;
    const el = document.getElementById(FIELD_ID[first]);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      (el as HTMLElement).focus({ preventScroll: true });
    }
  };

  const handleSubmit = async (): Promise<void> => {
    setError('');
    setFieldErrors({});

    const errors: FieldErrors = {};

    // Number fields can be '' while editing, so validate them before the schema
    if (formData.goalHours === '' || formData.goalHours < GOAL_MIN || formData.goalHours > GOAL_MAX) {
      errors.goalHours = `Enter a number between ${GOAL_MIN} and ${GOAL_MAX}`;
    }
    if (formData.capacity === '' || formData.capacity < CAPACITY_MIN || formData.capacity > CAPACITY_MAX) {
      errors.capacity = `Enter a number between ${CAPACITY_MIN} and ${CAPACITY_MAX}`;
    }

    const result = createGroupSchema.safeParse({
      title: formData.title,
      description: formData.description,
      category: (formData.category || undefined) as GroupCategory | undefined,
      visibility: formData.visibility,
      capacity: formData.capacity,
      goalHours: formData.goalHours,
      tags: formData.tags,
    });

    let generalError = '';
    if (!result.success) {
      for (const issue of result.error.errors) {
        const key = issue.path[0] as FieldKey | undefined;
        if (key && FIELD_ORDER.includes(key)) {
          // keep the first message per field (our own range messages win)
          if (!errors[key]) errors[key] = issue.message;
        } else if (!generalError) {
          generalError = issue.message;
        }
      }
    }

    if (Object.keys(errors).length > 0 || generalError || !result.success) {
      setFieldErrors(errors);
      if (generalError) setError(generalError);
      focusFirstInvalid(errors);
      return;
    }

    const response = await dispatch(
      createGroupThunk({
        ...result.data,
        cameraRequired: formData.cameraOn,
        attendanceRequired: formData.attendanceRequired,
        minAttendancePercent: formData.attendanceRequired ? formData.attendanceAvg : undefined,
      } as CreateGroupData)
    );

    if (createGroupThunk.fulfilled.match(response)) {
      const group = response.payload;
      setCreatedGroupId(group.groupId); // save groupId for share APIs
      setStep('success');
      if (onGroupCreated) onGroupCreated(formData, ''); // link will come async
    } else if (createGroupThunk.rejected.match(response)) {
      setError((response.payload as string) || 'Failed to create group. Please try again.');
    }
  };

  const handleAddTag = (): void => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !formData.tags.includes(tag) && formData.tags.length < 10) {
      setFormData({ ...formData, tags: [...formData.tags, tag] });
      setTagInput('');
    }
  };

  const handleRemoveTag = (tag: string): void => {
    setFormData({ ...formData, tags: formData.tags.filter((t) => t !== tag) });
  };

  const handleCopyLink = async (): Promise<void> => {
    if (!inviteLink) return;
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert('Failed to copy. Please copy manually.');
    }
  };

  const handleDownloadQR = (): void => {
    if (!qrCodeBase64) return;
    const link = document.createElement('a');
    link.href = qrCodeBase64;
    link.download = `${formData.title.replace(/\s+/g, '_')}_QR.png`;
    link.click();
  };

  const handleCopyQRLink = async (): Promise<void> => {
    if (!qrCodeData?.inviteLink) return;
    try {
      await navigator.clipboard.writeText(qrCodeData.inviteLink);
      setCopiedQR(true);
      setTimeout(() => setCopiedQR(false), 2000);
    } catch {
      alert('Failed to copy. Please copy manually.');
    }
  };

  const handleRegenerateLink = (): void => {
    if (!createdGroupId) return;
    dispatch(generateInviteLinkThunk({ groupId: createdGroupId }));
  };

  const handleClose = (): void => {
    setStep('form');
    setCreatedGroupId('');
    setFormData({
      title: '',
      description: '',
      category: '',
      visibility: GroupVisibility.PUBLIC,
      capacity: CAPACITY_DEFAULT,
      goalHours: GOAL_DEFAULT,
      tags: [],
      cameraOn: false,
      attendanceRequired: false,
      attendanceAvg: 75,
    });
    setError('');
    setFieldErrors({});
    setShareTab('link');
    setShowTags(false);
    onClose();
  };

  // ==========================================
  // INPUT HANDLERS
  // ==========================================

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, title: e.target.value });
    clearFieldError('title');
  };

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setFormData({ ...formData, description: e.target.value });
    clearFieldError('description');
  };

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFormData({ ...formData, category: e.target.value as GroupCategory });
    clearFieldError('category');
  };

  // Fully editable: the field can be emptied and retyped
  const handleGoalHoursChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, goalHours: parseNumberInput(e.target.value) });
    clearFieldError('goalHours');
  };

  const handleCapacityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, capacity: parseNumberInput(e.target.value) });
    clearFieldError('capacity');
  };

  // Clamp into the allowed range when the user leaves the field
  const handleGoalHoursBlur = () => {
    setFormData((f) => ({
      ...f,
      goalHours: f.goalHours === '' ? GOAL_DEFAULT : clamp(f.goalHours, GOAL_MIN, GOAL_MAX),
    }));
    clearFieldError('goalHours');
  };

  const handleCapacityBlur = () => {
    setFormData((f) => ({
      ...f,
      capacity: f.capacity === '' ? CAPACITY_DEFAULT : clamp(f.capacity, CAPACITY_MIN, CAPACITY_MAX),
    }));
    clearFieldError('capacity');
  };

  const handleAttendanceAvgChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setFormData({ ...formData, attendanceAvg: parseInt(e.target.value) });

  const toggleVisibility = (visibility: GroupVisibility) =>
    setFormData({ ...formData, visibility });

  const toggleCameraOn = () =>
    setFormData({ ...formData, cameraOn: !formData.cameraOn });

  const toggleAttendanceRequired = () =>
    setFormData({ ...formData, attendanceRequired: !formData.attendanceRequired });

  // ==========================================
  // PROFILE
  // ==========================================

  const { userProfileData, fetchUserProfile } = useProfileData();

  useEffect(() => {
    if (user) fetchUserProfile(user.userId);
  }, [user, fetchUserProfile]);

  const leaderName = userProfileData
    ? `${userProfileData.firstName} ${userProfileData.lastName}`.trim()
    : 'Loading...';

  if (!isOpen) return null;

  // ==========================================
  // SUCCESS SCREEN
  // ==========================================

  if (step === 'success') {
    const shareBtn =
      'flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition hover:opacity-90';

    return (
      <Shell
        title="Group created"
        subtitle="Share it so people can join"
        icon={<CheckCircle size={18} />}
        onClose={handleClose}
        maxWidth="sm:max-w-lg"
        footer={
          <div className="flex gap-2">
            <button
              onClick={() => {
                setStep('form');
                setCreatedGroupId('');
              }}
              className="flex-1 rounded-xl border border-[#d4c4b5] px-4 py-2.5 text-sm font-semibold text-[#4a3728] transition hover:bg-[#f6ede8]"
            >
              Create another
            </button>
            <button
              onClick={handleClose}
              className="flex-1 rounded-xl bg-gradient-to-r from-[#4a3728] to-[#6b4e3d] px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:from-[#6b4e3d] hover:to-[#8b6f47]"
            >
              Done
            </button>
          </div>
        }
      >
        <div className="space-y-4 p-5">
          {/* Success banner */}
          <div className="text-center">
            <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-green-50">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
            <h3 className="text-lg font-bold text-[#4a3728]">&quot;{formData.title}&quot; is now live</h3>
            <p className="text-xs text-[#8b7355]">Share with your friends to get them in</p>
          </div>

          {/* Share tabs */}
          <div role="tablist" className="grid grid-cols-3 gap-1 rounded-xl bg-[#f3ece4] p-1">
            {(['link', 'qr', 'social'] as const).map((tab) => (
              <button
                key={tab}
                role="tab"
                aria-selected={shareTab === tab}
                onClick={() => setShareTab(tab)}
                className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                  shareTab === tab
                    ? 'bg-white text-[#4a3728] shadow-sm'
                    : 'text-[#6b5847] hover:text-[#4a3728]'
                }`}
              >
                {tab === 'link' && 'Link'}
                {tab === 'qr' && 'QR code'}
                {tab === 'social' && 'Social'}
              </button>
            ))}
          </div>

          {/* ── TAB: INVITE LINK ── */}
          {shareTab === 'link' && (
            <div className="space-y-3 rounded-xl border border-[#ece3da] bg-[#fdf9f6] p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Link2 size={16} className="text-[#4a3728]" />
                  <p className="text-sm font-semibold text-[#4a3728]">Invite link</p>
                </div>
                <button
                  onClick={handleRegenerateLink}
                  disabled={inviteLinkLoading}
                  className="flex items-center gap-1 text-xs font-semibold text-[#8b7355] hover:text-[#4a3728] disabled:opacity-50"
                >
                  <RefreshCw size={12} className={inviteLinkLoading ? 'animate-spin' : ''} />
                  Regenerate
                </button>
              </div>

              {inviteLinkLoading ? (
                <div className="flex items-center justify-center gap-2 py-4">
                  <Loader2 size={18} className="animate-spin text-[#8b7355]" />
                  <span className="text-sm text-[#6b5847]">Generating link...</span>
                </div>
              ) : inviteLink ? (
                <>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={inviteLink}
                      readOnly
                      className="min-w-0 flex-1 rounded-lg border border-[#d4c4b5] bg-white px-3 py-2 font-mono text-xs text-[#4a3728]"
                    />
                    <button
                      onClick={handleCopyLink}
                      className={`flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-white transition ${
                        copied ? 'bg-green-600' : 'bg-[#6b4e3d] hover:bg-[#4a3728]'
                      }`}
                    >
                      {copied ? <CheckCircle size={16} /> : <Copy size={16} />}
                      <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#6b5847]">
                      Invite code:{' '}
                      <span className="rounded-md border border-[#d4c4b5] bg-white px-2 py-0.5 font-mono font-bold tracking-widest text-[#4a3728]">
                        {inviteCode}
                      </span>
                    </span>
                    {inviteLinkData?.expiresAt ? (
                      <span className="text-orange-600">
                        Expires {new Date(inviteLinkData.expiresAt).toLocaleDateString()}
                      </span>
                    ) : (
                      <span className="text-green-700">Never expires</span>
                    )}
                  </div>
                </>
              ) : (
                <p className="py-2 text-center text-sm text-red-500">
                  Failed to generate link.{' '}
                  <button onClick={handleRegenerateLink} className="font-semibold text-[#6b4e3d] underline">
                    Retry
                  </button>
                </p>
              )}
            </div>
          )}

          {/* ── TAB: QR CODE ── */}
          {shareTab === 'qr' && (
            <div className="space-y-3 rounded-xl border border-[#ece3da] bg-[#fdf9f6] p-4 text-center">
              <p className="text-sm font-semibold text-[#4a3728]">Scan to join</p>

              {qrCodeLoading ? (
                <div className="flex flex-col items-center justify-center gap-2 py-6">
                  <Loader2 size={24} className="animate-spin text-[#8b7355]" />
                  <span className="text-sm text-[#6b5847]">Generating QR code...</span>
                </div>
              ) : qrCodeBase64 ? (
                <>
                  <div className="mx-auto flex h-40 w-40 items-center justify-center rounded-xl border border-[#ece3da] bg-white p-2 shadow-sm">
                    <img src={qrCodeBase64} alt="Group invite QR code" className="h-full w-full object-contain" />
                  </div>

                  {qrCodeData?.inviteLink && (
                    <div className="flex items-center gap-2 rounded-lg border border-[#d4c4b5] bg-white px-3 py-2">
                      <span className="flex-1 truncate font-mono text-xs text-[#4a3728]">
                        {qrCodeData.inviteLink}
                      </span>
                      <button
                        onClick={handleCopyQRLink}
                        aria-label="Copy invite link"
                        className="flex-shrink-0 text-[#8b7355] hover:text-[#4a3728]"
                      >
                        {copiedQR ? <CheckCircle size={14} /> : <Copy size={14} />}
                      </button>
                    </div>
                  )}

                  <button
                    onClick={handleDownloadQR}
                    className="mx-auto flex items-center gap-2 rounded-full bg-[#4a3728] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#6b4e3d]"
                  >
                    <Download size={16} />
                    Download QR
                  </button>
                </>
              ) : (
                <div className="space-y-2 py-4">
                  <QrCode size={48} className="mx-auto text-[#c4b5a5]" />
                  <p className="text-sm text-red-500">
                    Failed to generate QR.{' '}
                    <button
                      onClick={() => dispatch(generateQRCodeThunk(createdGroupId))}
                      className="font-semibold text-[#6b4e3d] underline"
                    >
                      Retry
                    </button>
                  </p>
                </div>
              )}
            </div>
          )}

          {/* ── TAB: SOCIAL SHARE ── */}
          {shareTab === 'social' && (
            <div className="space-y-3">
              {socialLinksLoading ? (
                <div className="flex items-center justify-center gap-2 py-6">
                  <Loader2 size={20} className="animate-spin text-[#8b7355]" />
                  <span className="text-sm text-[#6b5847]">Loading share links...</span>
                </div>
              ) : socialLinksData?.socialLinks ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => window.open(socialLinksData.socialLinks.whatsapp, '_blank')}
                      className={`${shareBtn} bg-[#25D366]`}
                    >
                      <Share2 size={16} /> WhatsApp
                    </button>
                    <button
                      onClick={() => window.open(socialLinksData.socialLinks.telegram, '_blank')}
                      className={`${shareBtn} bg-[#0088cc]`}
                    >
                      <Share2 size={16} /> Telegram
                    </button>
                    <button
                      onClick={() => window.open(socialLinksData.socialLinks.twitter, '_blank')}
                      className={`${shareBtn} bg-[#1DA1F2]`}
                    >
                      <Share2 size={16} /> Twitter / X
                    </button>
                    <button
                      onClick={() => window.open(socialLinksData.socialLinks.facebook, '_blank')}
                      className={`${shareBtn} bg-[#1877F2]`}
                    >
                      <Share2 size={16} /> Facebook
                    </button>
                  </div>

                  {socialLinksData.inviteLink && (
                    <div className="rounded-xl border border-[#ece3da] bg-[#fdf9f6] p-3">
                      <p className="mb-1.5 text-xs text-[#6b5847]">Or copy the link directly</p>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={socialLinksData.inviteLink}
                          readOnly
                          className="min-w-0 flex-1 rounded-lg border border-[#d4c4b5] bg-white px-2 py-1.5 font-mono text-xs text-[#4a3728]"
                        />
                        <button
                          onClick={async () => {
                            await navigator.clipboard.writeText(socialLinksData.inviteLink);
                            setCopied(true);
                            setTimeout(() => setCopied(false), 2000);
                          }}
                          className="rounded-lg bg-[#6b4e3d] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4a3728]"
                        >
                          {copied ? '✓' : 'Copy'}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="py-2 text-center">
                  {/* Fallback: use invite link if social API failed */}
                  {inviteLink ? (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() =>
                          window.open(
                            `https://wa.me/?text=${encodeURIComponent(
                              `Join my study group "${formData.title}"! ${inviteLink}`
                            )}`,
                            '_blank'
                          )
                        }
                        className={`${shareBtn} bg-[#25D366]`}
                      >
                        <Share2 size={16} /> WhatsApp
                      </button>
                      <button
                        onClick={() =>
                          window.open(
                            `https://t.me/share/url?url=${encodeURIComponent(inviteLink)}`,
                            '_blank'
                          )
                        }
                        className={`${shareBtn} bg-[#0088cc]`}
                      >
                        <Share2 size={16} /> Telegram
                      </button>
                    </div>
                  ) : (
                    <p className="text-sm text-red-500">
                      Failed to load social links.{' '}
                      <button
                        onClick={() => dispatch(fetchSocialShareLinksThunk(createdGroupId))}
                        className="font-semibold text-[#6b4e3d] underline"
                      >
                        Retry
                      </button>
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Group summary: compact chips */}
          <div className="flex flex-wrap gap-2 text-xs font-medium text-[#6b5847]">
            <span className="flex items-center gap-1 rounded-full bg-[#f3ece4] px-3 py-1">
              <Users size={13} /> {formData.capacity} members
            </span>
            <span className="flex items-center gap-1 rounded-full bg-[#f3ece4] px-3 py-1">
              <Target size={13} /> {formData.goalHours}h/day
            </span>
            <span className="flex items-center gap-1 rounded-full bg-[#f3ece4] px-3 py-1">
              {formData.visibility === GroupVisibility.PUBLIC ? <Globe size={13} /> : <Lock size={13} />}
              {formData.visibility === GroupVisibility.PUBLIC ? 'Public' : 'Private'}
            </span>
            <span className="flex items-center gap-1 rounded-full bg-[#f3ece4] px-3 py-1">
              {formData.cameraOn ? <Camera size={13} /> : <CameraOff size={13} />}
              Camera {formData.cameraOn ? 'required' : 'optional'}
            </span>
            {formData.category && (
              <span className="rounded-full bg-[#f3ece4] px-3 py-1">{formData.category}</span>
            )}
          </div>
        </div>
      </Shell>
    );
  }

  // ==========================================
  // FORM SCREEN
  // ==========================================

  const visibilityOptions = [
    {
      value: GroupVisibility.PUBLIC,
      label: 'Public',
      hint: 'Anyone can join',
      Icon: Globe,
    },
    {
      value: GroupVisibility.PRIVATE,
      label: 'Private',
      hint: 'By request',
      Icon: Lock,
    },
  ];

  // Footer only shows general errors (server / non-field), field errors are inline
  const footerError = error || apiError;

  return (
    <Shell
      title="Create study group"
      subtitle="Set up your group in a minute"
      icon={<UserPlus size={18} />}
      onClose={handleClose}
      footer={
        <div className="space-y-2">
          {footerError && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
              {footerError}
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-[#d4c4b5] px-5 py-2.5 text-sm font-semibold text-[#4a3728] transition hover:bg-[#f6ede8]"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={isLoading}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#4a3728] to-[#6b4e3d] px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:from-[#6b4e3d] hover:to-[#8b6f47] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading && <Loader2 size={16} className="animate-spin" />}
              {isLoading ? 'Creating...' : 'Create study group'}
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-6 p-5">
        {/* ── Basics ── */}
        <Section title="Basics">
          <div>
            <Label htmlFor="cg-title">Group title *</Label>
            <input
              id="cg-title"
              type="text"
              value={formData.title}
              onChange={handleTitleChange}
              placeholder="e.g., Focus JEE Warriors"
              aria-invalid={!!fieldErrors.title}
              className={inputCls('title')}
            />
            <FieldError message={fieldErrors.title} />
          </div>

          <div>
            <Label htmlFor="cg-desc">Description *</Label>
            <textarea
              id="cg-desc"
              value={formData.description}
              onChange={handleDescriptionChange}
              placeholder="e.g., Daily 6AM-8AM study sessions. Rules: camera on, no phone."
              rows={3}
              aria-invalid={!!fieldErrors.description}
              className={inputCls('description', 'resize-none')}
            />
            {fieldErrors.description ? (
              <FieldError message={fieldErrors.description} />
            ) : (
              <p className="mt-1.5 text-xs text-[#8b7355]">
                Tip: mention group rules, target audience, active times and study goals.
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="cg-category">Category *</Label>
            <select
              id="cg-category"
              value={formData.category}
              onChange={handleCategoryChange}
              aria-invalid={!!fieldErrors.category}
              className={inputCls('category')}
            >
              <option value="">Select category</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <FieldError message={fieldErrors.category} />
          </div>

          {/* Read-only, so shown as a plain line instead of a disabled-looking input */}
          <p className="flex items-center gap-2 text-sm text-[#6b5847]">
            <Crown size={16} className="text-[#8b7355]" />
            <span>
              Leader: <span className="font-medium text-[#4a3728]">{leaderName || 'Loading...'}</span> (you)
            </span>
          </p>
        </Section>

        {/* ── Group settings ── */}
        <Section title="Group settings">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="cg-goal" hint={`${GOAL_MIN} to ${GOAL_MAX}`}>
                Daily goal (hours)
              </Label>
              <input
                id="cg-goal"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={formData.goalHours}
                onChange={handleGoalHoursChange}
                onBlur={handleGoalHoursBlur}
                placeholder="e.g. 8"
                aria-invalid={!!fieldErrors.goalHours}
                className={inputCls('goalHours')}
              />
              <FieldError message={fieldErrors.goalHours} />
            </div>
            <div>
              <Label htmlFor="cg-capacity" hint={`${CAPACITY_MIN} to ${CAPACITY_MAX}`}>
                Capacity
              </Label>
              <input
                id="cg-capacity"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={formData.capacity}
                onChange={handleCapacityChange}
                onBlur={handleCapacityBlur}
                placeholder="e.g. 20"
                aria-invalid={!!fieldErrors.capacity}
                className={inputCls('capacity')}
              />
              <FieldError message={fieldErrors.capacity} />
            </div>
          </div>

          {/* Tags (optional): collapsed behind a link until needed */}
          {showTags || formData.tags.length > 0 ? (
            <div>
            <Label htmlFor="cg-tags" hint={`${formData.tags.length}/10`}>
              Tags
            </Label>
            <div className="flex gap-2">
              <input
                id="cg-tags"
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                placeholder="e.g. biology, neet"
                className={`${INPUT_BASE} ${INPUT_OK} min-w-0 flex-1`}
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="rounded-xl bg-[#6b4e3d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4a3728]"
              >
                Add
              </button>
            </div>
            {formData.tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {formData.tags.map((tag) => (
                  <span
                    key={tag}
                    className="flex items-center gap-1 rounded-full bg-[#f3ece4] py-1 pl-3 pr-1.5 text-xs font-medium text-[#4a3728]"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      aria-label={`Remove ${tag}`}
                      className="grid h-4 w-4 place-items-center rounded-full hover:bg-[#e0d8cf] hover:text-red-500"
                    >
                      <X size={11} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowTags(true)}
              className="flex items-center gap-1.5 text-sm font-semibold text-[#6b4e3d] hover:text-[#4a3728]"
            >
              <Plus size={16} /> Add tags
            </button>
          )}
        </Section>

        {/* ── Visibility ── */}
        <Section title="Visibility">
          <div role="radiogroup" aria-label="Visibility" className="grid grid-cols-2 gap-2.5">
            {visibilityOptions.map(({ value, label, hint, Icon }) => {
              const selected = formData.visibility === value;
              return (
                <button
                  key={label}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => toggleVisibility(value)}
                  className={`flex items-center gap-2.5 rounded-xl border-2 p-2.5 text-left transition ${
                    selected
                      ? 'border-[#6b4e3d] bg-[#f6ede8]'
                      : 'border-[#ece3da] bg-white hover:border-[#d4c4b5]'
                  }`}
                >
                  <span
                    className={`grid h-9 w-9 flex-shrink-0 place-items-center rounded-lg ${
                      selected ? 'bg-[#4a3728] text-white' : 'bg-[#f3ece4] text-[#6b4e3d]'
                    }`}
                  >
                    <Icon size={18} />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-[#4a3728]">{label}</span>
                    <span className="block text-xs text-[#8b7355]">{hint}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </Section>

        {/* ── Requirements ── */}
        <Section title="Requirements">
          <div className="space-y-2">
            <Switch
              icon={<Camera size={16} />}
              title="Camera required"
              description="Members must turn on their camera"
              active={formData.cameraOn}
              onToggle={toggleCameraOn}
            />
            <Switch
              icon={<CheckCircle size={16} />}
              title="Attendance required"
              description="Track and enforce attendance"
              active={formData.attendanceRequired}
              onToggle={toggleAttendanceRequired}
            />

            {formData.attendanceRequired && (
              <div className="rounded-xl border border-[#ece3da] bg-white p-3">
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#4a3728]">
                  <label htmlFor="cg-attendance">Minimum attendance</label>
                  <span className="rounded-full bg-[#f3ece4] px-2.5 py-0.5 text-sm font-bold">
                    {formData.attendanceAvg}%
                  </span>
                </div>
                <input
                  id="cg-attendance"
                  type="range"
                  min="50"
                  max="100"
                  value={formData.attendanceAvg}
                  onChange={handleAttendanceAvgChange}
                  className="w-full accent-[#6b4e3d]"
                />
              </div>
            )}
          </div>
        </Section>
      </div>
    </Shell>
  );
};

export default CreateGroupModal;
export type { FormData, CreateGroupModalProps, ModalStep, Visibility };