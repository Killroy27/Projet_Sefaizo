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
import { Loader2, Users, Search, ChevronLeft, ChevronRight } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8013";

const ROLE_BADGE: Record<string, string> = {
    ADMIN: "bg-purple-50 text-purple-700 border-purple-200",
    PRO: "bg-blue-50 text-blue-700 border-blue-200",
    CLIENT: "bg-gray-100 text-gray-600 border-gray-200",
};

interface AdminUser {
    id: string;
    email: string;
    first_name: string | null;
    last_name: string | null;
    role: string;
    phone: string | null;
    created_at: string | null;
}

export default function AdminUsersPage() {
    const [loading, setLoading] = useState(true);
    const [items, setItems] = useState<AdminUser[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [roleFilter, setRoleFilter] = useState("ALL");
    const [search, setSearch] = useState("");
    const LIMIT = 20;

    const fetchData = useCallback(async () => {
        setLoading(true);
        const token = auth.getToken();
        if (!token) return;
        const params = new URLSearchParams({ page: page.toString(), limit: LIMIT.toString() });
        if (roleFilter !== "ALL") params.set("role", roleFilter);
        if (search) params.set("search", search);
        try {
            const res = await fetch(`${API_URL}/api/v1/admin/users?${params}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            const data = await res.json();
            setItems(data.items);
            setTotal(data.total);
        } catch { toast.error("Erreur de chargement"); }
        finally { setLoading(false); }
    }, [page, roleFilter, search]);

    useEffect(() => { fetchData(); }, [fetchData]);
    useEffect(() => { setPage(1); }, [roleFilter, search]);

    const totalPages = Math.max(1, Math.ceil(total / LIMIT));

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-gray-900 flex items-center gap-3">
                    <Users className="w-7 h-7 text-emerald-600" />
                    Utilisateurs
                </h1>
                <p className="text-gray-500 mt-1">{total} utilisateur{total !== 1 ? "s" : ""} enregistré{total !== 1 ? "s" : ""}</p>
            </div>

            {/* Filters */}
            <Card className="border-gray-100 shadow-sm">
                <CardContent className="p-4 flex flex-wrap gap-3 items-end">
                    <div className="space-y-1 flex-1 min-w-[200px]">
                        <Label className="text-xs text-gray-500">Rechercher</Label>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Email, nom..." className="pl-9" />
                        </div>
                    </div>
                    <div className="space-y-1">
                        <Label className="text-xs text-gray-500">Rôle</Label>
                        <Select value={roleFilter} onValueChange={setRoleFilter}>
                            <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="ALL">Tous</SelectItem>
                                <SelectItem value="CLIENT">Client</SelectItem>
                                <SelectItem value="PRO">Pro</SelectItem>
                                <SelectItem value="ADMIN">Admin</SelectItem>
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
                                {["Nom", "Email", "Rôle", "Téléphone", "Inscrit le"].map((h) => (
                                    <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide border-b border-gray-100">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {items.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-4 py-12 text-center text-gray-400">Aucun utilisateur.</td>
                                </tr>
                            ) : items.map((u) => (
                                <tr key={u.id} className="hover:bg-gray-50/50 transition-colors">
                                    <td className="px-4 py-3 font-semibold text-gray-900">
                                        {u.first_name || u.last_name
                                            ? `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim()
                                            : <span className="text-gray-400 italic">Sans nom</span>}
                                    </td>
                                    <td className="px-4 py-3 text-gray-600">{u.email}</td>
                                    <td className="px-4 py-3">
                                        <Badge variant="outline" className={ROLE_BADGE[u.role] || "bg-gray-100 text-gray-600"}>
                                            {u.role}
                                        </Badge>
                                    </td>
                                    <td className="px-4 py-3 text-gray-500">{u.phone || "—"}</td>
                                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                                        {u.created_at ? format(parseISO(u.created_at), "dd MMM yyyy", { locale: fr }) : "—"}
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
