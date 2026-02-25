"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { auth } from "@/lib/auth";
import { Booking, Review } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import Link from "next/link";
import {
    Calendar,
    Clock,
    Building2,
    Home,
    ArrowRight,
    Search,
    Heart,
    CheckCircle2,
    Star,
    Sparkles,
} from "lucide-react";

/* ─── Stat Card ───────────────────────────────────────────────────────────── */
function StatCard({
    label,
    value,
    icon: Icon,
    href,
    color = "gray",
}: {
    label: string;
    value: number | string;
    icon: React.ElementType;
    href?: string;
    color?: "gray" | "emerald" | "red" | "amber";
}) {
    const colorMap = {
        gray: "bg-gray-100 text-gray-600",
        emerald: "bg-emerald-50 text-emerald-600",
        red: "bg-red-50 text-red-500",
        amber: "bg-amber-50 text-amber-600",
    };

    const content = (
        <Card className="border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer group">
            <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colorMap[color]}`}>
                        <Icon className="w-5 h-5" />
                    </div>
                    {href && (
                        <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-gray-600 transition-colors" />
                    )}
                </div>
                <div className="text-2xl font-bold text-gray-900 mb-0.5">{value}</div>
                <div className="text-sm text-gray-500">{label}</div>
            </CardContent>
        </Card>
    );

    return href ? <Link href={href}>{content}</Link> : content;
}

/* ─── Star row ────────────────────────────────────────────────────────────── */
function StarsRow({ rating }: { rating: number }) {
    return (
        <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((i) => (
                <Star
                    key={i}
                    className={`w-3.5 h-3.5 ${i <= rating ? "text-amber-400 fill-amber-400" : "text-gray-200 fill-gray-200"}`}
                />
            ))}
        </div>
    );
}

/* ─── Skeleton row ────────────────────────────────────────────────────────── */
function SkeletonCard() {
    return (
        <Card className="border border-gray-100 shadow-sm">
            <CardContent className="p-5 space-y-3">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
            </CardContent>
        </Card>
    );
}

/* ═══════════════════════════════════════════════════════
   Page
   ═══════════════════════════════════════════════════════ */
export default function DashboardPage() {
    const user = auth.getUser();
    const firstName = user?.first_name || "Client";

    const [loading, setLoading] = useState(true);
    const [upcomingBookings, setUpcoming] = useState<Booking[]>([]);
    const [pastCount, setPastCount] = useState(0);
    const [favoritesCount, setFavoritesCount] = useState(0);
    const [reviews, setReviews] = useState<Review[]>([]);

    useEffect(() => {
        async function load() {
            const token = auth.getToken();
            if (!token) return;

            try {
                const [upcoming, past, favs, myReviews] = await Promise.allSettled([
                    api.getBookings(token, "CONFIRMED"),
                    api.getBookings(token, "DONE"),
                    api.getFavorites(token),
                    api.getMyReviews(token),
                ]);

                if (upcoming.status === "fulfilled") setUpcoming(Array.isArray(upcoming.value) ? upcoming.value : []);
                if (past.status === "fulfilled") setPastCount(Array.isArray(past.value) ? past.value.length : 0);
                if (favs.status === "fulfilled") setFavoritesCount(Array.isArray(favs.value) ? favs.value.length : 0);
                if (myReviews.status === "fulfilled") setReviews(Array.isArray(myReviews.value) ? myReviews.value.slice(0, 3) : []);
            } catch (e) {
                console.error("Dashboard load error", e);
            } finally {
                setLoading(false);
            }
        }
        load();
    }, []);

    const nextBooking = upcomingBookings[0] ?? null;

    // ── Hour of day greeting ──────────────────────────────
    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Bonjour" : hour < 18 ? "Bon après-midi" : "Bonsoir";

    return (
        <div className="space-y-10 pb-6">

            {/* ════ 1. HEADER ════ */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900">
                    {greeting}, {firstName} 👋
                </h1>
                <p className="text-gray-500 mt-1 text-sm">
                    Voici un résumé de votre activité
                </p>
            </div>

            {/* ════ 2. STATS CARDS ════ */}
            <section>
                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {[0, 1, 2].map((i) => (
                            <Card key={i} className="border border-gray-100 shadow-sm">
                                <CardContent className="p-5 space-y-3">
                                    <Skeleton className="w-10 h-10 rounded-xl" />
                                    <Skeleton className="h-7 w-12" />
                                    <Skeleton className="h-4 w-2/3" />
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <StatCard
                            label="Réservations à venir"
                            value={upcomingBookings.length}
                            icon={Calendar}
                            href="/client/bookings"
                            color="emerald"
                        />
                        <StatCard
                            label="Réservations passées"
                            value={pastCount}
                            icon={CheckCircle2}
                            color="gray"
                        />
                        <StatCard
                            label="Mes favoris"
                            value={favoritesCount}
                            icon={Heart}
                            href="/client/favorites"
                            color="red"
                        />
                    </div>
                )}
            </section>

            {/* ════ 3. PROCHAIN RDV ════ */}
            <section>
                <h2 className="text-lg font-semibold text-gray-900 mb-4">
                    Prochain rendez-vous
                </h2>

                {loading ? (
                    <SkeletonCard />
                ) : nextBooking ? (
                    <Card className="bg-gray-900 text-white border-0 shadow-lg overflow-hidden">
                        <CardContent className="p-6">
                            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                                <div className="space-y-2">
                                    <h3 className="text-lg font-semibold">{nextBooking.business_name}</h3>
                                    <p className="text-gray-300 text-sm">{nextBooking.service_name}</p>
                                    <div className="flex items-center gap-4 text-sm text-gray-300 flex-wrap">
                                        <span className="flex items-center gap-1.5">
                                            <Calendar className="w-4 h-4" />
                                            {format(new Date(nextBooking.start_at), "EEEE d MMMM", { locale: fr })}
                                        </span>
                                        <span className="flex items-center gap-1.5">
                                            <Clock className="w-4 h-4" />
                                            {format(new Date(nextBooking.start_at), "HH:mm")} –{" "}
                                            {format(new Date(nextBooking.end_at), "HH:mm")}
                                        </span>
                                    </div>
                                    <Badge className="bg-white/10 text-white border-0 hover:bg-white/10 text-xs gap-1 mt-1">
                                        {nextBooking.booking_type === "SALON" ? (
                                            <><Building2 className="w-3 h-3" /> En salon</>
                                        ) : (
                                            <><Home className="w-3 h-3" /> À domicile{nextBooking.commune_name && ` — ${nextBooking.commune_name}`}</>
                                        )}
                                    </Badge>
                                </div>
                                <div className="flex flex-col sm:flex-row gap-2">
                                    <Link href="/client/bookings">
                                        <Button variant="outline" className="border-white/30 text-white hover:bg-white/10 hover:text-white gap-1 w-full sm:w-auto">
                                            Voir détails
                                            <ArrowRight className="w-4 h-4" />
                                        </Button>
                                    </Link>
                                    {nextBooking.can_cancel && (
                                        <Link href="/client/bookings">
                                            <Button variant="ghost" className="text-red-300 hover:bg-red-900/30 hover:text-red-200 text-xs w-full sm:w-auto">
                                                Annuler
                                            </Button>
                                        </Link>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ) : (
                    <Card className="border border-gray-100 shadow-sm">
                        <CardContent className="p-6 flex flex-col items-center text-center py-10">
                            <div className="w-14 h-14 rounded-full bg-gray-50 flex items-center justify-center mb-4">
                                <Calendar className="w-6 h-6 text-gray-300" />
                            </div>
                            <p className="text-gray-500 mb-4">Pas de rendez-vous à venir</p>
                            <Link href="/search">
                                <Button className="gap-2 rounded-full">
                                    <Search className="w-4 h-4" />
                                    Réserver maintenant
                                </Button>
                            </Link>
                        </CardContent>
                    </Card>
                )}
            </section>

            {/* ════ 4. DERNIERS AVIS ════ */}
            {!loading && reviews.length > 0 && (
                <section>
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-semibold text-gray-900">Mes derniers avis</h2>
                        <Link
                            href="/client/bookings?tab=past"
                            className="text-sm text-gray-500 hover:text-gray-900 transition-colors flex items-center gap-1"
                        >
                            Voir tout <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>
                    <div className="space-y-3">
                        {reviews.map((r) => (
                            <div
                                key={r.id}
                                className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-start gap-3"
                            >
                                {/* Avatar initiale */}
                                <div className="w-9 h-9 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-bold shrink-0 select-none">
                                    {(r.client_name ?? "?")[0].toUpperCase()}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <StarsRow rating={r.rating} />
                                        <span className="text-xs text-gray-400">
                                            {format(new Date(r.created_at), "d MMM yyyy", { locale: fr })}
                                        </span>
                                    </div>
                                    {r.comment && (
                                        <p className="text-sm text-gray-600 mt-1 line-clamp-2">{r.comment}</p>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* ════ 5. CTA SEARCH ════ */}
            <section>
                <Card className="border-0 bg-gradient-to-br from-gray-900 to-gray-800 text-white shadow-lg overflow-hidden">
                    <CardContent className="p-6 flex flex-col md:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                                <Sparkles className="w-5 h-5 text-amber-400" />
                            </div>
                            <div>
                                <p className="font-semibold text-white">Besoin d&apos;un nouveau rendez-vous ?</p>
                                <p className="text-sm text-gray-300 mt-0.5">Des centaines de pros disponibles près de chez vous</p>
                            </div>
                        </div>
                        <Link href="/search" className="shrink-0">
                            <Button
                                variant="outline"
                                className="border-white/30 text-white hover:bg-white/10 hover:text-white gap-2 rounded-full"
                            >
                                <Search className="w-4 h-4" />
                                Rechercher un pro
                            </Button>
                        </Link>
                    </CardContent>
                </Card>
            </section>

        </div>
    );
}
