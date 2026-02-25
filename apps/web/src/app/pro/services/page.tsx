"use client";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
import { auth } from "@/lib/auth";
import { ProService, Category } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
    Loader2, Plus, Pencil, Trash2, Scissors, Tag, Clock
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8013";

const DURATIONS = [
    { value: "30", label: "30 min" },
    { value: "45", label: "45 min" },
    { value: "60", label: "1 heure" },
    { value: "90", label: "1h 30" },
    { value: "120", label: "2 heures" },
];

const formatFCFA = (v: number) =>
    new Intl.NumberFormat("fr-FR").format(v) + " FCFA";

interface ServiceForm {
    category_id: string;
    name: string;
    description: string;
    price_amount: string;
    duration_minutes: string;
}

const EMPTY_FORM: ServiceForm = {
    category_id: "",
    name: "",
    description: "",
    price_amount: "",
    duration_minutes: "60",
};

export default function ProServicesPage() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [services, setServices] = useState<ProService[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [businessId, setBusinessId] = useState<string | null>(null);

    // Dialog state
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingService, setEditingService] = useState<ProService | null>(null);
    const [form, setForm] = useState<ServiceForm>(EMPTY_FORM);

    // Delete dialog state
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [deletingService, setDeletingService] = useState<ProService | null>(null);
    const [deleting, setDeleting] = useState(false);

    const fetchData = useCallback(async () => {
        const token = auth.getToken();
        if (!token) return;
        try {
            const [cats, biz] = await Promise.all([
                api.getCategories(),
                api.getProBusiness(token),
            ]);
            setCategories(cats);
            if (biz) {
                setBusinessId(biz.id);
                const res = await fetch(`${API_URL}/api/v1/pro/services`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (res.ok) setServices(await res.json());
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    // ─── Open Dialog ───
    const openCreate = () => {
        setEditingService(null);
        setForm(EMPTY_FORM);
        setDialogOpen(true);
    };

    const openEdit = (svc: ProService) => {
        setEditingService(svc);
        setForm({
            category_id: svc.category_id.toString(),
            name: svc.name,
            description: svc.description || "",
            price_amount: svc.price_amount.toString(),
            duration_minutes: svc.duration_minutes.toString(),
        });
        setDialogOpen(true);
    };

    // ─── Save ───
    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!businessId) { toast.error("Aucun business trouvé."); return; }
        setSaving(true);
        const token = auth.getToken()!;

        try {
            const payload: any = {
                category_id: parseInt(form.category_id),
                name: form.name,
                description: form.description || undefined,
                price_amount: parseInt(form.price_amount),
                duration_minutes: parseInt(form.duration_minutes),
            };

            if (editingService) {
                const res = await fetch(`${API_URL}/api/v1/pro/services/${editingService.id}`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                    body: JSON.stringify(payload),
                });
                if (!res.ok) throw new Error((await res.json()).detail || "Erreur modification");
            } else {
                payload.business_id = businessId;
                const res = await fetch(`${API_URL}/api/v1/pro/services`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                    body: JSON.stringify(payload),
                });
                if (!res.ok) throw new Error((await res.json()).detail || "Erreur création");
            }

            toast.success(editingService ? "Service modifié !" : "Service ajouté !");
            setDialogOpen(false);
            fetchData();
        } catch (err: any) {
            toast.error(err.message || "Erreur");
        } finally {
            setSaving(false);
        }
    };

    // ─── Toggle Active ───
    const handleToggle = async (svc: ProService) => {
        const token = auth.getToken()!;
        try {
            const res = await fetch(`${API_URL}/api/v1/pro/services/${svc.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ is_active: !svc.is_active }),
            });
            if (!res.ok) throw new Error();
            setServices((prev) =>
                prev.map((s) => (s.id === svc.id ? { ...s, is_active: !svc.is_active } : s))
            );
        } catch {
            toast.error("Impossible de modifier l'état.");
        }
    };

    // ─── Delete ───
    const confirmDelete = (svc: ProService) => {
        setDeletingService(svc);
        setDeleteDialogOpen(true);
    };

    const handleDelete = async () => {
        if (!deletingService) return;
        setDeleting(true);
        const token = auth.getToken()!;
        try {
            const res = await fetch(`${API_URL}/api/v1/pro/services/${deletingService.id}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!res.ok) throw new Error();
            toast.success("Service supprimé.");
            setDeleteDialogOpen(false);
            fetchData();
        } catch {
            toast.error("Impossible de supprimer.");
        } finally {
            setDeleting(false);
        }
    };

    const durationLabel = (min: number) =>
        DURATIONS.find((d) => d.value === min.toString())?.label ?? `${min} min`;

    if (loading) {
        return (
            <div className="flex h-[60vh] items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
            </div>
        );
    }

    return (
        <div className="space-y-8 max-w-5xl">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900 flex items-center gap-3">
                        <Scissors className="w-7 h-7 text-emerald-600" />
                        Mes services
                    </h1>
                    <p className="text-gray-500 mt-1">{services.length} prestation{services.length !== 1 ? "s" : ""}</p>
                </div>
                <Button onClick={openCreate} className="bg-gray-900 hover:bg-gray-800 gap-2">
                    <Plus className="w-4 h-4" />
                    Ajouter un service
                </Button>
            </div>

            {/* Empty state */}
            {services.length === 0 ? (
                <Card className="border-dashed border-2 border-gray-200 shadow-none bg-transparent">
                    <CardContent className="flex flex-col items-center justify-center py-20 text-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center">
                            <Scissors className="w-8 h-8 text-gray-400" />
                        </div>
                        <div>
                            <p className="text-lg font-semibold text-gray-700">Aucun service pour l'instant</p>
                            <p className="text-gray-500 text-sm mt-1">
                                Ajoutez vos prestations pour que vos clients puissent réserver.
                            </p>
                        </div>
                        <Button onClick={openCreate} className="bg-emerald-600 hover:bg-emerald-700 gap-2">
                            <Plus className="w-4 h-4" />
                            Ajouter mon premier service
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-3">
                    {services.map((svc) => (
                        <Card key={svc.id} className={`border-gray-100 shadow-sm transition-opacity ${svc.is_active ? "" : "opacity-60"}`}>
                            <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                                {/* Info */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h3 className="font-semibold text-gray-900 text-base">{svc.name}</h3>
                                        {!svc.is_active && (
                                            <Badge variant="secondary" className="text-gray-500 bg-gray-100">
                                                Inactif
                                            </Badge>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                                        <span className="flex items-center gap-1 text-sm text-gray-500">
                                            <Tag className="w-3.5 h-3.5" />
                                            {svc.category_name || "—"}
                                        </span>
                                        <span className="flex items-center gap-1 text-sm text-gray-500">
                                            <Clock className="w-3.5 h-3.5" />
                                            {durationLabel(svc.duration_minutes)}
                                        </span>
                                    </div>
                                    {svc.description && (
                                        <p className="text-sm text-gray-400 mt-1 truncate max-w-md">{svc.description}</p>
                                    )}
                                </div>

                                {/* Price */}
                                <div className="sm:text-right">
                                    <span className="text-lg font-bold text-gray-900">{formatFCFA(svc.price_amount)}</span>
                                </div>

                                {/* Actions */}
                                <div className="flex items-center gap-3">
                                    <Switch
                                        checked={svc.is_active}
                                        onCheckedChange={() => handleToggle(svc)}
                                        title={svc.is_active ? "Désactiver" : "Activer"}
                                    />
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => openEdit(svc)}
                                        className="text-gray-400 hover:text-gray-900"
                                        title="Modifier"
                                    >
                                        <Pencil className="w-4 h-4" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => confirmDelete(svc)}
                                        className="text-red-400 hover:text-red-600 hover:bg-red-50"
                                        title="Supprimer"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            {/* ═══ Add / Edit Dialog ═══ */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{editingService ? "Modifier le service" : "Ajouter un service"}</DialogTitle>
                        <DialogDescription>
                            {editingService ? "Modifiez les détails de votre prestation." : "Renseignez les informations de votre nouvelle prestation."}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSave} className="space-y-4 pt-2">
                        <div className="space-y-2">
                            <Label>Catégorie *</Label>
                            <Select value={form.category_id} onValueChange={(v) => setForm({ ...form, category_id: v })} required>
                                <SelectTrigger>
                                    <SelectValue placeholder="Choisir une catégorie" />
                                </SelectTrigger>
                                <SelectContent>
                                    {categories.map((c) => (
                                        <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Nom du service *</Label>
                            <Input
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                placeholder="Ex: Coupe + Brushing"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Description <span className="text-gray-400">(optionnel)</span></Label>
                            <Textarea
                                value={form.description}
                                onChange={(e) => setForm({ ...form, description: e.target.value })}
                                placeholder="Décrivez votre prestation..."
                                rows={2}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Prix en FCFA *</Label>
                                <Input
                                    type="number"
                                    min="0"
                                    value={form.price_amount}
                                    onChange={(e) => setForm({ ...form, price_amount: e.target.value })}
                                    placeholder="8000"
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Durée *</Label>
                                <Select value={form.duration_minutes} onValueChange={(v) => setForm({ ...form, duration_minutes: v })}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {DURATIONS.map((d) => (
                                            <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <DialogFooter className="pt-2">
                            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
                                Annuler
                            </Button>
                            <Button type="submit" disabled={saving} className="bg-gray-900 hover:bg-gray-800 gap-2">
                                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                                Enregistrer
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* ═══ Delete Confirmation Dialog ═══ */}
            <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <DialogContent className="sm:max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Supprimer le service</DialogTitle>
                        <DialogDescription>
                            Êtes-vous sûr de vouloir supprimer{" "}
                            <span className="font-medium text-gray-900">"{deletingService?.name}"</span> ?
                            Cette action est irréversible.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="pt-2">
                        <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deleting}>
                            Annuler
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleDelete}
                            disabled={deleting}
                            className="gap-2"
                        >
                            {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                            <Trash2 className="w-4 h-4" />
                            Supprimer
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
