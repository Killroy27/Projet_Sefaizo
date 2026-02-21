import { BusinessCard, BusinessDetail, Category, Commune, SearchResponse, Service, AuthResponse, AvailabilitySlot, AvailabilityResponse, BookingRequest } from "./types";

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
    }) => {
        const searchParams = new URLSearchParams();
        if (params.commune_id) searchParams.set("commune_id", params.commune_id.toString());
        if (params.category_id) searchParams.set("category_id", params.category_id.toString());
        if (params.mode) searchParams.set("mode", params.mode);
        if (params.page) searchParams.set("page", params.page.toString());

        return fetchAPI<SearchResponse>(`/search?${searchParams.toString()}`);
    },

    getBusinessById: (id: string) => fetchAPI<BusinessDetail>(`/businesses/${id}`),

    getBusinessServices: (id: string) => fetchAPI<Service[]>(`/businesses/${id}/services`),

    // Auth
    login: async (username: string, password: string): Promise<AuthResponse> => {
        const formData = new URLSearchParams();
        formData.append('username', username);
        formData.append('password', password);

        const res = await fetch(`${API_URL}/api/v1/auth/access-token`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: formData,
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
            throw new Error(err.detail || 'Booking failed');
        }
        return res.json();
    }
};
