"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import {
    LayoutDashboard, Store, Scissors, Home,
    Calendar, BookOpen, LogOut, ExternalLink, Loader2, User,
} from "lucide-react";

const PRO_NAV = [
    { name: "Tableau de bord", href: "/pro/dashboard", icon: LayoutDashboard },
    { name: "Mon salon", href: "/pro/business", icon: Store },
    { name: "Services", href: "/pro/services", icon: Scissors },
    { name: "Domicile", href: "/pro/domicile", icon: Home },
    { name: "Agenda", href: "/pro/agenda", icon: Calendar },
    { name: "Réservations", href: "/pro/bookings", icon: BookOpen },
    { name: "Mon profil", href: "/pro/profile", icon: User },
];

export default function ProLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const [checking, setChecking] = useState(true);

    useEffect(() => {
        if (!auth.isAuthenticated()) {
            router.push("/login?redirect=/pro/dashboard");
            return;
        }
        const user = auth.getUser();
        if (user?.role !== "PRO") {
            router.push("/");
            return;
        }
        setChecking(false);
    }, [router]);

    if (checking) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
            </div>
        );
    }

    const handleLogout = () => {
        auth.logout();
        router.push("/login");
    };

    return (
        <div className="flex min-h-screen bg-gray-50/50">
            {/* ════ Sidebar Desktop ════ */}
            <aside className="hidden md:flex flex-col w-[260px] bg-white border-r border-gray-100 shrink-0 sticky top-0 min-h-screen">
                {/* Logo */}
                <div className="px-6 py-5 border-b border-gray-100">
                    <h1 className="text-xl font-bold tracking-tight text-gray-900">
                        SEFAIZO <span className="text-emerald-600">Pro</span>
                    </h1>
                </div>

                {/* Nav */}
                <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
                    {PRO_NAV.map(({ name, href, icon: Icon }) => {
                        const isActive = pathname.startsWith(href);
                        return (
                            <Link
                                key={name}
                                href={href}
                                className={cn(
                                    "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors duration-150",
                                    isActive
                                        ? "bg-gray-100 text-gray-900 font-medium"
                                        : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                                )}
                            >
                                <Icon className={cn("w-4 h-4", isActive ? "text-gray-900" : "text-gray-400")} />
                                {name}
                            </Link>
                        );
                    })}
                </nav>

                {/* Footer links */}
                <div className="px-3 pb-4 border-t border-gray-100 pt-3 space-y-1">
                    <Link
                        href="/"
                        className="flex items-center gap-2 px-3 py-2 text-sm text-gray-500 hover:text-gray-900 hover:bg-gray-50 rounded-xl transition-colors"
                    >
                        <ExternalLink className="w-4 h-4" />
                        Retour marketplace
                    </Link>
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-xl w-full transition-colors"
                    >
                        <LogOut className="w-4 h-4" />
                        Se déconnecter
                    </button>
                </div>
            </aside>

            {/* ════ Main Content ════ */}
            <main className="flex-1 pb-20 md:pb-0">
                <div className="p-4 md:p-6 max-w-7xl mx-auto">
                    {children}
                </div>
            </main>

            {/* ════ Bottom Nav Mobile ════ */}
            <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/80 backdrop-blur-lg border-t border-gray-100">
                <div className="flex items-center justify-around py-2">
                    {PRO_NAV.slice(0, 5).map(({ name, href, icon: Icon }) => {
                        const isActive = pathname.startsWith(href);
                        return (
                            <Link
                                key={href}
                                href={href}
                                className={cn(
                                    "flex flex-col items-center gap-0.5 px-2 py-1.5 text-[10px] font-medium transition-colors",
                                    isActive ? "text-gray-900" : "text-gray-400"
                                )}
                            >
                                <Icon className="w-5 h-5" />
                                <span>{name}</span>
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </div>
    );
}
