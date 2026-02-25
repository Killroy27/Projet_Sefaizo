"use client";

import { useEffect, useState } from "react";
import { auth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Loader2, ShieldCheck, Shield } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8013";

interface ProfileData {
    id: string;
    email: string;
    role: string;
    first_name: string | null;
    last_name: string | null;
    phone: string | null;
    created_at: string | null;
}

function getInitials(first?: string | null, last?: string | null, email?: string) {
    if (first && last) return `${first[0]}${last[0]}`.toUpperCase();
    if (first) return first[0].toUpperCase();
    return (email ?? "?")[0].toUpperCase();
}

export default function AdminProfilePage() {
    const [loading, setLoading] = useState(true);
    const [profile, setProfile] = useState<ProfileData | null>(null);

    // Profile form
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [phone, setPhone] = useState("");
    const [saving, setSaving] = useState(false);

    // Password form
    const [currentPwd, setCurrentPwd] = useState("");
    const [newPwd, setNewPwd] = useState("");
    const [confirmPwd, setConfirmPwd] = useState("");
    const [changingPwd, setChangingPwd] = useState(false);

    // ─── Fetch ─────────────────────────────────────────────────────────────
    useEffect(() => {
        const token = auth.getToken();
        if (!token) return;
        fetch(`${API_URL}/api/v1/auth/me`, {
            headers: { Authorization: `Bearer ${token}` },
        })
            .then(async (res) => {
                if (!res.ok) throw new Error();
                return res.json() as Promise<ProfileData>;
            })
            .then((data) => {
                setProfile(data);
                setFirstName(data.first_name ?? "");
                setLastName(data.last_name ?? "");
                setPhone(data.phone ?? "");
            })
            .catch(() => toast.error("Impossible de charger le profil."))
            .finally(() => setLoading(false));
    }, []);

    // ─── Save profile ──────────────────────────────────────────────────────
    const handleSaveProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        const token = auth.getToken();
        if (!token) return;
        setSaving(true);
        try {
            const res = await fetch(`${API_URL}/api/v1/auth/me`, {
                method: "PUT",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ first_name: firstName, last_name: lastName, phone }),
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.detail || "Erreur lors de la mise à jour.");
            }
            const updated = await res.json() as ProfileData;
            setProfile(updated);
            toast.success("Profil mis à jour !");
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : "Une erreur est survenue.");
        } finally {
            setSaving(false);
        }
    };

    // ─── Change password ───────────────────────────────────────────────────
    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newPwd !== confirmPwd) {
            toast.error("Les mots de passe ne correspondent pas.");
            return;
        }
        if (newPwd.length < 6) {
            toast.error("Le nouveau mot de passe doit contenir au moins 6 caractères.");
            return;
        }
        const token = auth.getToken();
        if (!token) return;
        setChangingPwd(true);
        try {
            const res = await fetch(`${API_URL}/api/v1/auth/change-password`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ current_password: currentPwd, new_password: newPwd }),
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.detail || "Erreur lors du changement de mot de passe.");
            }
            toast.success("Mot de passe mis à jour !");
            setCurrentPwd(""); setNewPwd(""); setConfirmPwd("");
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : "Une erreur est survenue.");
        } finally {
            setChangingPwd(false);
        }
    };

    if (loading) {
        return (
            <div className="flex h-[60vh] items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
            </div>
        );
    }

    const initials = getInitials(profile?.first_name, profile?.last_name, profile?.email);
    const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") || "—";

    return (
        <div className="max-w-2xl space-y-6">

            {/* ── Header ────────────────────────────────────────────────── */}
            <div className="flex items-start justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        <ShieldCheck className="w-6 h-6 text-emerald-600" />
                        Mon profil
                    </h1>
                    <p className="text-sm text-gray-500 mt-1">Gérez vos informations d&apos;administrateur.</p>
                </div>
                <Badge className="bg-emerald-100 text-emerald-700 text-xs font-semibold">
                    Administrateur
                </Badge>
            </div>

            {/* ── Identité ──────────────────────────────────────────────── */}
            <Card className="border-gray-200 shadow-sm">
                <CardContent className="pt-6">
                    <div className="flex items-center gap-4 mb-6">
                        <div className="w-14 h-14 rounded-full bg-gray-900 text-white flex items-center justify-center text-lg font-bold flex-shrink-0 select-none">
                            {initials}
                        </div>
                        <div>
                            <p className="font-semibold text-gray-900">{fullName}</p>
                            <p className="text-sm text-gray-500">{profile?.email}</p>
                        </div>
                    </div>

                    <Separator className="mb-6" />

                    {/* Infos personnelles */}
                    <CardTitle className="text-sm font-semibold text-gray-700 mb-4">
                        Informations personnelles
                    </CardTitle>
                    <form onSubmit={handleSaveProfile} className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="first_name" className="text-xs text-gray-600">Prénom</Label>
                                <Input
                                    id="first_name"
                                    value={firstName}
                                    onChange={(e) => setFirstName(e.target.value)}
                                    placeholder="Jean"
                                    maxLength={100}
                                    className="h-9"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="last_name" className="text-xs text-gray-600">Nom</Label>
                                <Input
                                    id="last_name"
                                    value={lastName}
                                    onChange={(e) => setLastName(e.target.value)}
                                    placeholder="Dupont"
                                    maxLength={100}
                                    className="h-9"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="email" className="text-xs text-gray-600">Adresse e-mail</Label>
                                <Input
                                    id="email"
                                    value={profile?.email ?? ""}
                                    disabled
                                    className="h-9 bg-gray-50 text-gray-400 cursor-not-allowed"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="phone" className="text-xs text-gray-600">Téléphone</Label>
                                <Input
                                    id="phone"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    placeholder="+225 07 00 00 00 00"
                                    maxLength={50}
                                    className="h-9"
                                />
                            </div>
                        </div>
                        <div className="flex justify-end">
                            <Button
                                type="submit"
                                disabled={saving}
                                className="bg-gray-900 hover:bg-gray-800 text-white text-sm rounded-lg gap-2 h-9"
                            >
                                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                Enregistrer
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>

            {/* ── Sécurité ──────────────────────────────────────────────── */}
            <Card className="border-gray-200 shadow-sm">
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                        <Shield className="w-4 h-4 text-gray-500" />
                        Sécurité — Changer le mot de passe
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleChangePassword} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="current_pwd" className="text-xs text-gray-600">Mot de passe actuel</Label>
                            <Input
                                id="current_pwd"
                                type="password"
                                value={currentPwd}
                                onChange={(e) => setCurrentPwd(e.target.value)}
                                placeholder="••••••••"
                                required
                                className="h-9"
                            />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="new_pwd" className="text-xs text-gray-600">Nouveau mot de passe</Label>
                                <Input
                                    id="new_pwd"
                                    type="password"
                                    value={newPwd}
                                    onChange={(e) => setNewPwd(e.target.value)}
                                    placeholder="Min. 6 caractères"
                                    required
                                    minLength={6}
                                    className="h-9"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="confirm_pwd" className="text-xs text-gray-600">Confirmer le nouveau</Label>
                                <Input
                                    id="confirm_pwd"
                                    type="password"
                                    value={confirmPwd}
                                    onChange={(e) => setConfirmPwd(e.target.value)}
                                    placeholder="••••••••"
                                    required
                                    className="h-9"
                                />
                            </div>
                        </div>
                        <div className="flex justify-end">
                            <Button
                                type="submit"
                                disabled={changingPwd}
                                className="bg-gray-900 hover:bg-gray-800 text-white text-sm rounded-lg gap-2 h-9"
                            >
                                {changingPwd && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                Mettre à jour le mot de passe
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>

        </div>
    );
}
