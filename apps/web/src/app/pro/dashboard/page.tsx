"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { auth } from "@/lib/auth";
import { ProBusiness, ProBooking } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatFCFA } from "@/lib/utils/currency";
import { format, isToday, isThisWeek, startOfDay } from "date-fns";
import { fr } from "date-fns/locale";
import {
    Loader2, Store, Scissors, Clock, Home, Building2,
    Calendar, CalendarDays, Banknote, MapPin, CheckCircle2, ChevronRight, Lock
} from "lucide-react";

export default function ProDashboardPage() {
    const [loading, setLoading] = useState(true);
    const [business, setBusiness] = useState<ProBusiness | null>(null);
    const [bookings, setBookings] = useState<ProBooking[]>([]);

    useEffect(() => {
        async function loadData() {
            try {
                const token = auth.getToken();
                if (!token) return;

                const biz = await api.getProBusiness(token);
                setBusiness(biz);

                if (biz) {
                    // Fetch bookings for dashboard stats
                    const todayStr = format(startOfDay(new Date()), "yyyy-MM-dd");
                    const bks = await api.getProBookings(token, todayStr, 5);
                    setBookings(bks);
                }
            } catch (err) {
                console.error("Failed to load pro dashboard data", err);
            } finally {
                setLoading(false);
            }
        }
        loadData();
    }, []);

    if (loading) {
        return (
            <div className="flex h-[80vh] items-center justify-center">
                <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
            </div>
        );
    }

    // ----------------------------------------------------
    // STATE A: ONBOARDING CHECKLIST
    // ----------------------------------------------------
    if (!business) {
        return (
            <div className="max-w-4xl mx-auto space-y-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Bienvenue sur SEFAIZO Pro !</h1>
                    <p className="text-gray-500 mt-2 text-lg">
                        Configurez votre espace en quelques étapes pour commencer à recevoir des réservations.
                    </p>
                </div>

                {/* Progress bar (0%) */}
                <div className="space-y-2">
                    <div className="flex justify-between text-sm font-medium text-gray-500">
                        <span>Progression de la configuration</span>
                        <span>0%</span>
                    </div>
                    <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 transition-all w-0" />
                    </div>
                </div>

                <div className="grid gap-4">
                    {/* Step 1 */}
                    <Card className="border-emerald-100 bg-emerald-50/30 shadow-sm relative overflow-hidden">
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-500" />
                        <CardHeader className="flex flex-row items-start justify-between pb-2">
                            <div className="space-y-1.5">
                                <CardTitle className="text-xl flex items-center gap-2">
                                    <Store className="w-5 h-5 text-emerald-600" />
                                    Créer votre fiche pro
                                </CardTitle>
                                <CardDescription className="text-base">
                                    Renseignez le nom, l'adresse et les informations de votre établissement ou de votre profil freelance.
                                </CardDescription>
                            </div>
                            <Badge variant="outline" className="bg-white text-emerald-700 border-emerald-200">
                                À faire
                            </Badge>
                        </CardHeader>
                        <CardContent>
                            <Button asChild className="bg-emerald-600 hover:bg-emerald-700 gap-2">
                                <Link href="/pro/business">
                                    Commencer <ChevronRight className="w-4 h-4" />
                                </Link>
                            </Button>
                        </CardContent>
                    </Card>

                    {/* Step 2 */}
                    <Card className="border-gray-100 opacity-60">
                        <CardHeader className="flex flex-row items-start justify-between pb-2">
                            <div className="space-y-1.5">
                                <CardTitle className="text-xl flex items-center gap-2 text-gray-500">
                                    <Scissors className="w-5 h-5 text-gray-400" />
                                    Ajouter vos services
                                </CardTitle>
                                <CardDescription className="text-base">
                                    Créez votre carte de prestations avec vos tarifs et durées.
                                </CardDescription>
                            </div>
                            <Lock className="w-5 h-5 text-gray-300" />
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-gray-400">Terminez l'étape 1 d'abord.</p>
                        </CardContent>
                    </Card>

                    {/* Step 3 */}
                    <Card className="border-gray-100 opacity-60">
                        <CardHeader className="flex flex-row items-start justify-between pb-2">
                            <div className="space-y-1.5">
                                <CardTitle className="text-xl flex items-center gap-2 text-gray-500">
                                    <Clock className="w-5 h-5 text-gray-400" />
                                    Définir vos horaires
                                </CardTitle>
                                <CardDescription className="text-base">
                                    Indiquez vos jours et heures d'ouverture.
                                </CardDescription>
                            </div>
                            <Lock className="w-5 h-5 text-gray-300" />
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-gray-400">Terminez l'étape 1 d'abord.</p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    // ----------------------------------------------------
    // STATE B: DASHBOARD WITH STATS
    // ----------------------------------------------------

    // Quick calculations (mocking total revenue using all bookings for simplicity, 
    // real app would fetch specific date ranges for each stat)
    const todayBookings = bookings.filter(b => isToday(new Date(b.start_at)));
    const thisWeekBookings = bookings.filter(b => isThisWeek(new Date(b.start_at), { weekStartsOn: 1 }));
    const monthlyRevenue = bookings.filter(b => b.status === "DONE" || b.status === "CONFIRMED")
        .reduce((sum, b) => sum + b.total_price_amount, 0);

    return (
        <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900">
                        {business.name}
                    </h1>
                    <p className="text-gray-500 flex items-center gap-2 mt-1">
                        <MapPin className="w-4 h-4" />
                        {business.address_text || business.primary_commune_id || "Adresse non définie"}
                        <span className="text-gray-300">•</span>
                        {business.is_salon && <Badge variant="secondary" className="bg-blue-50 text-blue-700 hover:bg-blue-50">Salon</Badge>}
                        {business.is_home_service && <Badge variant="secondary" className="bg-amber-50 text-amber-700 hover:bg-amber-50">Domicile</Badge>}
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <Button variant="outline" asChild>
                        <Link href={`/business/${business.id}`} target="_blank">
                            Voir ma page publique
                        </Link>
                    </Button>
                    <Button className="bg-gray-900 hover:bg-gray-800" asChild>
                        <Link href="/pro/services">
                            Ajouter un service
                        </Link>
                    </Button>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="border-gray-100 shadow-sm">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-500">RDV aujourd'hui</p>
                            <Calendar className="w-4 h-4 text-gray-400" />
                        </div>
                        <div className="mt-2 flex items-baseline gap-2">
                            <span className="text-3xl font-bold text-gray-900">{todayBookings.length}</span>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-gray-100 shadow-sm">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-500">RDV cette semaine</p>
                            <CalendarDays className="w-4 h-4 text-gray-400" />
                        </div>
                        <div className="mt-2 flex items-baseline gap-2">
                            <span className="text-3xl font-bold text-gray-900">{thisWeekBookings.length}</span>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-gray-100 shadow-sm">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-500">Revenu attendu (30j)</p>
                            <Banknote className="w-4 h-4 text-emerald-500" />
                        </div>
                        <div className="mt-2 flex items-baseline gap-2">
                            <span className="text-3xl font-bold text-emerald-600">{formatFCFA(monthlyRevenue)}</span>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-gray-100 shadow-sm">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-gray-500">Services actifs</p>
                            <Scissors className="w-4 h-4 text-blue-500" />
                        </div>
                        <div className="mt-2 flex items-baseline gap-2">
                            <span className="text-3xl font-bold text-gray-900">{business.services_count}</span>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid lg:grid-cols-3 gap-8">
                {/* Upcoming Bookings */}
                <div className="lg:col-span-2 space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-semibold text-gray-900">Prochains rendez-vous</h2>
                        <Button variant="link" className="text-emerald-600 font-medium p-0" asChild>
                            <Link href="/pro/bookings">Voir tout</Link>
                        </Button>
                    </div>

                    {bookings.length === 0 ? (
                        <Card className="border-dashed border-2 border-gray-200 shadow-none bg-transparent">
                            <CardContent className="flex flex-col items-center justify-center p-12 text-center text-gray-500">
                                <Calendar className="w-12 h-12 text-gray-300 mb-4" />
                                <p>Aucun rendez-vous à venir.</p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="space-y-3">
                            {bookings.map((booking) => (
                                <Card key={booking.id} className="border-gray-100 shadow-sm hover:shadow transition-shadow overflow-hidden">
                                    <div className="flex flex-col sm:flex-row">
                                        <div className="bg-gray-50 px-4 py-3 sm:w-32 flex sm:flex-col items-center sm:justify-center border-b sm:border-b-0 sm:border-r border-gray-100 gap-2 sm:gap-0">
                                            <span className="text-sm text-gray-500 capitalize">
                                                {format(new Date(booking.start_at), "MMM")}
                                            </span>
                                            <span className="text-2xl font-bold text-gray-900">
                                                {format(new Date(booking.start_at), "dd")}
                                            </span>
                                            <span className="text-sm font-medium text-emerald-600 sm:mt-1">
                                                {format(new Date(booking.start_at), "HH:mm")}
                                            </span>
                                        </div>
                                        <div className="p-4 flex-1 flex flex-col justify-center">
                                            <div className="flex items-start justify-between">
                                                <div>
                                                    <h3 className="font-medium text-lg text-gray-900">
                                                        {booking.client_name || "Client SEFAIZO"}
                                                    </h3>
                                                    <p className="text-gray-500 text-sm mt-0.5">
                                                        {booking.service_name}
                                                    </p>
                                                </div>
                                                <Badge
                                                    className={`
                                                        ${booking.booking_type === "SALON" ? "bg-blue-50 text-blue-700 hover:bg-blue-50" : "bg-amber-50 text-amber-700 hover:bg-amber-50"}
                                                    `}
                                                    variant="secondary"
                                                >
                                                    {booking.booking_type === "SALON" ? (
                                                        <span className="flex items-center gap-1"><Building2 className="w-3 h-3" /> En salon</span>
                                                    ) : (
                                                        <span className="flex items-center gap-1"><Home className="w-3 h-3" /> {booking.commune_name}</span>
                                                    )}
                                                </Badge>
                                            </div>
                                            <div className="mt-3 flex items-center justify-between items-end border-t border-gray-50 pt-3">
                                                <span className="text-sm font-medium text-gray-900">
                                                    Prix: {formatFCFA(booking.total_price_amount)}
                                                </span>
                                                <Badge variant="outline" className={`${booking.status === "CONFIRMED" ? "text-emerald-600 border-emerald-200 bg-emerald-50" : "text-gray-500"}`}>
                                                    {booking.status}
                                                </Badge>
                                            </div>
                                        </div>
                                    </div>
                                </Card>
                            ))}
                        </div>
                    )}
                </div>

                {/* Actions */}
                <div className="space-y-4">
                    <h2 className="text-xl font-semibold text-gray-900">Actions rapides</h2>
                    <div className="grid gap-3">
                        <Button variant="outline" className="justify-start h-14 bg-white hover:bg-gray-50 hover:text-gray-900" asChild>
                            <Link href="/pro/agenda">
                                <Calendar className="w-5 h-5 mr-3 text-gray-400" />
                                Voir mon agenda
                            </Link>
                        </Button>
                        <Button variant="outline" className="justify-start h-14 bg-white hover:bg-gray-50 hover:text-gray-900" asChild>
                            <Link href="/pro/services">
                                <Scissors className="w-5 h-5 mr-3 text-gray-400" />
                                Gérer mes services
                            </Link>
                        </Button>
                        {business.is_home_service && (
                            <Button variant="outline" className="justify-start h-14 bg-white hover:bg-gray-50 hover:text-gray-900" asChild>
                                <Link href="/pro/domicile">
                                    <Home className="w-5 h-5 mr-3 text-gray-400" />
                                    Frais de déplacement
                                </Link>
                            </Button>
                        )}
                        <Button variant="outline" className="justify-start h-14 bg-white hover:bg-gray-50 hover:text-gray-900" asChild>
                            <Link href="/pro/business">
                                <Store className="w-5 h-5 mr-3 text-gray-400" />
                                Paramètres du salon
                            </Link>
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
