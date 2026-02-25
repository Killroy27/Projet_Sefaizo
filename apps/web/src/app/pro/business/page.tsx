"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { auth } from "@/lib/auth";
import { ProBusiness, Commune } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Loader2, Clock, Store } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8013";

const DAYS = [
    { key: 0, label: "Lundi" },
    { key: 1, label: "Mardi" },
    { key: 2, label: "Mercredi" },
    { key: 3, label: "Jeudi" },
    { key: 4, label: "Vendredi" },
    { key: 5, label: "Samedi" },
    { key: 6, label: "Dimanche" },
];

// 07:00 → 22:00 by 30 min steps
const TIME_OPTIONS: string[] = [];
for (let h = 7; h <= 22; h++) {
    for (const m of [0, 30]) {
        if (h === 22 && m === 30) break;
        TIME_OPTIONS.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
    }
}

interface DayHour {
    enabled: boolean;
    start_time: string;
    end_time: string;
}

const DEFAULT_HOURS: DayHour[] = DAYS.map((d) => ({
    enabled: d.key !== 6,   // Sun closed by default
    start_time: "08:00",
    end_time: "19:00",
}));

export default function ProBusinessPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [business, setBusiness] = useState<ProBusiness | null>(null);
    const [communes, setCommunes] = useState<Commune[]>([]);

    // Form state
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [communeId, setCommuneId] = useState<string>("");
    const [address, setAddress] = useState("");
    const [phone, setPhone] = useState("");
    const [isSalon, setIsSalon] = useState(true);
    const [isHomeService, setIsHomeService] = useState(false);
    const [hours, setHours] = useState<DayHour[]>(DEFAULT_HOURS);

    const isEditMode = !!business;

    useEffect(() => {
        async function load() {
            const token = auth.getToken();
            if (!token) return;

            try {
                const [communes, biz] = await Promise.all([
                    api.getCommunes(),
                    api.getProBusiness(token),
                ]);

                setCommunes(communes);

                if (biz) {
                    setBusiness(biz);
                    setName(biz.name);
                    setDescription(biz.description || "");
                    setCommuneId(biz.primary_commune_id?.toString() || "");
                    setAddress(biz.address_text || "");
                    setPhone(biz.phone || "");
                    setIsSalon(biz.is_salon);
                    setIsHomeService(biz.is_home_service);

                    // Load existing hours
                    try {
                        const res = await fetch(`${API_URL}/api/v1/pro/business-hours`, {
                            headers: { Authorization: `Bearer ${token}` },
                        });
                        if (res.ok) {
                            const existingHours = await res.json();
                            const merged = DEFAULT_HOURS.map((d, i) => {
                                const found = existingHours.find((h: any) => h.day_of_week === i);
                                return found
                                    ? { enabled: !found.is_closed, start_time: found.start_time.substring(0, 5), end_time: found.end_time.substring(0, 5) }
                                    : d;
                            });
                            setHours(merged);
                        }
                    } catch { }
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        }
        load();
    }, []);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!isSalon && !isHomeService) {
            toast.error("Sélectionnez au moins un type d'activité.");
            return;
        }
        if (!communeId) {
            toast.error("Veuillez sélectionner une commune principale.");
            return;
        }

        setSaving(true);
        const token = auth.getToken()!;

        try {
            const payload = {
                name,
                description: description || undefined,
                primary_commune_id: parseInt(communeId),
                address_text: address || undefined,
                phone: phone || undefined,
                is_salon: isSalon,
                is_home_service: isHomeService,
            };

            let savedBusiness: ProBusiness;

            if (isEditMode) {
                const res = await fetch(`${API_URL}/api/v1/pro/business`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                    body: JSON.stringify(payload),
                });
                if (!res.ok) {
                    const err = await res.json();
                    throw new Error(err.detail || "Erreur lors de la mise à jour");
                }
                savedBusiness = await res.json();
            } else {
                const res = await fetch(`${API_URL}/api/v1/pro/business`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                    body: JSON.stringify(payload),
                });
                if (!res.ok) {
                    const err = await res.json();
                    throw new Error(err.detail || "Erreur lors de la création");
                }
                savedBusiness = await res.json();
            }

            // Save hours in batch
            const hoursPayload = {
                business_id: savedBusiness.id,
                hours: hours.map((h, i) => ({
                    day_of_week: i,
                    start_time: h.start_time,
                    end_time: h.end_time,
                    is_closed: !h.enabled,
                })),
            };

            await fetch(`${API_URL}/api/v1/pro/business-hours`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify(hoursPayload),
            });

            toast.success(isEditMode ? "Fiche mise à jour avec succès !" : "Fiche créée avec succès !");
            router.push("/pro/dashboard");
        } catch (err: any) {
            toast.error(err.message || "Une erreur est survenue.");
        } finally {
            setSaving(false);
        }
    };

    const updateHour = (idx: number, field: keyof DayHour, value: any) => {
        setHours((prev) => prev.map((h, i) => (i === idx ? { ...h, [field]: value } : h)));
    };

    if (loading) {
        return (
            <div className="flex h-[80vh] items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
            </div>
        );
    }

    return (
        <div className="max-w-3xl mx-auto space-y-8 pb-12">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-gray-900 flex items-center gap-3">
                    <Store className="w-8 h-8 text-emerald-600" />
                    {isEditMode ? "Modifier votre fiche" : "Créer votre fiche"}
                </h1>
                <p className="text-gray-500 mt-1">
                    {isEditMode
                        ? "Mettez à jour les informations de votre établissement."
                        : "Renseignez les informations de votre établissement pour commencer à recevoir des réservations."}
                </p>
            </div>

            <form onSubmit={handleSave} className="space-y-6">
                {/* ═══ Informations générales ═══ */}
                <Card className="border-gray-100 shadow-sm">
                    <CardHeader>
                        <CardTitle className="text-lg">Informations générales</CardTitle>
                        <CardDescription>Les informations principales de votre établissement.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-5">
                        <div className="space-y-2">
                            <Label htmlFor="name">Nom de l'établissement *</Label>
                            <Input
                                id="name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Ex: Salon Elite Cocody"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="description">Description</Label>
                            <Textarea
                                id="description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Décrivez votre salon en quelques mots..."
                                rows={3}
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Commune principale *</Label>
                                <Select value={communeId} onValueChange={setCommuneId} required>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Choisir une commune" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {communes.map((c) => (
                                            <SelectItem key={c.id} value={c.id.toString()}>
                                                {c.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="phone">Téléphone</Label>
                                <Input
                                    id="phone"
                                    type="tel"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    placeholder="+225 07 XX XX XX XX"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="address">Adresse précise</Label>
                            <Input
                                id="address"
                                value={address}
                                onChange={(e) => setAddress(e.target.value)}
                                placeholder="Ex: Riviera Palmeraie, près du carrefour..."
                            />
                        </div>
                    </CardContent>
                </Card>

                {/* ═══ Type d'activité ═══ */}
                <Card className="border-gray-100 shadow-sm">
                    <CardHeader>
                        <CardTitle className="text-lg">Type d'activité</CardTitle>
                        <CardDescription>Sélectionnez au moins un mode de prestation.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center gap-3 p-4 rounded-lg border border-gray-100 bg-gray-50/50">
                            <Checkbox
                                id="is-salon"
                                checked={isSalon}
                                onCheckedChange={(v) => setIsSalon(!!v)}
                            />
                            <div>
                                <Label htmlFor="is-salon" className="text-base font-medium cursor-pointer">
                                    Salon
                                </Label>
                                <p className="text-sm text-gray-500">Les clients viennent chez vous</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 p-4 rounded-lg border border-gray-100 bg-gray-50/50">
                            <Checkbox
                                id="is-home"
                                checked={isHomeService}
                                onCheckedChange={(v) => setIsHomeService(!!v)}
                            />
                            <div>
                                <Label htmlFor="is-home" className="text-base font-medium cursor-pointer">
                                    Domicile
                                </Label>
                                <p className="text-sm text-gray-500">Vous vous déplacez chez le client</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* ═══ Horaires ═══ */}
                <Card className="border-gray-100 shadow-sm">
                    <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2">
                            <Clock className="w-5 h-5 text-gray-400" />
                            Horaires d'ouverture
                        </CardTitle>
                        <CardDescription>Définissez vos horaires pour chaque jour de la semaine.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {DAYS.map((day, idx) => (
                            <div key={day.key} className="flex items-center gap-4 py-3 border-b border-gray-50 last:border-0">
                                <div className="flex items-center gap-2 w-28">
                                    <Switch
                                        id={`day-${idx}`}
                                        checked={hours[idx].enabled}
                                        onCheckedChange={(v) => updateHour(idx, "enabled", v)}
                                    />
                                    <Label
                                        htmlFor={`day-${idx}`}
                                        className={`font-medium cursor-pointer ${!hours[idx].enabled ? "text-gray-400" : "text-gray-900"}`}
                                    >
                                        {day.label}
                                    </Label>
                                </div>

                                {hours[idx].enabled ? (
                                    <div className="flex items-center gap-2 flex-1">
                                        <Select
                                            value={hours[idx].start_time}
                                            onValueChange={(v) => updateHour(idx, "start_time", v)}
                                        >
                                            <SelectTrigger className="w-[110px]">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {TIME_OPTIONS.map((t) => (
                                                    <SelectItem key={t} value={t}>{t}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <span className="text-gray-400 font-medium">→</span>
                                        <Select
                                            value={hours[idx].end_time}
                                            onValueChange={(v) => updateHour(idx, "end_time", v)}
                                        >
                                            <SelectTrigger className="w-[110px]">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {TIME_OPTIONS.map((t) => (
                                                    <SelectItem key={t} value={t}>{t}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                ) : (
                                    <span className="text-sm text-gray-400 flex-1 italic">Fermé</span>
                                )}
                            </div>
                        ))}
                    </CardContent>
                </Card>

                {/* ═══ Submit ═══ */}
                <Button
                    type="submit"
                    disabled={saving}
                    className="w-full h-12 bg-gray-900 hover:bg-gray-800 text-white font-medium text-base"
                >
                    {saving ? (
                        <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Enregistrement...</>
                    ) : (
                        isEditMode ? "Mettre à jour" : "Créer ma fiche"
                    )}
                </Button>
            </form>
        </div>
    );
}
