import { BusinessCard, BusinessDetail, Category, Commune, SearchResponse, Service, AuthResponse, AvailabilitySlot, AvailabilityResponse, BookingRequest, Booking, ProBusiness, ProBooking, ProService, ProBusinessCreate, ProBusinessUpdate, ProServiceCreate, ProServiceUpdate, ProHomeFee, ProBusinessHour, AdminStats, AdminBusiness, AdminBooking, AdminUser, AdminListResponse, Review, RatingSummary, ReviewsResponse } from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8013";
const BASE_URL = `${API_URL}/api/v1/public`;

/** Safely convert a FastAPI `detail` field to a human-readable string.
 *  detail can be: string | { msg: string }[] | object
 */
function detailMsg(detail: unknown, fallback = "Une erreur est survenue"): string {
    if (!detail) return fallback;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
        return detail.map((e: { msg?: string; message?: string }) => e?.msg || e?.message || JSON.stringify(e)).join(", ");
    }
    return JSON.stringify(detail);
}

async function fetchAPI<T>(endpoint: string): Promise<T> {
    const url = `${BASE_URL}${endpoint}`;
    console.log(`[API] Fetching: ${url}`);
    try {
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) {
            console.error(`[API] Error ${res.status} for ${url}`);
            throw new Error(`API Error ${res.status}: ${res.statusText}`);
        }
        const data = await res.json();
        console.log(`[API] Success for ${url}`, data);
        return data;
    } catch (error) {
        console.error(`[API] Network or Parse Error for ${url}`, error);
        throw error;
    }
}

export const api = {
    // -----------------------------------
    // Public
    // -----------------------------------
    getCommunes: () => fetchAPI<Commune[]>("/communes"),
    getCategories: () => fetchAPI<Category[]>("/categories"),

    searchBusinesses: (params: {
        commune_id?: number;
        category_id?: number;
        mode?: 'SALON' | 'DOMICILE';
        page?: number;
        limit?: number;
    }) => {
        const qs = new URLSearchParams();
        if (params.commune_id) qs.set("commune_id", params.commune_id.toString());
        if (params.category_id) qs.set("category_id", params.category_id.toString());
        if (params.mode) qs.set("mode", params.mode);
        if (params.page) qs.set("page", params.page.toString());
        if (params.limit) qs.set("limit", params.limit.toString());
        return fetchAPI<SearchResponse>(`/search?${qs.toString()}`);
    },

    getBusinessById: (id: string) => fetchAPI<BusinessDetail>(`/businesses/${id}`),
    getBusinessServices: (id: string) => fetchAPI<Service[]>(`/businesses/${id}/services`),

    getBusinessReviews: async (businessId: string, page = 1): Promise<ReviewsResponse> => {
        return fetchAPI<ReviewsResponse>(`/businesses/${businessId}/reviews?page=${page}&limit=5`);
    },

    getBusinessRating: async (businessId: string): Promise<RatingSummary> => {
        return fetchAPI<RatingSummary>(`/businesses/${businessId}/rating`);
    },

    // -----------------------------------
    // Auth
    // -----------------------------------
    login: async (username: string, password: string): Promise<AuthResponse> => {
        const res = await fetch(`${API_URL}/api/v1/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: `username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`,
        });
        if (!res.ok) throw new Error('Login failed');
        return res.json();
    },

    register: async (data: Record<string, unknown>): Promise<AuthResponse> => {
        const res = await fetch(`${API_URL}/api/v1/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error('Registration failed');
        return res.json();
    },

    // -----------------------------------
    // Availability
    // -----------------------------------
    getAvailability: async (businessId: string, date: string, serviceId: string): Promise<AvailabilitySlot[]> => {
        const res = await fetchAPI<AvailabilityResponse>(`/businesses/${businessId}/availability?date=${date}&service_id=${serviceId}`);
        return res.slots;
    },

    // -----------------------------------
    // Client Bookings
    // -----------------------------------
    createBooking: async (token: string, data: BookingRequest) => {
        const res = await fetch(`${API_URL}/api/v1/client/bookings`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(data),
        });
        if (!res.ok) {
            const err = await res.json();
            let errorMessage = "Booking failed";
            if (err.detail) {
                errorMessage = Array.isArray(err.detail)
                    ? err.detail.map((e: { loc?: string[]; msg: string }) => `${e.loc?.slice(-1)}: ${e.msg}`).join(", ")
                    : err.detail;
            }
            throw new Error(errorMessage);
        }
        return res.json();
    },

    getBookings: async (token: string, status: string): Promise<Booking[]> => {
        const res = await fetch(`${API_URL}/api/v1/client/bookings?status=${status}`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Failed to fetch bookings');
        return res.json();
    },

    cancelBooking: async (token: string, bookingId: string) => {
        const res = await fetch(`${API_URL}/api/v1/client/bookings/${bookingId}/cancel`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.detail || 'Annulation impossible');
        }
        return res.json();
    },

    createReview: async (
        token: string,
        data: { booking_id: string; rating: number; comment?: string }
    ): Promise<Review> => {
        const res = await fetch(`${API_URL}/api/v1/client/reviews`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(data),
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.detail || "Impossible de publier l'avis");
        }
        return res.json();
    },

    toggleFavorite: async (token: string, businessId: string): Promise<{ favorited: boolean }> => {
        const res = await fetch(`${API_URL}/api/v1/client/favorites/${businessId}`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.detail || "Impossible de mettre en favori");
        }
        return res.json();
    },

    getFavorites: async (token: string): Promise<BusinessCard[]> => {
        const res = await fetch(`${API_URL}/api/v1/client/favorites`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Failed to fetch favorites');
        return res.json();
    },

    getMyReviews: async (token: string): Promise<Review[]> => {
        const res = await fetch(`${API_URL}/api/v1/client/reviews`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Failed to fetch reviews');
        return res.json();
    },

    // -----------------------------------
    // PRO — Business
    // -----------------------------------
    getProBusiness: async (token: string): Promise<ProBusiness | null> => {
        const res = await fetch(`${API_URL}/api/v1/pro/business`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (res.status === 404 || res.status === 403 || res.status === 401) return null;
        if (!res.ok) throw new Error('Failed to fetch pro business');
        return res.json();
    },

    createProBusiness: async (token: string, data: ProBusinessCreate): Promise<ProBusiness> => {
        const res = await fetch(`${API_URL}/api/v1/pro/business`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(data),
        });
        if (!res.ok) { const e = await res.json(); throw new Error(detailMsg(e.detail, 'Failed to create business')); }
        return res.json();
    },

    updateProBusiness: async (token: string, data: ProBusinessUpdate): Promise<ProBusiness> => {
        const res = await fetch(`${API_URL}/api/v1/pro/business`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(data),
        });
        if (!res.ok) { const e = await res.json(); throw new Error(detailMsg(e.detail, 'Failed to update business')); }
        return res.json();
    },

    // -----------------------------------
    // PRO — Services
    // -----------------------------------
    getProServices: async (token: string): Promise<ProService[]> => {
        const res = await fetch(`${API_URL}/api/v1/pro/services`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (res.status === 404) return []; // no business registered yet
        if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.detail || 'Failed to fetch services'); }
        return res.json();
    },

    createProService: async (token: string, data: ProServiceCreate): Promise<ProService> => {
        const res = await fetch(`${API_URL}/api/v1/pro/services`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(data),
        });
        if (!res.ok) { const e = await res.json(); throw new Error(detailMsg(e.detail, 'Failed to create service')); }
        return res.json();
    },

    updateProService: async (token: string, serviceId: string, data: ProServiceUpdate): Promise<ProService> => {
        const res = await fetch(`${API_URL}/api/v1/pro/services/${serviceId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(data),
        });
        if (!res.ok) { const e = await res.json(); throw new Error(detailMsg(e.detail, 'Failed to update service')); }
        return res.json();
    },

    deleteProService: async (token: string, serviceId: string): Promise<void> => {
        const res = await fetch(`${API_URL}/api/v1/pro/services/${serviceId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) { const e = await res.json(); throw new Error(detailMsg(e.detail, 'Failed to delete service')); }
    },

    // -----------------------------------
    // PRO — Home Service Fees
    // -----------------------------------
    getProFees: async (token: string): Promise<ProHomeFee[]> => {
        const res = await fetch(`${API_URL}/api/v1/pro/home-service/fees`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (res.status === 404) return []; // no business registered yet
        if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.detail || 'Failed to fetch fees'); }
        return res.json();
    },

    updateProFees: async (token: string, data: ProHomeFee[]): Promise<ProHomeFee[]> => {
        const res = await fetch(`${API_URL}/api/v1/pro/home-service/fees`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ fees: data }),  // ← le backend attend { fees: [...] }
        });
        if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(detailMsg(e.detail, 'Failed to update fees')); }
        return res.json();
    },

    // -----------------------------------
    // PRO — Business Hours
    // -----------------------------------
    getProHours: async (token: string): Promise<ProBusinessHour[]> => {
        const res = await fetch(`${API_URL}/api/v1/pro/business-hours`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (res.status === 404) return []; // no business registered yet
        if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.detail || 'Failed to fetch business hours'); }
        return res.json();
    },

    updateProHours: async (token: string, data: ProBusinessHour[]): Promise<ProBusinessHour[]> => {
        const res = await fetch(`${API_URL}/api/v1/pro/business-hours`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ hours: data }),  // ← le backend attend { hours: [...] }
        });
        if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(detailMsg(e.detail, 'Failed to update hours')); }
        return res.json();
    },

    // -----------------------------------
    // PRO — Bookings
    // -----------------------------------
    getProBookings: async (token: string, dateFrom?: string, limit?: number, dateTo?: string, status?: string): Promise<ProBooking[]> => {
        const qs = new URLSearchParams();
        if (dateFrom) qs.set('date_from', dateFrom);
        if (dateTo) qs.set('date_to', dateTo);
        if (status) qs.set('status', status);
        if (limit) qs.set('limit', limit.toString());
        const res = await fetch(`${API_URL}/api/v1/pro/bookings?${qs}`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (res.status === 404) return []; // no business registered yet
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(detailMsg(err.detail, 'Failed to fetch pro bookings'));
        }
        return res.json();
    },

    cancelProBooking: async (token: string, bookingId: string, reason: string): Promise<ProBooking> => {
        const res = await fetch(`${API_URL}/api/v1/pro/bookings/${bookingId}/cancel`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ reason }),
        });
        if (!res.ok) { const e = await res.json(); throw new Error(detailMsg(e.detail, 'Failed to cancel booking')); }
        return res.json();
    },

    markBookingDone: async (token: string, bookingId: string): Promise<ProBooking> => {
        const res = await fetch(`${API_URL}/api/v1/pro/bookings/${bookingId}/done`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) { const e = await res.json(); throw new Error(e.detail || 'Failed to mark booking done'); }
        return res.json();
    },

    // -----------------------------------
    // ADMIN Endpoints
    // -----------------------------------
    getAdminStats: async (token: string): Promise<AdminStats> => {
        const res = await fetch(`${API_URL}/api/v1/admin/stats`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Failed to fetch admin stats');
        return res.json();
    },

    getAdminBusinesses: async (token: string, params?: { status?: string; search?: string; page?: number; limit?: number }): Promise<AdminListResponse<AdminBusiness>> => {
        const qs = new URLSearchParams();
        if (params?.status) qs.set('status', params.status);
        if (params?.search) qs.set('search', params.search);
        if (params?.page) qs.set('page', params.page.toString());
        if (params?.limit) qs.set('limit', params.limit.toString());
        const res = await fetch(`${API_URL}/api/v1/admin/businesses?${qs}`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Failed to fetch admin businesses');
        return res.json();
    },

    suspendBusiness: async (token: string, businessId: string, reason: string): Promise<{ id: string; status: string }> => {
        const res = await fetch(`${API_URL}/api/v1/admin/businesses/${businessId}/suspend`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ reason }),
        });
        if (!res.ok) { const e = await res.json(); throw new Error(e.detail || 'Failed to suspend business'); }
        return res.json();
    },

    activateBusiness: async (token: string, businessId: string): Promise<{ id: string; status: string }> => {
        const res = await fetch(`${API_URL}/api/v1/admin/businesses/${businessId}/activate`, {
            method: 'PATCH',
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) { const e = await res.json(); throw new Error(e.detail || 'Failed to activate business'); }
        return res.json();
    },

    getAdminBookings: async (token: string, params?: { status?: string; date_from?: string; date_to?: string; business_id?: string; page?: number; limit?: number }): Promise<AdminListResponse<AdminBooking>> => {
        const qs = new URLSearchParams();
        if (params?.status) qs.set('status', params.status);
        if (params?.date_from) qs.set('date_from', params.date_from);
        if (params?.date_to) qs.set('date_to', params.date_to);
        if (params?.business_id) qs.set('business_id', params.business_id);
        if (params?.page) qs.set('page', params.page.toString());
        if (params?.limit) qs.set('limit', params.limit.toString());
        const res = await fetch(`${API_URL}/api/v1/admin/bookings?${qs}`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Failed to fetch admin bookings');
        return res.json();
    },

    getAdminUsers: async (token: string, params?: { role?: string; search?: string; page?: number; limit?: number }): Promise<AdminListResponse<AdminUser>> => {
        const qs = new URLSearchParams();
        if (params?.role) qs.set('role', params.role);
        if (params?.search) qs.set('search', params.search);
        if (params?.page) qs.set('page', params.page.toString());
        if (params?.limit) qs.set('limit', params.limit.toString());
        const res = await fetch(`${API_URL}/api/v1/admin/users?${qs}`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Failed to fetch admin users');
        return res.json();
    },

    // -----------------------------------
    // Profile (GET/PUT /auth/me, POST /auth/change-password)
    // -----------------------------------
    getProfile: async (token: string) => {
        const res = await fetch(`${API_URL}/api/v1/auth/me`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Failed to fetch profile');
        return res.json();
    },

    updateProfile: async (token: string, data: { first_name?: string; last_name?: string; phone?: string }) => {
        const res = await fetch(`${API_URL}/api/v1/auth/me`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(data),
        });
        if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.detail || 'Failed to update profile'); }
        return res.json();
    },

    changePassword: async (token: string, current_password: string, new_password: string): Promise<{ message: string }> => {
        const res = await fetch(`${API_URL}/api/v1/auth/change-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ current_password, new_password }),
        });
        if (!res.ok) { const e = await res.json().catch(() => ({})); throw new Error(e.detail || 'Failed to change password'); }
        return res.json();
    },

    // -----------------------------------
    // Notifications
    // -----------------------------------
    getNotifications: async (token: string) => {
        const res = await fetch(`${API_URL}/api/v1/client/notifications`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) return [];
        return res.json();
    },
};
