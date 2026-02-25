"use client";

import { useEffect, useState, useCallback } from "react";
import { auth } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
    Loader2, Search, Building2, ChevronLeft, ChevronRight,
    ShieldOff, ShieldCheck, Eye
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8013";

interface AdminBusiness {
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

const STATUS_BADGE: Record<string, string> = {
    ACTIVE: "bg-emerald-50 text-emerald-700 border-emerald-200",
    SUSPENDED: "bg-red-50 text-red-700 border-red-200",
    PENDING: "bg-yellow-50 text-yellow-700 border-yellow-200",
};

export default function AdminBusinessesPage() {
    const [loading, setLoading] = useState(true);
    const [items, setItems] = useState<AdminBusiness[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const LIMIT = 20;

    // Detail/suspend dialog
    const [selected, setSelected] = useState<AdminBusiness | null>(null);
    const [detailOpen, setDetailOpen] = useState(false);
    const [suspendOpen, setSuspendOpen] = useState(false);
    const [suspendReason, setSuspendReason] = useState("");
    const [suspending, setSuspending] = useState(false);

    const fetchData = useCallback(async () => {
        setLoading(true);
        const token = auth.getToken();
        if (!token) return;
        const params = new URLSearchParams({ page: page.toString(), limit: LIMIT.toString() });
        if (statusFilter !== "ALL") params.set("status", statusFilter);
        if (search) params.set("search", search);
        try {
            const res = await fetch(`${API_URL}/api/v1/admin/businesses?${params}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await res.json();
            setItems(data.items);
            setTotal(data.total);
        } catch { toast.error("Erreur de chargement"); }
        finally { setLoading(false); }
    }, [page, statusFilter, search]);

    useEffect(() => { fetchData(); }, [fetchData]);
    useEffect(() => { setPage(1); }, [statusFilter, search]);

    const handleSuspend = async () => {
        if (!selected || !suspendReason.trim()) { toast.error("Raison obligatoire"); return; }
        setSuspending(true);
        const token = auth.getToken()!;
        try {
            const res = await fetch(`${API_URL}/api/v1/admin/businesses/${selected.id}/suspend`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ reason: suspendReason }),
            });
            if (!res.ok) throw new Error();
            toast.success("Établissement suspendu.");
            setSuspendOpen(false);
            setSuspendReason("");
            fetchData();
        } catch { toast.error("Impossible de suspendre."); }
        finally { setSuspending(false); }
    };

    const handleActivate = async (biz: AdminBusiness) => {
        const token = auth.getToken()!;
        try {
            const res = await fetch(`${API_URL}/api/v1/admin/businesses/${biz.id}/activate`, {
                method: "PATCH",
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) throw new Error();
            toast.success("Établissement réactivé.");
            fetchData();
        } catch { toast.error("Impossible de réactiver."); }
    };

    const totalPages = Math.max(1, Math.ceil(total / LIMIT));

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900 flex items-center gap-3">
                        <Building2 className="w-7 h-7 text-emerald-600" />
                        Établissements
                    </h1>
                    <p className="text-gray-500 mt-1">{total} établissement{total !== 1 ? "s" : ""} enregistré{total !== 1 ? "s" : ""}</p>
                </div>
            </div>

            {/* Filters */}
            <Card className="border-gray-100 shadow-sm">
                <CardContent className="p-4 flex flex-wrap gap-3 items-end">
                    <div className="space-y-1 flex-1 min-w-[200px]">
                        <Label className="text-xs text-gray-500">Rechercher</Label>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nom de l'établissement..." className="pl-9" />
                        </div>
                    </div>
                    <div className="space-y-1">
                        <Label className="text-xs text-gray-500">Statut</Label>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="ALL">Tous</SelectItem>
                                <SelectItem value="ACTIVE">Actif</SelectItem>
                                <SelectItem value="SUSPENDED">Suspendu</SelectItem>
                                <SelectItem value="PENDING">En attente</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <Button onClick={fetchData} className="bg-gray-900 hover:bg-gray-800">
                        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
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
                                {["Nom", "Propriétaire", "Commune", "Services", "RDV", "Statut", "Actions"].map((h) => (
                                    <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-100">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {items.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-12 text-center text-gray-400">Aucun résultat.</td>
                                </tr>
                            ) : items.map((biz) => (
                                <tr key={biz.id} className="hover:bg-gray-50/50 transition-colors">
                                    <td className="px-4 py-3 font-semibold text-gray-900">{biz.name}</td>
                                    <td className="px-4 py-3">
                                        <p className="text-gray-900 font-medium">{biz.owner_name || "—"}</p>
                                        <p className="text-gray-400 text-xs">{biz.owner_email}</p>
                                    </td>
                                    <td className="px-4 py-3 text-gray-600">{biz.commune || "—"}</td>
                                    <td className="px-4 py-3 text-center font-bold text-gray-900">{biz.services_count}</td>
                                    <td className="px-4 py-3 text-center font-bold text-gray-900">{biz.bookings_count}</td>
                                    <td className="px-4 py-3">
                                        <Badge variant="outline" className={STATUS_BADGE[biz.status] || "bg-gray-100 text-gray-600"}>
                                            {biz.status}
                                        </Badge>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-1">
                                            <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-gray-400 hover:text-gray-900"
                                                title="Détails" onClick={() => { setSelected(biz); setDetailOpen(true); }}>
                                                <Eye className="w-3.5 h-3.5" />
                                            </Button>
                                            {biz.status === "ACTIVE" ? (
                                                <Button size="sm" variant="ghost"
                                                    className="h-7 px-2 text-xs text-red-600 hover:bg-red-50 gap-1"
                                                    onClick={() => { setSelected(biz); setSuspendOpen(true); }}>
                                                    <ShieldOff className="w-3 h-3" /> Suspendre
                                                </Button>
                                            ) : biz.status === "SUSPENDED" ? (
                                                <Button size="sm" variant="ghost"
                                                    className="h-7 px-2 text-xs text-emerald-700 hover:bg-emerald-50 gap-1"
                                                    onClick={() => handleActivate(biz)}>
                                                    <ShieldCheck className="w-3 h-3" /> Activer
                                                </Button>
                                            ) : null}
                                        </div>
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

            {/* Detail Dialog */}
            <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
                <DialogContent className="sm:max-w-sm">
                    <DialogHeader>
                        <DialogTitle>{selected?.name}</DialogTitle>
                        <DialogDescription>Détails de l'établissement</DialogDescription>
                    </DialogHeader>
                    {selected && (
                        <div className="space-y-2 text-sm">
                            {[
                                ["Propriétaire", selected.owner_name],
                                ["Email", selected.owner_email],
                                ["Commune", selected.commune],
                                ["Services", selected.services_count],
                                ["RDV totaux", selected.bookings_count],
                                ["Statut", selected.status],
                                ["Créé le", selected.created_at ? new Date(selected.created_at).toLocaleDateString("fr-FR") : "—"],
                            ].map(([k, v]) => (
                                <div key={String(k)} className="flex justify-between py-1.5 border-b border-gray-50 last:border-0">
                                    <span className="text-gray-500">{k}</span>
                                    <span className="font-medium">{v || "—"}</span>
                                </div>
                            ))}
                        </div>
                    )}
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDetailOpen(false)}>Fermer</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Suspend Dialog */}
            <Dialog open={suspendOpen} onOpenChange={(v) => { setSuspendOpen(v); if (!v) setSuspendReason(""); }}>
                <DialogContent className="sm:max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Suspendre l'établissement</DialogTitle>
                        <DialogDescription>
                            Suspendre <strong>{selected?.name}</strong>. Le propriétaire sera notifié par email.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2 py-2">
                        <Label>Motif de suspension *</Label>
                        <Textarea value={suspendReason} onChange={(e) => setSuspendReason(e.target.value)} rows={3} placeholder="Ex: Non-respect des CGU, signalements multiples..." />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setSuspendOpen(false)} disabled={suspending}>Annuler</Button>
                        <Button variant="destructive" onClick={handleSuspend} disabled={suspending} className="gap-2">
                            {suspending && <Loader2 className="w-4 h-4 animate-spin" />}
                            <ShieldOff className="w-4 h-4" /> Suspendre
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
