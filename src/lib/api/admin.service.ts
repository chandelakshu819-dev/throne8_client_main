import axios from 'axios';
import api from "./api.intance";

export interface AdminPaginatedResponse<T = any> {
    status?: string;
    success?: boolean;
    message: string;
    data: T;
    pagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
    meta?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

interface AdminApiResponse<T = any> {
    status: string;
    message: string;
    data: T;
}

export interface SessionLinkStats {
    todaySessions: number;
    linkNotSent: number;
}

export interface RemindTodayResult {
    success: boolean;
    message: string;
    sent: number;
    failed: number;
    skipped: number;
    total: number;
}

export interface SessionTemplateText {
    subject: string;
    heading: string;
    message: string;
}

export interface SessionNotificationSettings {
    firstReminder: { enabled: boolean; minutesBefore: number };
    finalReminder: { enabled: boolean; minutesBefore: number };
    templates: { link: SessionTemplateText; reminder: SessionTemplateText };
}

function toAdminError(error: unknown, fallback: string): Error {
    if (axios.isAxiosError(error)) {
        const apiError = error.response?.data;
        if (error.response?.status === 403) return new Error('Admin access required.');
        const details = Array.isArray(apiError?.errors)
            ? apiError.errors.map((e: any) => e?.message || e?.msg).filter(Boolean).join(', ')
            : '';
        if (apiError?.message) return new Error(details ? `${apiError.message}: ${details}` : apiError.message);
    }
    return new Error(fallback);
}

// Email bhejne wali requests normal API calls se zyada time le sakti hain
const SEND_TIMEOUT_MS = 60_000;
const BULK_SEND_TIMEOUT_MS = 300_000;

// Mounted as: /api/v1/mentorship + /admin (see routes/index.ts → '/mentorship' → Mentorship/routers/index.ts → '/admin' → admin.routes.ts)
const BASE = '/mentorship/admin';

class AdminService {

    static async getDashboardStats(): Promise<AdminApiResponse<any>> {
        try {
            const { data } = await api.get<AdminApiResponse<any>>(`${BASE}/dashboard`);
            return data;
        } catch (error: any) {
            if (axios.isAxiosError(error)) {
                const apiError = error.response?.data;
                if (error.response?.status === 403) throw new Error('Admin access required.');
                if (apiError?.message) throw new Error(apiError.message);
            }
            throw new Error('Failed to fetch dashboard stats.');
        }
    }

    static async getAllMentors(params: {
        page?: number;
        limit?: number;
        status?: string;
        search?: string;
        /** ISO 8601 — mentors who applied on/after this moment */
        from?: string;
        /** ISO 8601 — mentors who applied on/before this moment */
        to?: string;
    } = {}): Promise<AdminPaginatedResponse<any[]>> {
        try {
            const { data } = await api.get<AdminPaginatedResponse<any[]>>(`${BASE}/mentors`, { params });
            return data;
        } catch (error: any) {
            if (axios.isAxiosError(error)) {
                const apiError = error.response?.data;
                if (error.response?.status === 403) throw new Error('Admin access required.');
                if (apiError?.message) throw new Error(apiError.message);
            }
            throw new Error('Failed to fetch mentors.');
        }
    }

    static async getPendingMentors(params: {
        page?: number;
        limit?: number;
    } = {}): Promise<AdminPaginatedResponse<any[]>> {
        try {
            const { data } = await api.get<AdminPaginatedResponse<any[]>>(`${BASE}/mentors/pending`, { params });
            return data;
        } catch (error: any) {
            if (axios.isAxiosError(error)) {
                const apiError = error.response?.data;
                if (error.response?.status === 403) throw new Error('Admin access required.');
                if (apiError?.message) throw new Error(apiError.message);
            }
            throw new Error('Failed to fetch pending mentors.');
        }
    }

    // status: whatever the mentor status enum allows (e.g. 'active', 'suspended', 'rejected')
    static async updateMentorStatus(mentorId: string, status: string, reason?: string): Promise<AdminApiResponse<any>> {
        try {
            const { data } = await api.post<AdminApiResponse<any>>(`${BASE}/mentors/${mentorId}/status`, { status, reason });
            return data;
        } catch (error: any) {
            if (axios.isAxiosError(error)) {
                const apiError = error.response?.data;
                if (error.response?.status === 403) throw new Error('Admin access required.');
                if (apiError?.message) throw new Error(apiError.message);
            }
            throw new Error('Failed to update mentor status.');
        }
    }

    static async getAllSessions(params: {
        page?: number;
        limit?: number;
        status?: string;
        sessionType?: string;
        kind?: string;
        from?: string;
        to?: string;
    } = {}): Promise<AdminPaginatedResponse<any[]>> {
        try {
            const { data } = await api.get<AdminPaginatedResponse<any[]>>(`${BASE}/sessions`, { params });
            return data;
        } catch (error: any) {
            if (axios.isAxiosError(error)) {
                const apiError = error.response?.data;
                if (error.response?.status === 403) throw new Error('Admin access required.');
                if (apiError?.message) throw new Error(apiError.message);
            }
            throw new Error('Failed to fetch sessions.');
        }
    }

    static async getAllReviews(params: {
        page?: number;
        limit?: number;
        reported?: boolean;
        rating?: number;
        status?: 'all' | 'public' | 'hidden' | 'deleted' | string;
    } = {}): Promise<AdminPaginatedResponse<any[]>> {
        try {
            const { data } = await api.get<AdminPaginatedResponse<any[]>>(`${BASE}/reviews`, { params });
            return data;
        } catch (error: any) {
            if (axios.isAxiosError(error)) {
                const apiError = error.response?.data;
                if (error.response?.status === 403) throw new Error('Admin access required.');
                if (apiError?.message) throw new Error(apiError.message);
            }
            throw new Error('Failed to fetch reviews.');
        }
    }

    static async getReportedReviews(params: {
        page?: number;
        limit?: number;
    } = {}): Promise<AdminPaginatedResponse<any[]>> {
        try {
            const { data } = await api.get<AdminPaginatedResponse<any[]>>(`${BASE}/reviews/reported`, { params });
            return data;
        } catch (error: any) {
            if (axios.isAxiosError(error)) {
                const apiError = error.response?.data;
                if (error.response?.status === 403) throw new Error('Admin access required.');
                if (apiError?.message) throw new Error(apiError.message);
            }
            throw new Error('Failed to fetch reported reviews.');
        }
    }

    static async moderateReview(reviewId: string, action: 'approve' | 'delete', reason?: string): Promise<AdminApiResponse<any>> {
        try {
            // Backend accepts 'keep' | 'delete'; frontend uses 'approve' for clarity.
            const backendAction = action === 'approve' ? 'keep' : action;
            const { data } = await api.post<AdminApiResponse<any>>(`${BASE}/reviews/${reviewId}/moderate`, { action: backendAction, reason });
            return data;
        } catch (error: any) {
            if (axios.isAxiosError(error)) {
                const apiError = error.response?.data;
                if (error.response?.status === 403) throw new Error('Admin access required.');
                if (apiError?.message) throw new Error(apiError.message);
            }
            throw new Error('Failed to moderate review.');
        }
    }

    static async getPaymentLogs(params: {
        page?: number;
        limit?: number;
        status?: string;
    } = {}): Promise<AdminPaginatedResponse<any[]>> {
        try {
            const { data } = await api.get<AdminPaginatedResponse<any[]>>(`${BASE}/payments`, { params });
            return data;
        } catch (error: any) {
            if (axios.isAxiosError(error)) {
                const apiError = error.response?.data;
                if (error.response?.status === 403) throw new Error('Admin access required.');
                if (apiError?.message) throw new Error(apiError.message);
            }
            throw new Error('Failed to fetch payment logs.');
        }
    }

    static async getApprovedPayments(params: {
        page?: number;
        limit?: number;
        status?: 'approved' | 'released' | 'failed' | string;
    } = {}): Promise<AdminPaginatedResponse<any[]>> {
        try {
            const { data } = await api.get<AdminPaginatedResponse<any[]>>(`${BASE}/approved-payments`, { params });
            return data;
        } catch (error: any) {
            if (axios.isAxiosError(error)) {
                const apiError = error.response?.data;
                if (error.response?.status === 403) throw new Error('Admin access required.');
                if (apiError?.message) throw new Error(apiError.message);
            }
            throw new Error('Failed to fetch approved payments.');
        }
    }

    static async sendSessionLink(sessionId: string): Promise<{ success: boolean; message: string; meeting_link: string; link_sent_at: string }> {
        try {
            const { data } = await api.post(`${BASE}/sessions/${encodeURIComponent(sessionId)}/send-link`, {}, { timeout: SEND_TIMEOUT_MS });
            return data;
        } catch (error) {
            throw toAdminError(error, 'Failed to send session link.');
        }
    }

    static async remindSession(sessionId: string): Promise<{ success: boolean; message: string }> {
        try {
            const { data } = await api.post(`${BASE}/sessions/${encodeURIComponent(sessionId)}/remind`, {}, { timeout: SEND_TIMEOUT_MS });
            return data;
        } catch (error) {
            throw toAdminError(error, 'Failed to send reminder.');
        }
    }

    static async remindTodaySessions(): Promise<RemindTodayResult> {
        try {
            const { data } = await api.post<RemindTodayResult>(`${BASE}/sessions/remind-today`, {}, { timeout: BULK_SEND_TIMEOUT_MS });
            return data;
        } catch (error) {
            throw toAdminError(error, "Failed to send today's reminders.");
        }
    }

    static async getSessionLinkStats(): Promise<SessionLinkStats> {
        try {
            const { data } = await api.get<AdminApiResponse<SessionLinkStats>>(`${BASE}/sessions/link-stats`);
            return data.data;
        } catch (error) {
            throw toAdminError(error, 'Failed to fetch session link stats.');
        }
    }

    static async getNotificationSettings(): Promise<SessionNotificationSettings> {
        try {
            const { data } = await api.get<AdminApiResponse<SessionNotificationSettings>>(`${BASE}/notification-settings`);
            return data.data;
        } catch (error) {
            throw toAdminError(error, 'Failed to load notification settings.');
        }
    }

    static async updateNotificationSettings(settings: SessionNotificationSettings): Promise<SessionNotificationSettings> {
        try {
            const { data } = await api.put<AdminApiResponse<SessionNotificationSettings>>(`${BASE}/notification-settings`, settings);
            return data.data;
        } catch (error) {
            throw toAdminError(error, 'Failed to save notification settings.');
        }
    }
}

export default AdminService;