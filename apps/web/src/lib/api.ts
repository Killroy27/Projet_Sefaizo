import { BusinessCard, BusinessDetail, Category, Commune, SearchResponse, Service, AuthResponse, AvailabilitySlot, AvailabilityResponse, BookingRequest, Booking, ProBusiness, ProBooking } from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8013";
const BASE_URL = `${API_URL}/api/v1/public`;

async function fetchAPI<T>(endpoint: string): Promise<T> {
    const url = `${BASE_URL}${endpoint}`;
    console.log(`[API] Fetching: ${url}`);
    try {
        const res = await fetch(url, {
            cache: "no-store",
        });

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
    getCommunes: () => fetchAPI<Commune[]>("/communes"),

    getCategories: () => fetchAPI<Category[]>("/categories"),

    searchBusinesses: (params: {
        commune_id?: number;
        category_id?: number;
        mode?: 'SALON' | 'DOMICILE';
        page?: number;
        limit?: number;
    }) => {
        const searchParams = new URLSearchParams();
        if (params.commune_id) searchParams.set("commune_id", params.commune_id.toString());
        if (params.category_id) searchParams.set("category_id", params.category_id.toString());
        if (params.mode) searchParams.set("mode", params.mode);
        if (params.page) searchParams.set("page", params.page.toString());
        if (params.limit) searchParams.set("limit", params.limit.toString());

        return fetchAPI<SearchResponse>(`/search?${searchParams.toString()}`);
    },

    getBusinessById: (id: string) => fetchAPI<BusinessDetail>(`/businesses/${id}`),

    getBusinessServices: (id: string) => fetchAPI<Service[]>(`/businesses/${id}/services`),

    // Auth
    login: async (username: string, password: string): Promise<AuthResponse> => {
        const res = await fetch(`${API_URL}/api/v1/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: `username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`,
        });
        if (!res.ok) throw new Error('Login failed');
        return res.json();
    },

    register: async (data: any): Promise<AuthResponse> => {
        const res = await fetch(`${API_URL}/api/v1/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error('Registration failed');
        return res.json();
    },

    // Availability
    getAvailability: async (businessId: string, date: string, serviceId: string) => {
        const res = await fetchAPI<AvailabilityResponse>(`/businesses/${businessId}/availability?date=${date}&service_id=${serviceId}`);
        return res.slots;
    },

    // Booking
    createBooking: async (token: string, data: BookingRequest) => {
        const res = await fetch(`${API_URL}/api/v1/client/bookings`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(data),
        });
        if (!res.ok) {
            const err = await res.json();
            let errorMessage = "Booking failed";
            if (err.detail) {
                errorMessage = Array.isArray(err.detail)
                    ? err.detail.map((e: any) => `${e.loc?.slice(-1)}: ${e.msg}`).join(", ")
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

    // -----------------------------------
    // PRO Endpoints
    // -----------------------------------
    getProBusiness: async (token: string): Promise<ProBusiness | null> => {
        const res = await fetch(`${API_URL}/api/v1/pro/business`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (res.status === 404 || res.status === 403 || res.status === 401) return null;
        if (!res.ok) throw new Error('Failed to fetch pro business');
        return res.json();
    },

    getProBookings: async (token: string, dateFrom?: string, limit?: number): Promise<ProBooking[]> => {
        const params = new URLSearchParams();
        if (dateFrom) params.append('date_from', dateFrom);
        if (limit) params.append('limit', limit.toString());

        const qs = params.toString() ? `?${params.toString()}` : "";
        const res = await fetch(`${API_URL}/api/v1/pro/bookings${qs}`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (!res.ok) throw new Error('Failed to fetch pro bookings');
        return res.json();
    },
};
