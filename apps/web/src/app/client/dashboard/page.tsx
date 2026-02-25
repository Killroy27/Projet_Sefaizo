"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { auth } from "@/lib/auth";
import { Booking } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { SearchBar } from "@/components/home/SearchBar";
import { formatFCFA } from "@/lib/utils/currency";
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
} from "lucide-react";

export default function DashboardPage() {
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);
    const user = auth.getUser();
    const firstName = user?.first_name || "Client";

    useEffect(() => {
        async function load() {
            try {
                const token = auth.getToken();
                if (!token) return;
                const data = await api.getBookings(token, "CONFIRMED");
                setBookings(Array.isArray(data) ? data.slice(0, 5) : []);
            } catch (e) {
                console.error("Failed to load bookings", e);
            } finally {
                setLoading(false);
            }
        }
        load();
    }, []);

    const nextBooking = bookings[0] ?? null;
    const recentBookings = bookings.slice(0, 3);

    return (
        <div className="space-y-10">
            {/* ════ Welcome ════ */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900">
                    Bonjour, {firstName} 👋
                </h1>
                <p className="text-gray-500 mt-1">
                    Bienvenue sur votre espace SEFAIZO
                </p>
            </div>

            {/* ════ Next Appointment ════ */}
            <section>
                <h2 className="text-lg font-semibold text-gray-900 mb-4">
                    Prochain rendez-vous
                </h2>

                {loading ? (
                    <Skeleton className="h-40 w-full rounded-xl" />
                ) : nextBooking ? (
                    <Card className="bg-gray-900 text-white border-0 shadow-lg overflow-hidden">
                        <CardContent className="p-6">
                            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                                <div className="space-y-2">
                                    <h3 className="text-lg font-semibold">
                                        {nextBooking.business_name}
                                    </h3>
                                    <p className="text-gray-300 text-sm">
                                        {nextBooking.service_name}
                                    </p>
                                    <div className="flex items-center gap-4 text-sm text-gray-300">
                                        <span className="flex items-center gap-1.5">
                                            <Calendar className="w-4 h-4" />
                                            {format(
                                                new Date(nextBooking.start_at),
                                                "EEEE d MMMM",
                                                { locale: fr }
                                            )}
                                        </span>
                                        <span className="flex items-center gap-1.5">
                                            <Clock className="w-4 h-4" />
                                            {format(
                                                new Date(nextBooking.start_at),
                                                "HH:mm"
                                            )}{" "}
                                            –{" "}
                                            {format(
                                                new Date(nextBooking.end_at),
                                                "HH:mm"
                                            )}
                                        </span>
                                    </div>
                                    <Badge className="bg-white/10 text-white border-0 hover:bg-white/10 text-xs gap-1 mt-1">
                                        {nextBooking.mode === "SALON" ? (
                                            <>
                                                <Building2 className="w-3 h-3" />{" "}
                                                En salon
                                            </>
                                        ) : (
                                            <>
                                                <Home className="w-3 h-3" /> À
                                                domicile
                                                {nextBooking.commune_name &&
                                                    ` — ${nextBooking.commune_name}`}
                                            </>
                                        )}
                                    </Badge>
                                </div>
                                <Link href="/client/bookings">
                                    <Button
                                        variant="outline"
                                        className="border-white/30 text-white hover:bg-white/10 hover:text-white gap-1"
                                    >
                                        Voir détails
                                        <ArrowRight className="w-4 h-4" />
                                    </Button>
                                </Link>
                            </div>
                        </CardContent>
                    </Card>
                ) : (
                    <Card className="border border-gray-100 shadow-sm">
                        <CardContent className="p-6 flex flex-col items-center text-center py-10">
                            <div className="w-14 h-14 rounded-full bg-gray-50 flex items-center justify-center mb-4">
                                <Calendar className="w-6 h-6 text-gray-300" />
                            </div>
                            <p className="text-gray-500 mb-4">
                                Pas de rendez-vous à venir
                            </p>
                            <Link href="/search">
                                <Button className="gap-2">
                                    <Search className="w-4 h-4" />
                                    Réserver maintenant
                                </Button>
                            </Link>
                        </CardContent>
                    </Card>
                )}
            </section>

            {/* ════ Quick Search ════ */}
            <section>
                <h2 className="text-lg font-semibold text-gray-900 mb-4">
                    Recherche rapide
                </h2>
                <SearchBar />
            </section>

            {/* ════ Recent Bookings ════ */}
            {recentBookings.length > 0 && (
                <section>
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-semibold text-gray-900">
                            Dernières réservations
                        </h2>
                        <Link
                            href="/client/bookings"
                            className="text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors flex items-center gap-1"
                        >
                            Voir tout
                            <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>
                    <div className="space-y-3">
                        {recentBookings.map((b) => (
                            <div
                                key={b.id}
                                className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-4"
                            >
                                {/* Date */}
                                <div className="flex flex-col items-center justify-center w-12 shrink-0">
                                    <span className="text-lg font-bold text-gray-900">
                                        {format(new Date(b.start_at), "dd")}
                                    </span>
                                    <span className="text-xs text-gray-500 uppercase">
                                        {format(new Date(b.start_at), "MMM", {
                                            locale: fr,
                                        })}
                                    </span>
                                </div>
                                {/* Info */}
                                <div className="flex-1 min-w-0">
                                    <p className="font-medium text-gray-900 truncate text-sm">
                                        {b.business_name}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                        {b.service_name} ·{" "}
                                        {format(
                                            new Date(b.start_at),
                                            "HH:mm"
                                        )}
                                    </p>
                                </div>
                                {/* Price */}
                                <span className="text-sm font-semibold text-gray-900 shrink-0">
                                    {formatFCFA(b.total_price)}
                                </span>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
