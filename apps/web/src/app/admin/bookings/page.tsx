"use client";

import { useEffect, useState, useCallback } from "react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { auth } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2, CalendarRange, ChevronLeft, ChevronRight, Home, Store } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8013";
const formatFCFA = (v: number) => new Intl.NumberFormat("fr-FR").format(v) + " FCFA";

const STATUS_BADGE: Record<string, string> = {
    CONFIRMED: "bg-emerald-50 text-emerald-700 border-emerald-200",
    CANCELLED_BY_CLIENT: "bg-orange-50 text-orange-700 border-orange-200",
    CANCELLED_BY_PRO: "bg-red-50 text-red-700 border-red-200",
    DONE: "bg-gray-100 text-gray-600 border-gray-200",
    PENDING: "bg-yellow-50 text-yellow-700 border-yellow-200",
};

interface AdminBooking {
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

export default function AdminBookingsPage() {
    const [loading, setLoading] = useState(true);
    const [items, setItems] = useState<AdminBooking[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const LIMIT = 20;

    const fetchData = useCallback(async () => {
        setLoading(true);
        const token = auth.getToken();
        if (!token) return;
        const params = new URLSearchParams({ page: page.toString(), limit: LIMIT.toString() });
        if (statusFilter !== "ALL") params.set("status", statusFilter);
        if (dateFrom) params.set("date_from", dateFrom);
        if (dateTo) params.set("date_to", dateTo);
        try {
            const res = await fetch(`${API_URL}/api/v1/admin/bookings?${params}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await res.json();
            setItems(data.items);
            setTotal(data.total);
        } catch { toast.error("Erreur de chargement"); }
        finally { setLoading(false); }
    }, [page, statusFilter, dateFrom, dateTo]);

    useEffect(() => { fetchData(); }, [fetchData]);
    useEffect(() => { setPage(1); }, [statusFilter, dateFrom, dateTo]);

    const totalPages = Math.max(1, Math.ceil(total / LIMIT));

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-gray-900 flex items-center gap-3">
                    <CalendarRange className="w-7 h-7 text-emerald-600" />
                    Toutes les réservations
                </h1>
                <p className="text-gray-500 mt-1">{total} réservation{total !== 1 ? "s" : ""} au total</p>
            </div>

            {/* Filters */}
            <Card className="border-gray-100 shadow-sm">
                <CardContent className="p-4 flex flex-wrap gap-3 items-end">
                    <div className="space-y-1">
                        <Label className="text-xs text-gray-500">Statut</Label>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="ALL">Tous les statuts</SelectItem>
                                <SelectItem value="CONFIRMED">Confirmées</SelectItem>
                                <SelectItem value="CANCELLED_BY_CLIENT">Annulées (client)</SelectItem>
                                <SelectItem value="CANCELLED_BY_PRO">Annulées (pro)</SelectItem>
                                <SelectItem value="DONE">Terminées</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1">
                        <Label className="text-xs text-gray-500">Date début</Label>
                        <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-[160px]" />
                    </div>
                    <div className="space-y-1">
                        <Label className="text-xs text-gray-500">Date fin</Label>
                        <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-[160px]" />
                    </div>
                    <Button onClick={() => { setPage(1); fetchData(); }} className="bg-gray-900 hover:bg-gray-800">
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Filtrer"}
                    </Button>
                </CardContent>
            </Card>

            {/* Table */}
            {loading ? (
                <div className="flex h-40 items-center justify-center">
                    <Loader2 className="w-7 h-7 animate-spin text-emerald-600" />
                </div>
            ) : (
                <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50 text-left">
                            <tr>
                                {["Date & Heure", "Client", "Établissement", "Service", "Mode", "Total", "Statut"].map((h) => (
                                    <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-100">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {items.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-12 text-center text-gray-400">Aucune réservation.</td>
                                </tr>
                            ) : items.map((b) => (
                                <tr key={b.id} className="hover:bg-gray-50/50 transition-colors">
                                    <td className="px-4 py-3 whitespace-nowrap">
                                        {b.date ? (
                                            <>
                                                <p className="font-medium">{format(parseISO(b.date), "dd MMM yyyy", { locale: fr })}</p>
                                                <p className="text-gray-400 text-xs">{format(parseISO(b.date), "HH:mm")}</p>
                                            </>
                                        ) : "—"}
                                    </td>
                                    <td className="px-4 py-3">
                                        <p className="font-medium text-gray-900">{b.client_name || "Anonyme"}</p>
                                        <p className="text-gray-400 text-xs">{b.client_email}</p>
                                    </td>
                                    <td className="px-4 py-3 text-gray-700">{b.business_name || "—"}</td>
                                    <td className="px-4 py-3 text-gray-600 max-w-[140px] truncate">{b.service_name || "—"}</td>
                                    <td className="px-4 py-3">
                                        <Badge variant="outline" className={b.booking_type === "SALON" ? "border-gray-200 text-gray-600" : "border-emerald-200 text-emerald-700"}>
                                            {b.booking_type === "SALON" ? <><Store className="w-3 h-3 mr-1" />Salon</> : <><Home className="w-3 h-3 mr-1" />Domicile</>}
                                        </Badge>
                                    </td>
                                    <td className="px-4 py-3 font-bold whitespace-nowrap">{formatFCFA(b.total_price_amount)}</td>
                                    <td className="px-4 py-3">
                                        <Badge variant="outline" className={STATUS_BADGE[b.status] || "bg-gray-100 text-gray-600"}>
                                            {b.status}
                                        </Badge>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Pagination */}
            <div className="flex items-center justify-between text-sm text-gray-500">
                <span>Page {page} sur {totalPages}</span>
                <div className="flex gap-2">
                    <Button variant="outline" size="icon" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
                        <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" size="icon" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages}>
                        <ChevronRight className="w-4 h-4" />
                    </Button>
                </div>
            </div>
        </div>
    );
}
