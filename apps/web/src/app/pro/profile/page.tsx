"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { Loader2, User, Shield, LogOut, Store, ArrowRight } from "lucide-react";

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

export default function ProProfilePage() {
    const router = useRouter();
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

    // ─── Fetch profile ─────────────────────────────────────────────────────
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
            setCurrentPwd("");
            setNewPwd("");
            setConfirmPwd("");
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : "Une erreur est survenue.");
        } finally {
            setChangingPwd(false);
        }
    };

    // ─── Loading ───────────────────────────────────────────────────────────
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
        <div className="max-w-2xl space-y-8 pb-16">

            {/* ── Page header ───────────────────────────────────────────── */}
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-gray-900 flex items-center gap-3">
                    <User className="w-7 h-7 text-gray-900" />
                    Mon profil
                </h1>
                <p className="text-gray-500 mt-1">Gérez vos informations personnelles.</p>
            </div>

            {/* ── Card principale ───────────────────────────────────────── */}
            <Card className="border-gray-100 shadow-sm">

                {/* SECTION 1 — Avatar + identité */}
                <CardHeader className="pb-4">
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-gray-900 text-white flex items-center justify-center text-xl font-bold flex-shrink-0 select-none">
                            {initials}
                        </div>
                        <div className="min-w-0">
                            <p className="text-lg font-semibold text-gray-900 truncate">{fullName}</p>
                            <p className="text-sm text-gray-500 truncate">{profile?.email}</p>
                            <Badge className="mt-1 text-xs font-medium bg-emerald-50 text-emerald-700">
                                Pro
                            </Badge>
                        </div>
                    </div>
                </CardHeader>

                <Separator />

                {/* SECTION 2 — Informations personnelles */}
                <CardContent className="pt-6">
                    <CardTitle className="text-base mb-4">Informations personnelles</CardTitle>
                    <form onSubmit={handleSaveProfile} className="space-y-5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="first_name">Prénom</Label>
                                <Input
                                    id="first_name"
                                    value={firstName}
                                    onChange={(e) => setFirstName(e.target.value)}
                                    placeholder="Jean"
                                    maxLength={100}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="last_name">Nom</Label>
                                <Input
                                    id="last_name"
                                    value={lastName}
                                    onChange={(e) => setLastName(e.target.value)}
                                    placeholder="Dupont"
                                    maxLength={100}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="phone">Téléphone</Label>
                                <Input
                                    id="phone"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    placeholder="+225 07 00 00 00 00"
                                    maxLength={50}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="email">Adresse e-mail</Label>
                                <Input
                                    id="email"
                                    value={profile?.email ?? ""}
                                    disabled
                                    className="bg-gray-50 text-gray-400 cursor-not-allowed"
                                />
                            </div>
                        </div>
                        <div className="flex justify-end pt-1">
                            <Button
                                type="submit"
                                disabled={saving}
                                className="bg-gray-900 hover:bg-gray-800 text-white rounded-xl gap-2"
                            >
                                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                                Enregistrer les modifications
                            </Button>
                        </div>
                    </form>
                </CardContent>

                <Separator />

                {/* SECTION 3 — Lien rapide vers les infos business */}
                <CardContent className="pt-6">
                    <div className="flex items-start gap-3 p-4 rounded-xl bg-gray-50 border border-gray-100">
                        <div className="w-9 h-9 rounded-lg bg-white border border-gray-200 flex items-center justify-center flex-shrink-0">
                            <Store className="w-4 h-4 text-gray-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-900">
                                Informations de votre salon
                            </p>
                            <p className="text-sm text-gray-500 mt-0.5">
                                Pour modifier le nom, l&apos;adresse ou la description de votre établissement,
                                rendez-vous dans <span className="font-medium text-gray-700">Mon salon</span>.
                            </p>
                            <Link
                                href="/pro/business"
                                className="inline-flex items-center gap-1.5 mt-2 text-sm font-medium text-gray-900 hover:text-gray-600 transition-colors"
                            >
                                Modifier mon salon
                                <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                        </div>
                    </div>
                </CardContent>

                <Separator />

                {/* SECTION 4 — Changer le mot de passe */}
                <CardContent className="pt-6">
                    <div className="flex items-center gap-2 mb-4">
                        <Shield className="w-4 h-4 text-gray-500" />
                        <CardTitle className="text-base">Sécurité</CardTitle>
                    </div>
                    <form onSubmit={handleChangePassword} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="current_pwd">Mot de passe actuel</Label>
                            <Input
                                id="current_pwd"
                                type="password"
                                value={currentPwd}
                                onChange={(e) => setCurrentPwd(e.target.value)}
                                placeholder="••••••••"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="new_pwd">Nouveau mot de passe</Label>
                                <Input
                                    id="new_pwd"
                                    type="password"
                                    value={newPwd}
                                    onChange={(e) => setNewPwd(e.target.value)}
                                    placeholder="Min. 6 caractères"
                                    required
                                    minLength={6}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="confirm_pwd">Confirmer le nouveau</Label>
                                <Input
                                    id="confirm_pwd"
                                    type="password"
                                    value={confirmPwd}
                                    onChange={(e) => setConfirmPwd(e.target.value)}
                                    placeholder="••••••••"
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex justify-end pt-1">
                            <Button
                                type="submit"
                                disabled={changingPwd}
                                className="bg-gray-900 hover:bg-gray-800 text-white rounded-xl gap-2"
                            >
                                {changingPwd && <Loader2 className="w-4 h-4 animate-spin" />}
                                Mettre à jour le mot de passe
                            </Button>
                        </div>
                    </form>
                </CardContent>

                <Separator />

                {/* SECTION 5 — Déconnexion */}
                <CardContent className="pt-6">
                    <p className="text-sm text-gray-500 mb-3">
                        Se déconnecter de votre compte Pro sur cet appareil.
                    </p>
                    <Button
                        variant="outline"
                        className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 gap-2"
                        onClick={() => auth.logout()}
                    >
                        <LogOut className="w-4 h-4" />
                        Se déconnecter
                    </Button>
                </CardContent>

            </Card>
        </div>
    );
}
