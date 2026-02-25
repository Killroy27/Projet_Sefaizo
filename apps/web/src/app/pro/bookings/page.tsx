"use client";

import { useEffect, useState, useCallback } from "react";
import { format, isToday, isThisWeek, parseISO, isPast } from "date-fns";
import { fr } from "date-fns/locale";
import { auth } from "@/lib/auth";
import { ProBooking } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
    Loader2, CalendarRange, Home, Store, ChevronLeft, ChevronRight,
    X, CheckCircle, Download,
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8013";
const PAGE_SIZE = 20;

const formatFCFA = (v: number) => new Intl.NumberFormat("fr-FR").format(v) + " FCFA";

type TabKey = "today" | "week" | "all";

const STATUS_OPTIONS = [
    { value: "ALL", label: "Tous les statuts" },
    { value: "CONFIRMED", label: "Confirmées" },
    { value: "CANCELLED_BY_CLIENT", label: "Annulées (client)" },
    { value: "CANCELLED_BY_PRO", label: "Annulées (pro)" },
    { value: "DONE", label: "Terminées" },
];

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
    CONFIRMED: { label: "Confirmée", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    CANCELLED_BY_CLIENT: { label: "Annulée (client)", className: "bg-orange-50 text-orange-700 border-orange-200" },
    CANCELLED_BY_PRO: { label: "Annulée (pro)", className: "bg-red-50 text-red-700 border-red-200" },
    DONE: { label: "Terminée", className: "bg-gray-100 text-gray-600 border-gray-200" },
    PENDING: { label: "En attente", className: "bg-yellow-50 text-yellow-700 border-yellow-200" },
};

export default function ProBookingsPage() {
    const [tab, setTab] = useState<TabKey>("all");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [page, setPage] = useState(1);

    const [loading, setLoading] = useState(true);
    const [bookings, setBookings] = useState<ProBooking[]>([]);
    const [total, setTotal] = useState(0);

    // Cancel dialog
    const [cancelBooking, setCancelBooking] = useState<ProBooking | null>(null);
    const [cancelReason, setCancelReason] = useState("");
    const [cancelling, setCancelling] = useState(false);

    // Done dialog
    const [doneBooking, setDoneBooking] = useState<ProBooking | null>(null);
    const [doneSaving, setDoneSaving] = useState(false);

    const buildQuery = useCallback(() => {
        const params = new URLSearchParams();
        params.set("limit", PAGE_SIZE.toString());
        params.set("page", page.toString());
        if (statusFilter !== "ALL") params.set("status", statusFilter);

        if (tab === "today") {
            const today = format(new Date(), "yyyy-MM-dd");
            params.set("date_from", today);
            params.set("date_to", today);
        } else if (tab === "week") {
            const now = new Date();
            const mon = new Date(now);
            mon.setDate(now.getDate() - ((now.getDay() + 6) % 7));
            const sun = new Date(mon);
            sun.setDate(mon.getDate() + 6);
            params.set("date_from", format(mon, "yyyy-MM-dd"));
            params.set("date_to", format(sun, "yyyy-MM-dd"));
        } else {
            if (dateFrom) params.set("date_from", dateFrom);
            if (dateTo) params.set("date_to", dateTo);
        }
        return params.toString();
    }, [tab, statusFilter, dateFrom, dateTo, page]);

    const fetchBookings = useCallback(async () => {
        setLoading(true);
        const token = auth.getToken();
        if (!token) { setLoading(false); return; }

        try {
            const res = await fetch(`${API_URL}/api/v1/pro/bookings?${buildQuery()}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) {
                const data: ProBooking[] = await res.json();
                setBookings(data);
                setTotal(data.length < PAGE_SIZE && page === 1 ? data.length : page * PAGE_SIZE);
            }
        } catch (err) {
            toast.error("Impossible de charger les réservations.");
        } finally {
            setLoading(false);
        }
    }, [buildQuery, page]);

    useEffect(() => { fetchBookings(); }, [fetchBookings]);

    // Reset page on filter change
    useEffect(() => { setPage(1); }, [tab, statusFilter, dateFrom, dateTo]);

    // ─── Cancel ───
    const handleCancel = async () => {
        if (!cancelBooking || !cancelReason.trim()) { toast.error("Raison obligatoire."); return; }
        setCancelling(true);
        const token = auth.getToken()!;
        try {
            const res = await fetch(`${API_URL}/api/v1/pro/bookings/${cancelBooking.id}/cancel`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ reason: cancelReason }),
            });
            if (!res.ok) throw new Error();
            toast.success("RDV annulé.");
            setCancelBooking(null);
            setCancelReason("");
            fetchBookings();
        } catch { toast.error("Impossible d'annuler."); }
        finally { setCancelling(false); }
    };

    // ─── Export CSV ───
    const exportCSV = () => {
        if (!bookings.length) return;
        const headers = ["Date", "Client", "Service", "Mode", "Commune", "Prix", "Statut"];
        const rows = bookings.map((b) => [
            format(parseISO(b.start_at), "dd/MM/yyyy HH:mm"),
            b.client_name || "—",
            b.service_name || "—",
            b.booking_type,
            b.commune_name || "—",
            b.total_price_amount,
            b.status,
        ]);
        const csv = [headers, ...rows].map((r) => r.join(";")).join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `reservations_${format(new Date(), "yyyy-MM-dd")}.csv`;
        a.click();
    };

    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    return (
        <div className="space-y-6 max-w-6xl">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900 flex items-center gap-3">
                        <CalendarRange className="w-7 h-7 text-emerald-600" />
                        Réservations
                    </h1>
                    <p className="text-gray-500 mt-1">Gérez vos rendez-vous reçus.</p>
                </div>
                <Button variant="outline" onClick={exportCSV} className="gap-2 self-start sm:self-auto">
                    <Download className="w-4 h-4" />
                    Exporter CSV
                </Button>
            </div>

            {/* Tabs */}
            <Tabs value={tab} onValueChange={(v) => setTab(v as TabKey)}>
                <TabsList className="bg-gray-100">
                    <TabsTrigger value="today">Aujourd'hui</TabsTrigger>
                    <TabsTrigger value="week">Cette semaine</TabsTrigger>
                    <TabsTrigger value="all">Tout</TabsTrigger>
                </TabsList>
            </Tabs>

            {/* Filters */}
            <Card className="border-gray-100 shadow-sm">
                <CardContent className="p-4">
                    <div className="flex flex-wrap gap-3 items-end">
                        <div className="space-y-1">
                            <Label className="text-xs text-gray-500">Statut</Label>
                            <Select value={statusFilter} onValueChange={setStatusFilter}>
                                <SelectTrigger className="w-[200px]">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {STATUS_OPTIONS.map((o) => (
                                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs text-gray-500">Date début</Label>
                            <Input
                                type="date"
                                value={dateFrom}
                                onChange={(e) => setDateFrom(e.target.value)}
                                className="w-[160px]"
                                disabled={tab !== "all"}
                            />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs text-gray-500">Date fin</Label>
                            <Input
                                type="date"
                                value={dateTo}
                                onChange={(e) => setDateTo(e.target.value)}
                                className="w-[160px]"
                                disabled={tab !== "all"}
                            />
                        </div>
                        <Button onClick={fetchBookings} className="bg-gray-900 hover:bg-gray-800 gap-2">
                            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                            Filtrer
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Content */}
            {loading ? (
                <div className="flex h-40 items-center justify-center">
                    <Loader2 className="w-7 h-7 animate-spin text-emerald-600" />
                </div>
            ) : bookings.length === 0 ? (
                <Card className="border-dashed border-2 border-gray-200 shadow-none bg-transparent">
                    <CardContent className="flex flex-col items-center justify-center py-16 gap-3 text-center">
                        <CalendarRange className="w-12 h-12 text-gray-300" />
                        <p className="text-gray-500 font-medium">Aucune réservation trouvée</p>
                        <p className="text-gray-400 text-sm">Essayez une autre période ou un autre filtre.</p>
                    </CardContent>
                </Card>
            ) : (
                <>
                    {/* Desktop table */}
                    <div className="hidden md:block overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50 text-left">
                                <tr>
                                    {["Date & Heure", "Client", "Service", "Mode", "Prix", "Statut", "Actions"].map((h) => (
                                        <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-100">
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {bookings.map((b) => {
                                    const st = STATUS_BADGE[b.status] || { label: b.status, className: "bg-gray-100 text-gray-600" };
                                    const canCancel = b.status === "CONFIRMED";
                                    const canDone = b.status === "CONFIRMED" && isPast(parseISO(b.end_at));
                                    return (
                                        <tr key={b.id} className="hover:bg-gray-50/50 transition-colors">
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                <p className="font-medium text-gray-900">{format(parseISO(b.start_at), "dd MMM yyyy", { locale: fr })}</p>
                                                <p className="text-gray-400 text-xs">{format(parseISO(b.start_at), "HH:mm")} → {format(parseISO(b.end_at), "HH:mm")}</p>
                                            </td>
                                            <td className="px-4 py-3 font-medium text-gray-900">{b.client_name || <span className="text-gray-400 italic">Anonyme</span>}</td>
                                            <td className="px-4 py-3 text-gray-600 max-w-[160px] truncate">{b.service_name}</td>
                                            <td className="px-4 py-3">
                                                <Badge variant="outline" className={b.booking_type === "SALON" ? "border-gray-200 text-gray-600" : "border-emerald-200 text-emerald-700"}>
                                                    {b.booking_type === "SALON"
                                                        ? <><Store className="w-3 h-3 mr-1" />Salon</>
                                                        : <><Home className="w-3 h-3 mr-1" />{b.commune_name}</>
                                                    }
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3 font-semibold text-gray-900 whitespace-nowrap">{formatFCFA(b.total_price_amount)}</td>
                                            <td className="px-4 py-3">
                                                <Badge variant="outline" className={st.className}>{st.label}</Badge>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-1.5">
                                                    {canDone && (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="h-7 px-2 text-xs text-emerald-700 border-emerald-200 hover:bg-emerald-50 gap-1"
                                                            onClick={() => setDoneBooking(b)}
                                                        >
                                                            <CheckCircle className="w-3 h-3" />
                                                            Terminé
                                                        </Button>
                                                    )}
                                                    {canCancel && (
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            className="h-7 px-2 text-xs text-red-600 border-red-200 hover:bg-red-50 gap-1"
                                                            onClick={() => { setCancelBooking(b); setCancelReason(""); }}
                                                        >
                                                            <X className="w-3 h-3" />
                                                            Annuler
                                                        </Button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {/* Mobile cards */}
                    <div className="md:hidden space-y-3">
                        {bookings.map((b) => {
                            const st = STATUS_BADGE[b.status] || { label: b.status, className: "bg-gray-100 text-gray-600" };
                            const canCancel = b.status === "CONFIRMED";
                            const canDone = b.status === "CONFIRMED" && isPast(parseISO(b.end_at));
                            return (
                                <Card key={b.id} className="border-gray-100 shadow-sm">
                                    <CardContent className="p-4 space-y-3">
                                        <div className="flex items-start justify-between">
                                            <div>
                                                <p className="font-semibold text-gray-900">{b.client_name || "Client anonyme"}</p>
                                                <p className="text-sm text-gray-500">{b.service_name}</p>
                                            </div>
                                            <Badge variant="outline" className={st.className}>{st.label}</Badge>
                                        </div>
                                        <div className="flex items-center justify-between text-sm">
                                            <span className="text-gray-500">{format(parseISO(b.start_at), "dd MMM • HH:mm", { locale: fr })}</span>
                                            <span className="font-bold text-gray-900">{formatFCFA(b.total_price_amount)}</span>
                                        </div>
                                        <div className="flex items-center gap-2 pt-1 border-t border-gray-50">
                                            {canDone && (
                                                <Button size="sm" variant="outline" className="flex-1 text-emerald-700 border-emerald-200 gap-1 text-xs" onClick={() => setDoneBooking(b)}>
                                                    <CheckCircle className="w-3 h-3" /> Terminé
                                                </Button>
                                            )}
                                            {canCancel && (
                                                <Button size="sm" variant="outline" className="flex-1 text-red-600 border-red-200 gap-1 text-xs" onClick={() => { setCancelBooking(b); setCancelReason(""); }}>
                                                    <X className="w-3 h-3" /> Annuler
                                                </Button>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>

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
                </>
            )}

            {/* ═══ Cancel Dialog ═══ */}
            <Dialog open={!!cancelBooking} onOpenChange={(v) => { if (!v) setCancelBooking(null); }}>
                <DialogContent className="sm:max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Annuler le rendez-vous</DialogTitle>
                        <DialogDescription>
                            Raison de l'annulation (visible par le client). Cette action est irréversible.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2 py-2">
                        <Label>Raison *</Label>
                        <Textarea
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            placeholder="Ex: Fermeture exceptionnelle, problème de santé..."
                            rows={3}
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setCancelBooking(null)} disabled={cancelling}>
                            Retour
                        </Button>
                        <Button variant="destructive" onClick={handleCancel} disabled={cancelling} className="gap-2">
                            {cancelling && <Loader2 className="w-4 h-4 animate-spin" />}
                            Confirmer l'annulation
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ═══ Mark Done Dialog ═══ */}
            <Dialog open={!!doneBooking} onOpenChange={(v) => { if (!v) setDoneBooking(null); }}>
                <DialogContent className="sm:max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Marquer comme terminé</DialogTitle>
                        <DialogDescription>
                            Confirmez que la prestation pour{" "}
                            <span className="font-medium text-gray-900">{doneBooking?.client_name || "ce client"}</span> a bien eu lieu.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDoneBooking(null)}>Annuler</Button>
                        <Button
                            className="bg-emerald-600 hover:bg-emerald-700 gap-2"
                            disabled={doneSaving}
                            onClick={async () => {
                                if (!doneBooking) return;
                                setDoneSaving(true);
                                const token = auth.getToken()!;
                                try {
                                    // Note: update the backend endpoint as needed (PATCH status)
                                    const res = await fetch(`${API_URL}/api/v1/pro/bookings/${doneBooking.id}/done`, {
                                        method: "POST",
                                        headers: { Authorization: `Bearer ${token}` },
                                    });
                                    if (!res.ok) throw new Error();
                                    toast.success("RDV marqué comme terminé !");
                                    setDoneBooking(null);
                                    fetchBookings();
                                } catch {
                                    toast.error("Impossible de mettre à jour le statut.");
                                } finally {
                                    setDoneSaving(false);
                                }
                            }}
                        >
                            {doneSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                            <CheckCircle className="w-4 h-4" />
                            Confirmer
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
