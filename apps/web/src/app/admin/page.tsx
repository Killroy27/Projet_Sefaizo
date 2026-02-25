"use client";

import { useEffect, useState } from "react";
import { auth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Users, Building2, CalendarRange, TrendingUp } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8013";

const formatFCFA = (v: number) => new Intl.NumberFormat("fr-FR").format(v) + " FCFA";

interface Stats {
    users: { total: number; by_role: Record<string, number> };
    businesses: { total: number; by_status: Record<string, number> };
    bookings_this_month: { total: number; by_status: Record<string, number> };
    revenue_this_month_fcfa: number;
}

export default function AdminDashboardPage() {
    const [stats, setStats] = useState<Stats | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token = auth.getToken();
        if (!token) return;
        fetch(`${API_URL}/api/v1/admin/stats`, { headers: { Authorization: `Bearer ${token}` } })
            .then((r) => r.json())
            .then(setStats)
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    if (loading) return (
        <div className="flex h-[60vh] items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
        </div>
    );

    const CARDS = [
        {
            title: "Utilisateurs",
            value: stats?.users?.total ?? 0,
            sub: `${stats?.users?.by_role?.["PRO"] ?? 0} pros · ${stats?.users?.by_role?.["CLIENT"] ?? 0} clients`,
            icon: Users,
            color: "text-blue-600",
            bg: "bg-blue-50",
        },
        {
            title: "Établissements",
            value: stats?.businesses?.total ?? 0,
            sub: `${stats?.businesses?.by_status?.["ACTIVE"] ?? 0} actifs · ${stats?.businesses?.by_status?.["SUSPENDED"] ?? 0} suspendus`,
            icon: Building2,
            color: "text-purple-600",
            bg: "bg-purple-50",
        },
        {
            title: "RDV ce mois",
            value: stats?.bookings_this_month?.total ?? 0,
            sub: `${stats?.bookings_this_month?.by_status?.["CONFIRMED"] ?? 0} confirmés`,
            icon: CalendarRange,
            color: "text-emerald-600",
            bg: "bg-emerald-50",
        },
        {
            title: "Chiffre d'affaires",
            value: formatFCFA(stats?.revenue_this_month_fcfa ?? 0),
            sub: "Mois en cours (RDV confirmés/terminés)",
            icon: TrendingUp,
            color: "text-orange-600",
            bg: "bg-orange-50",
        },
    ];

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-gray-900">Dashboard</h1>
                <p className="text-gray-500 mt-1">Vue d'ensemble de la plateforme SEFAIZO.</p>
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                {CARDS.map(({ title, value, sub, icon: Icon, color, bg }) => (
                    <Card key={title} className="border-gray-100 shadow-sm">
                        <CardContent className="p-6">
                            <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center mb-4`}>
                                <Icon className={`w-5 h-5 ${color}`} />
                            </div>
                            <p className="text-sm font-medium text-gray-500">{title}</p>
                            <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
                            <p className="text-xs text-gray-400 mt-1">{sub}</p>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Status breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="border-gray-100 shadow-sm">
                    <CardHeader><CardTitle className="text-base">Répartition utilisateurs</CardTitle></CardHeader>
                    <CardContent className="space-y-3">
                        {Object.entries(stats?.users?.by_role ?? {}).map(([role, count]) => (
                            <div key={role} className="flex items-center justify-between">
                                <span className="text-sm text-gray-600 font-medium">{role}</span>
                                <div className="flex items-center gap-3">
                                    <div className="w-32 h-2 bg-gray-100 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-emerald-500 rounded-full"
                                            style={{ width: `${((count / (stats?.users?.total || 1)) * 100).toFixed(0)}%` }}
                                        />
                                    </div>
                                    <span className="text-sm font-bold text-gray-900 w-6 text-right">{count}</span>
                                </div>
                            </div>
                        ))}
                    </CardContent>
                </Card>

                <Card className="border-gray-100 shadow-sm">
                    <CardHeader><CardTitle className="text-base">RDV ce mois par statut</CardTitle></CardHeader>
                    <CardContent className="space-y-3">
                        {Object.entries(stats?.bookings_this_month?.by_status ?? {}).map(([st, count]) => (
                            <div key={st} className="flex items-center justify-between">
                                <span className="text-sm text-gray-600 font-medium">{st}</span>
                                <div className="flex items-center gap-3">
                                    <div className="w-32 h-2 bg-gray-100 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-blue-500 rounded-full"
                                            style={{ width: `${((count / (stats?.bookings_this_month?.total || 1)) * 100).toFixed(0)}%` }}
                                        />
                                    </div>
                                    <span className="text-sm font-bold text-gray-900 w-6 text-right">{count}</span>
                                </div>
                            </div>
                        ))}
                        {Object.keys(stats?.bookings_this_month?.by_status ?? {}).length === 0 && (
                            <p className="text-sm text-gray-400 italic">Aucun RDV ce mois.</p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
