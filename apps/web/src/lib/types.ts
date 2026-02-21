export interface Commune {
    id: number;
    name: string;
    is_served: boolean;
}

export interface Category {
    id: number;
    name: string;
    description?: string;
    icon_name?: string;
}

export interface AuthResponse {
    access_token: string;
    token_type: string;
    user: {
        id: string;
        email: string;
        full_name: string;
        phone_number?: string;
    }
}

export interface AvailabilitySlot {
    start_at: string; // ISO DB
    end_at: string;
    available: boolean;
}

export interface AvailabilityResponse {
    date: string;
    service_id: string;
    slots: AvailabilitySlot[];
}

export interface BookingRequest {
    business_id: string;
    service_id: string;
    start_at: string; // ISO
    mode: 'SALON' | 'DOMICILE';
    commune_id?: number | null; // Changed to match backend expectation
    notes?: string;
}

export interface BusinessCard {
    id: string; // UUID
    name: string;
    description?: string;
    address_text?: string;
    primary_commune_id: number;
    primary_commune?: { id: number; name: string }; // Optional relationship
    cover_image_url?: string;
    rating?: number;
    review_count?: number;
    min_price?: number;
    is_salon: boolean;
    is_home_service: boolean;
}

export interface BusinessDetail extends BusinessCard {
    description?: string;
    address_text?: string;
    phone?: string;
    cover_image_url?: string;
    served_communes: ServedCommune[];
}

export interface ServedCommune {
    commune_id: number;
    commune_name: string;
    travel_fee: number;
}

export interface Service {
    id: string; // UUID
    name: string;
    description?: string;
    price_amount: number;
    duration_minutes: number;
    category: string;
}

export interface SearchResponse {
    items: BusinessCard[];
    total: number;
    page: number;
    size: number;
    pages: number;
}
