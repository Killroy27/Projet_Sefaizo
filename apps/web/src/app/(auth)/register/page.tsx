"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { AUTH_TOKEN_KEY, USER_INFO_KEY } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
    CardFooter,
} from "@/components/ui/card";
import Link from "next/link";
import { Loader2, User, Store, Info } from "lucide-react";
import { cn } from "@/lib/utils";

/* ═══════════════════════════════════════════════════════
   Role selector card
   ═══════════════════════════════════════════════════════ */
function RoleCard({
    role,
    selectedRole,
    onSelect,
}: {
    role: "CLIENT" | "PRO";
    selectedRole: "CLIENT" | "PRO";
    onSelect: (r: "CLIENT" | "PRO") => void;
}) {
    const isSelected = role === selectedRole;

    const config = {
        CLIENT: {
            icon: User,
            title: "Client",
            description: "Je cherche un professionnel",
        },
        PRO: {
            icon: Store,
            title: "Professionnel",
            description: "Je propose mes services",
        },
    }[role];

    const Icon = config.icon;

    return (
        <button
            type="button"
            onClick={() => onSelect(role)}
            className={cn(
                "flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200 cursor-pointer w-full text-center hover:border-gray-300",
                isSelected
                    ? "border-gray-900 bg-gray-50 shadow-sm"
                    : "border-gray-200 bg-white"
            )}
        >
            <div
                className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center transition-colors",
                    isSelected ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-500"
                )}
            >
                <Icon className="w-5 h-5" />
            </div>
            <div>
                <p className={cn("font-semibold text-sm", isSelected ? "text-gray-900" : "text-gray-600")}>
                    {config.title}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">{config.description}</p>
            </div>
            {isSelected && (
                <span className="w-2 h-2 rounded-full bg-gray-900 absolute" />
            )}
        </button>
    );
}

/* ═══════════════════════════════════════════════════════
   Form
   ═══════════════════════════════════════════════════════ */
function RegisterForm() {
    const router = useRouter();
    const searchParams = useSearchParams();

    // Read ?role= from URL (defaults to CLIENT)
    const urlRole = searchParams.get("role")?.toUpperCase();
    const initialRole = urlRole === "PRO" ? "PRO" : "CLIENT";
    const redirectUrl = searchParams.get("redirect") || "/";

    const [role, setRole] = useState<"CLIENT" | "PRO">(initialRole as "CLIENT" | "PRO");
    const [formData, setFormData] = useState({
        first_name: "",
        last_name: "",
        email: "",
        phone: "",
        password: "",
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.id]: e.target.value });
    };

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        try {
            await api.register({ ...formData, role });
            const res = await api.login(formData.email, formData.password);
            localStorage.setItem(AUTH_TOKEN_KEY, res.access_token);
            localStorage.setItem(USER_INFO_KEY, JSON.stringify(res.user));

            // Redirection selon le rôle — window.location force un rechargement complet
            if (role === "PRO") {
                window.location.href = "/pro/dashboard";
            } else {
                window.location.href = redirectUrl === "/" ? "/" : redirectUrl;
            }
        } catch (err: unknown) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Une erreur est survenue lors de l'inscription."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-[80vh] bg-gray-50 px-4 py-10">
            <Card className="w-full max-w-md shadow-sm border-gray-100">
                <CardHeader className="space-y-1 text-center">
                    <CardTitle className="text-2xl font-bold text-gray-900">
                        Créer un compte
                    </CardTitle>
                    <CardDescription>
                        Rejoignez SEFAIZO en quelques secondes
                    </CardDescription>
                </CardHeader>

                <CardContent>
                    <form onSubmit={handleRegister} className="space-y-5">

                        {/* ── Role selector ── */}
                        <div className="space-y-2">
                            <Label className="text-sm font-medium text-gray-700">
                                Je suis…
                            </Label>
                            <div className="grid grid-cols-2 gap-3 relative">
                                <RoleCard role="CLIENT" selectedRole={role} onSelect={setRole} />
                                <RoleCard role="PRO" selectedRole={role} onSelect={setRole} />
                            </div>
                        </div>

                        {/* ── PRO info banner ── */}
                        {role === "PRO" && (
                            <div className="flex items-start gap-2.5 p-3 bg-blue-50 rounded-xl text-sm text-blue-700 border border-blue-100">
                                <Info className="w-4 h-4 mt-0.5 shrink-0 text-blue-500" />
                                <p>
                                    Après inscription, vous pourrez configurer votre salon depuis
                                    votre <strong>tableau de bord Pro</strong>.
                                </p>
                            </div>
                        )}

                        {/* ── Name ── */}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="first_name">Prénom</Label>
                                <Input
                                    id="first_name"
                                    placeholder="Jean"
                                    value={formData.first_name}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="last_name">Nom</Label>
                                <Input
                                    id="last_name"
                                    placeholder="Kouassi"
                                    value={formData.last_name}
                                    onChange={handleChange}
                                    required
                                />
                            </div>
                        </div>

                        {/* ── Email ── */}
                        <div className="space-y-1.5">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="jean@exemple.com"
                                value={formData.email}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        {/* ── Phone ── */}
                        <div className="space-y-1.5">
                            <Label htmlFor="phone">Téléphone</Label>
                            <Input
                                id="phone"
                                placeholder="+225 07..."
                                value={formData.phone}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        {/* ── Password ── */}
                        <div className="space-y-1.5">
                            <Label htmlFor="password">Mot de passe</Label>
                            <Input
                                id="password"
                                type="password"
                                placeholder="6 caractères minimum"
                                value={formData.password}
                                onChange={handleChange}
                                required
                                minLength={6}
                            />
                        </div>

                        {/* ── Error ── */}
                        {error && (
                            <p className="text-sm text-red-500 font-medium bg-red-50 rounded-lg px-3 py-2">
                                {error}
                            </p>
                        )}

                        {/* ── Submit ── */}
                        <Button
                            type="submit"
                            className="w-full bg-gray-900 hover:bg-gray-800 gap-2"
                            disabled={loading}
                        >
                            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                            {loading ? "Inscription…" : "Créer mon compte"}
                        </Button>
                    </form>
                </CardContent>

                <CardFooter className="flex justify-center text-sm text-gray-500 pt-0">
                    Déjà un compte ?&nbsp;
                    <Link
                        href={`/login?redirect=${encodeURIComponent(redirectUrl)}`}
                        className="text-gray-900 hover:underline font-medium"
                    >
                        Se connecter
                    </Link>
                </CardFooter>
            </Card>
        </div>
    );
}

/* ═══════════════════════════════════════════════════════
   Page export (Suspense for useSearchParams)
   ═══════════════════════════════════════════════════════ */
export default function RegisterPage() {
    return (
        <Suspense
            fallback={
                <div className="flex h-[80vh] items-center justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                </div>
            }
        >
            <RegisterForm />
        </Suspense>
    );
}
