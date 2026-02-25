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

export interface AuthUser {
    id: string;
    email: string;
    role: "CLIENT" | "PRO" | "ADMIN";
    first_name?: string;
    last_name?: string;
}

export interface AuthResponse {
    access_token: string;
    token_type: string;
    user: AuthUser;
}

export interface AvailabilitySlot {
    start: string; // "09:00"
    end: string;   // "09:30"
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
    booking_type: 'SALON' | 'DOMICILE';
    commune_id?: number | null; // Changed to match backend expectation
    notes?: string;
}

export interface BusinessCard {
    id: string; // UUID
    name: string;
    description?: string;
    address_text?: string;
    primary_commune_id?: number;
    primary_commune: string; // API returns commune name as string
    cover_image_url?: string;
    avatar_url?: string;
    rating?: number;
    average_rating?: number | null;  // from reviews
    review_count?: number;
    min_price?: number;
    starting_price?: number;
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
    data: BusinessCard[];
    total: number;
    page: number;
    pages: number;
}

export type BookingStatus =
    | "CONFIRMED"
    | "DONE"
    | "CANCELLED_BY_CLIENT"
    | "CANCELLED_BY_PRO";

export interface Booking {
    id: string;
    business_id: string;
    business_name: string;
    service_name: string;
    service_price: number;
    duration_minutes: number;
    start_at: string; // ISO
    end_at: string;
    booking_type: "SALON" | "DOMICILE";
    status: BookingStatus;
    commune_name?: string;
    travel_fee?: number;
    total_price: number;
    can_cancel: boolean;
    created_at: string;
}

// -----------------------------------
// Pro Area Types
// -----------------------------------
export interface ProBusiness {
    id: string;
    name: string;
    description?: string;
    primary_commune_id?: number;
    address_text?: string;
    phone?: string;
    cover_image_url?: string;
    avatar_url?: string;
    is_salon: boolean;
    is_home_service: boolean;
    status: string;
    created_at: string;
    services_count: number;
    bookings_count: number;
}

export interface ProService {
    id: string;
    business_id: string;
    category_id: number;
    category_name?: string;
    name: string;
    description?: string;
    price_amount: number;
    duration_minutes: number;
    is_active: boolean;
    created_at: string;
}

export interface ProBooking {
    id: string;
    client_name?: string;
    service_name?: string;
    booking_type: string;
    commune_name?: string;
    start_at: string; // ISO
    end_at: string;   // ISO
    service_price_amount: number;
    travel_fee_amount: number;
    total_price_amount: number;
    status: string;
    cancellation_reason?: string;
    created_at: string;
}

// -----------------------------------
// Pro Payload Types
// -----------------------------------
export interface ProBusinessCreate {
    name: string;
    description?: string;
    primary_commune_id?: number;
    address_text?: string;
    phone?: string;
    is_salon?: boolean;
    is_home_service?: boolean;
}

export type ProBusinessUpdate = Partial<ProBusinessCreate>;

export interface ProServiceCreate {
    name: string;
    description?: string;
    price_amount: number;
    duration_minutes: number;
    category_id: number;
    is_active?: boolean;
}

export type ProServiceUpdate = Partial<ProServiceCreate>;

export interface ProHomeFee {
    commune_id: number;
    travel_fee_amount: number;  // nom exact attendu par FeeItemPro
    is_served?: boolean;
}

export interface ProBusinessHour {
    day_of_week: number; // 0=Lundi … 6=Dimanche
    start_time: string;  // "HH:MM" — correspond au schéma HourItemPro
    end_time: string;    // "HH:MM"
    is_closed: boolean;  // is_closed = !is_open
}

// -----------------------------------
// Admin Response Types
// -----------------------------------
export interface AdminStats {
    users: { total: number; by_role: Record<string, number> };
    businesses: { total: number; by_status: Record<string, number> };
    bookings_this_month: { total: number; by_status: Record<string, number> };
    revenue_this_month_fcfa: number;
}

export interface AdminBusiness {
    id: string;
    name: string;
    owner_email: string | null;
    owner_name: string | null;
    commune: string | null;
    status: string;
    services_count: number;
    bookings_count: number;
    created_at: string | null;
}

export interface AdminBooking {
    id: string;
    client_name: string | null;
    client_email: string | null;
    business_name: string | null;
    service_name: string | null;
    date: string | null;
    booking_type: string;
    status: string;
    total_price_amount: number;
}

export interface AdminUser {
    id: string;
    email: string;
    first_name: string | null;
    last_name: string | null;
    role: string;
    phone: string | null;
    created_at: string | null;
}

export interface AdminListResponse<T> {
    total: number;
    page: number;
    limit: number;
    items: T[];
}

// -----------------------------------
// Reviews
// -----------------------------------
export interface Review {
    id: string;
    booking_id: string;
    client_name?: string;
    rating: number;
    comment?: string;
    created_at: string;
}

export interface RatingSummary {
    average_rating: number | null;
    review_count: number;
}

export interface ReviewsResponse {
    data: Review[];
    total: number;
    page: number;
    pages: number;
}

// -----------------------------------
// Notifications
// -----------------------------------
export interface Notification {
    id: string;
    type: "CONFIRMED" | "CANCELLED" | "REMINDER";
    message: string;
    booking_id: string;
    created_at: string;
    read: boolean;
}
