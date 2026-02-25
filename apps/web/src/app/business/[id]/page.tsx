"use client";

import { useEffect, useState, use, useCallback } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { BusinessDetail, Service, Review, RatingSummary } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { ServicesList } from "@/components/business/ServicesList";
import { BusinessInfo } from "@/components/business/BusinessInfo";
import { MapPin, Building2, Home, CalendarCheck, Star, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { HeartButton } from "@/components/ui/HeartButton";

// ─── Star helpers ──────────────────────────────────────────────────────────────

function StarRow({ rating, max = 5 }: { rating: number; max?: number }) {
    return (
        <div className="flex items-center gap-0.5">
            {Array.from({ length: max }).map((_, i) => (
                <Star
                    key={i}
                    className={`w-4 h-4 ${i < Math.round(rating) ? "text-amber-400 fill-amber-400" : "text-gray-200 fill-gray-200"}`}
                />
            ))}
        </div>
    );
}

// ─── Rating summary block ──────────────────────────────────────────────────────

function RatingSummaryBlock({ summary, reviews }: { summary: RatingSummary; reviews: Review[] }) {
    if (summary.review_count === 0) {
        return (
            <div className="text-center py-12 text-gray-400">
                <Star className="w-10 h-10 mx-auto mb-2 text-gray-200" />
                <p className="font-medium text-gray-600">Aucun avis pour le moment</p>
                <p className="text-sm mt-1">Soyez le premier à laisser un avis !</p>
            </div>
        );
    }

    // Compute per-star distribution
    const dist: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach((r) => { if (r.rating >= 1 && r.rating <= 5) dist[r.rating]++; });

    return (
        <div className="flex flex-col sm:flex-row gap-6 p-4 bg-gray-50 rounded-xl mb-6">
            {/* Big score */}
            <div className="flex flex-col items-center justify-center min-w-[100px]">
                <span className="text-5xl font-bold text-gray-900">
                    {summary.average_rating?.toFixed(1) ?? "—"}
                </span>
                <StarRow rating={summary.average_rating ?? 0} />
                <span className="text-sm text-gray-500 mt-1">{summary.review_count} avis</span>
            </div>

            {/* Distribution bars */}
            <div className="flex-1 space-y-1.5">
                {[5, 4, 3, 2, 1].map((star) => {
                    const count = dist[star] || 0;
                    const pct = summary.review_count > 0 ? (count / summary.review_count) * 100 : 0;
                    return (
                        <div key={star} className="flex items-center gap-2 text-sm">
                            <span className="w-4 text-right text-gray-600 font-medium">{star}</span>
                            <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
                            <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-amber-400 rounded-full transition-all duration-500"
                                    style={{ width: `${pct}%` }}
                                />
                            </div>
                            <span className="w-4 text-gray-400 text-xs">{count}</span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// ─── Review card ────────────────────────────────────────────────────────────────

function ReviewCard({ review }: { review: Review }) {
    const initial = (review.client_name ?? "?")[0].toUpperCase();
    const timeAgo = formatDistanceToNow(new Date(review.created_at), { addSuffix: true, locale: fr });

    return (
        <div className="py-4 border-b border-gray-100 last:border-0">
            <div className="flex items-start gap-3">
                {/* Avatar */}
                <div className="w-9 h-9 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-bold shrink-0 select-none">
                    {initial}
                </div>
                {/* Content */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-gray-900 truncate">
                            {review.client_name ?? "Anonyme"}
                        </span>
                        <span className="text-xs text-gray-400 shrink-0">{timeAgo}</span>
                    </div>
                    <StarRow rating={review.rating} />
                    {review.comment && (
                        <p className="text-sm text-gray-600 mt-1 leading-relaxed">{review.comment}</p>
                    )}
                </div>
            </div>
        </div>
    );
}

// ═══════════════════════════════════════════════════════════════
// Page
// ═══════════════════════════════════════════════════════════════

export default function BusinessPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = use(params);
    const router = useRouter();

    const [business, setBusiness] = useState<BusinessDetail | null>(null);
    const [services, setServices] = useState<Service[]>([]);
    const [loading, setLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);

    // Reviews state
    const [reviews, setReviews] = useState<Review[]>([]);
    const [ratingSummary, setRating] = useState<RatingSummary | null>(null);
    const [reviewPage, setReviewPage] = useState(1);
    const [reviewPages, setReviewPages] = useState(1);
    const [reviewsLoading, setReviewsLoading] = useState(false);

    useEffect(() => {
        async function loadData() {
            try {
                const [biz, svcs] = await Promise.all([
                    api.getBusinessById(id),
                    api.getBusinessServices(id),
                ]);
                setBusiness(biz);
                setServices(svcs);

                // Also prime rating summary from the detail response
                if (biz.average_rating !== undefined) {
                    setRating({ average_rating: biz.average_rating ?? null, review_count: biz.review_count ?? 0 });
                }
            } catch (error) {
                console.error("Failed to load business", error);
                setNotFound(true);
            } finally {
                setLoading(false);
            }
        }
        if (id) loadData();
    }, [id]);

    // Load reviews when the Avis tab is opened or when page changes
    const loadReviews = useCallback(async (page: number) => {
        setReviewsLoading(true);
        try {
            const res = await api.getBusinessReviews(id, page);
            setReviews((prev) => page === 1 ? res.data : [...prev, ...res.data]);
            setReviewPages(res.pages);
            setReviewPage(page);
            if (!ratingSummary) {
                const rs = await api.getBusinessRating(id);
                setRating(rs);
            }
        } catch (e) {
            console.error("Failed to load reviews", e);
        } finally {
            setReviewsLoading(false);
        }
    }, [id, ratingSummary]);

    // ── Loading skeleton ──────────────────────────────────────
    if (loading) {
        return (
            <div className="min-h-screen bg-white">
                <Skeleton className="w-full h-48 md:h-64 rounded-none" />
                <div className="container">
                    <div className="flex items-end gap-4 -mt-12 mb-6">
                        <Skeleton className="w-24 h-24 rounded-full shrink-0" />
                        <div className="space-y-2 pb-2">
                            <Skeleton className="h-7 w-56" />
                            <Skeleton className="h-4 w-36" />
                        </div>
                    </div>
                    <div className="flex gap-6 mb-6 border-b">
                        <Skeleton className="h-9 w-24" />
                        <Skeleton className="h-9 w-20" />
                        <Skeleton className="h-9 w-16" />
                    </div>
                    <div className="space-y-3">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <Skeleton key={i} className="h-16 w-full rounded-xl" />
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    // ── 404 ───────────────────────────────────────────────────
    if (notFound || !business) {
        return (
            <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4">
                <div className="text-6xl font-bold text-gray-200 mb-4">404</div>
                <h1 className="text-xl font-semibold text-gray-900 mb-2">
                    Professionnel introuvable
                </h1>
                <p className="text-gray-500 text-center max-w-sm mb-6">
                    Ce professionnel n&apos;existe pas ou a été retiré de la plateforme.
                </p>
                <Button variant="outline" onClick={() => router.push("/search")}>
                    Retour à la recherche
                </Button>
            </div>
        );
    }

    const coverImage =
        business.cover_image_url ||
        "https://images.unsplash.com/photo-1600948836101-f9ffda59d250?auto=format&fit=crop&w=1200&q=80";

    const avatarImage =
        business.avatar_url ||
        "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=200&q=80";

    return (
        <div className="min-h-screen bg-white pb-24 md:pb-8">
            {/* Cover Image */}
            <div className="relative w-full h-48 md:h-64 bg-gray-200">
                <img src={coverImage} alt={`${business.name} cover`} className="w-full h-full object-cover" />
            </div>

            <div className="container">
                {/* Profile section */}
                <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 -mt-12 mb-6">
                    <div className="flex items-end gap-4">
                        <div className="w-24 h-24 rounded-full border-4 border-white shadow-lg overflow-hidden shrink-0 bg-white">
                            <img src={avatarImage} alt={business.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="pb-1">
                            <h1 className="text-2xl font-bold text-gray-900">{business.name}</h1>
                            <div className="flex items-center gap-1 text-gray-500 text-sm mt-0.5">
                                <MapPin className="w-3.5 h-3.5" />
                                <span>
                                    {business.address_text ? `${business.address_text}, ` : ""}
                                    {business.primary_commune}
                                </span>
                            </div>
                            {/* Rating pill under name */}
                            {(ratingSummary?.review_count ?? 0) > 0 && (
                                <div className="flex items-center gap-1.5 mt-1.5">
                                    <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                                    <span className="text-sm font-semibold text-gray-900">
                                        {ratingSummary!.average_rating?.toFixed(1)}
                                    </span>
                                    <span className="text-xs text-gray-500">
                                        ({ratingSummary!.review_count} avis)
                                    </span>
                                </div>
                            )}
                            <div className="flex gap-1.5 mt-2">
                                {business.is_salon && (
                                    <Badge className="bg-gray-100 text-gray-700 text-xs font-medium border-0 hover:bg-gray-100">
                                        <Building2 className="w-3 h-3 mr-1" /> Salon
                                    </Badge>
                                )}
                                {business.is_home_service && (
                                    <Badge className="bg-emerald-50 text-emerald-700 text-xs font-medium border-0 hover:bg-emerald-50">
                                        <Home className="w-3 h-3 mr-1" /> Domicile
                                    </Badge>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="hidden md:flex items-center gap-2">
                        <HeartButton businessId={id} size="md" />
                        <Button
                            size="lg"
                            className="gap-2 rounded-full px-8"
                            onClick={() => router.push(`/business/${id}/booking`)}
                        >
                            <CalendarCheck className="w-4 h-4" />
                            Réserver
                        </Button>
                    </div>
                </div>

                {/* Tabs */}
                <Tabs
                    defaultValue="services"
                    className="w-full"
                    onValueChange={(val) => {
                        if (val === "reviews" && reviews.length === 0) {
                            loadReviews(1);
                        }
                    }}
                >
                    <TabsList variant="line" className="w-full justify-start border-b border-gray-200 mb-6">
                        <TabsTrigger value="services" className="text-base py-2.5 px-1">Services</TabsTrigger>
                        <TabsTrigger value="infos" className="text-base py-2.5 px-1">Infos</TabsTrigger>
                        <TabsTrigger value="reviews" className="text-base py-2.5 px-1">
                            Avis
                            {(ratingSummary?.review_count ?? 0) > 0 && (
                                <span className="ml-1.5 text-xs bg-amber-100 text-amber-700 rounded-full px-1.5 py-0.5 font-medium">
                                    {ratingSummary!.review_count}
                                </span>
                            )}
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="services">
                        <ServicesList services={services} businessId={id} />
                    </TabsContent>

                    <TabsContent value="infos">
                        <BusinessInfo business={business} />
                    </TabsContent>

                    <TabsContent value="reviews">
                        {reviewsLoading && reviews.length === 0 ? (
                            <div className="flex justify-center py-12">
                                <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                            </div>
                        ) : (
                            <>
                                {/* Summary */}
                                <RatingSummaryBlock
                                    summary={ratingSummary ?? { average_rating: null, review_count: 0 }}
                                    reviews={reviews}
                                />

                                {/* Review list */}
                                <div className="divide-y divide-gray-100">
                                    {reviews.map((r) => <ReviewCard key={r.id} review={r} />)}
                                </div>

                                {/* Load more */}
                                {reviewPage < reviewPages && (
                                    <div className="flex justify-center mt-6">
                                        <Button
                                            variant="outline"
                                            className="rounded-full gap-2"
                                            disabled={reviewsLoading}
                                            onClick={() => loadReviews(reviewPage + 1)}
                                        >
                                            {reviewsLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                                            Voir plus
                                        </Button>
                                    </div>
                                )}
                            </>
                        )}
                    </TabsContent>
                </Tabs>
            </div>

            {/* Mobile fixed CTA */}
            <div className="fixed bottom-0 inset-x-0 z-40 p-3 bg-white/80 backdrop-blur-lg border-t border-gray-100 md:hidden">
                <Button
                    className="w-full gap-2 rounded-full"
                    size="lg"
                    onClick={() => router.push(`/business/${id}/booking`)}
                >
                    <CalendarCheck className="w-4 h-4" />
                    Réserver
                </Button>
            </div>
        </div>
    );
}
