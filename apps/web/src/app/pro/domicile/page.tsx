"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { auth } from "@/lib/auth";
import { Commune, ProBusiness } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Loader2, Home, Info, MapPin, Settings } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8013";

interface CommuneRow {
    commune_id: number;
    name: string;
    is_served: boolean;
    travel_fee_amount: string; // string for input binding
}

export default function ProDomicilePage() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [business, setBusiness] = useState<ProBusiness | null>(null);
    const [rows, setRows] = useState<CommuneRow[]>([]);

    const fetchData = useCallback(async () => {
        const token = auth.getToken();
        if (!token) return;

        try {
            const [communes, biz] = await Promise.all([
                api.getCommunes(),
                api.getProBusiness(token),
            ]);

            setBusiness(biz);

            if (!biz) { setLoading(false); return; }

            // Fetch existing fees
            let existingFees: any[] = [];
            try {
                const res = await fetch(`${API_URL}/api/v1/pro/home-service/fees`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (res.ok) existingFees = await res.json();
            } catch { }

            // Merge communes + existing fees
            const merged: CommuneRow[] = communes.map((c) => {
                const found = existingFees.find((f: any) => f.commune_id === c.id);
                return {
                    commune_id: c.id,
                    name: c.name,
                    is_served: found ? found.is_served : false,
                    travel_fee_amount: found ? found.travel_fee_amount.toString() : "0",
                };
            });

            setRows(merged);
        } catch (err) {
            console.error(err);
            toast.error("Impossible de charger les données.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    const updateRow = (idx: number, field: keyof CommuneRow, value: any) => {
        setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));
    };

    const handleSave = async () => {
        if (!business) return;
        setSaving(true);
        const token = auth.getToken()!;

        try {
            const fees = rows.map((r) => ({
                commune_id: r.commune_id,
                travel_fee_amount: parseInt(r.travel_fee_amount || "0"),
                is_served: r.is_served,
            }));

            const res = await fetch(`${API_URL}/api/v1/pro/home-service/fees`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ business_id: business.id, fees }),
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.detail || "Erreur lors de l'enregistrement");
            }

            toast.success("Frais de déplacement enregistrés !");
        } catch (err: any) {
            toast.error(err.message || "Une erreur est survenue.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex h-[60vh] items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
            </div>
        );
    }

    // Guard: business doesn't have home service enabled
    if (!business?.is_home_service) {
        return (
            <div className="max-w-2xl mx-auto mt-16 text-center space-y-6">
                <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mx-auto">
                    <Home className="w-10 h-10 text-gray-400" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Service à domicile non activé</h1>
                    <p className="text-gray-500 mt-2 text-base">
                        Vous n'avez pas encore activé l'option domicile pour votre établissement.
                        Activez-la dans vos paramètres pour commencer à desservir vos clients à domicile.
                    </p>
                </div>
                <Button asChild className="bg-gray-900 hover:bg-gray-800 gap-2">
                    <Link href="/pro/business">
                        <Settings className="w-4 h-4" />
                        Activer dans les paramètres
                    </Link>
                </Button>
            </div>
        );
    }

    return (
        <div className="max-w-3xl mx-auto space-y-8 pb-24">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-gray-900 flex items-center gap-3">
                    <Home className="w-7 h-7 text-emerald-600" />
                    Service à domicile
                </h1>
                <p className="text-gray-500 mt-1">
                    Définissez les communes que vous desservez et vos frais de déplacement.
                </p>
            </div>

            {/* Conseil card */}
            <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-50 border border-blue-100">
                <Info className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-blue-800">
                    <span className="font-medium">Conseil :</span> Mettez <strong>0 FCFA</strong> pour votre commune de résidence et augmentez progressivement pour les communes éloignées.
                </p>
            </div>

            {/* Commune rows */}
            <Card className="border-gray-100 shadow-sm overflow-hidden">
                <div className="px-5 py-3 bg-gray-50 border-b border-gray-100">
                    <div className="grid grid-cols-[auto_1fr_200px] items-center gap-4 text-xs font-medium text-gray-500 uppercase tracking-wide">
                        <span className="w-12 text-center">Actif</span>
                        <span>Commune</span>
                        <span>Frais de déplacement</span>
                    </div>
                </div>
                <CardContent className="p-0">
                    {rows.map((row, idx) => (
                        <div
                            key={row.commune_id}
                            className={`grid grid-cols-[auto_1fr_200px] items-center gap-4 px-5 py-4 border-b border-gray-50 last:border-0 transition-colors ${row.is_served ? "" : "bg-gray-50/50"}`}
                        >
                            <div className="w-12 flex justify-center">
                                <Switch
                                    checked={row.is_served}
                                    onCheckedChange={(v) => updateRow(idx, "is_served", v)}
                                />
                            </div>
                            <div className="flex items-center gap-2">
                                <MapPin className={`w-4 h-4 ${row.is_served ? "text-emerald-500" : "text-gray-300"}`} />
                                <span className={`font-medium ${row.is_served ? "text-gray-900" : "text-gray-400"}`}>
                                    {row.name}
                                </span>
                            </div>
                            <div className="relative">
                                <Input
                                    type="number"
                                    min="0"
                                    value={row.travel_fee_amount}
                                    onChange={(e) => updateRow(idx, "travel_fee_amount", e.target.value)}
                                    disabled={!row.is_served}
                                    className={`pr-14 ${!row.is_served ? "bg-gray-100 text-gray-400 cursor-not-allowed" : ""}`}
                                    placeholder="0"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-400 pointer-events-none">
                                    FCFA
                                </span>
                            </div>
                        </div>
                    ))}
                </CardContent>
            </Card>

            {/* Sticky save button */}
            <div className="fixed bottom-6 left-0 right-0 md:left-[260px] px-6">
                <div className="max-w-3xl mx-auto">
                    <Button
                        onClick={handleSave}
                        disabled={saving}
                        className="w-full h-12 bg-gray-900 hover:bg-gray-800 text-white font-medium text-base shadow-lg"
                    >
                        {saving ? (
                            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Enregistrement...</>
                        ) : (
                            "Enregistrer les frais"
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}
