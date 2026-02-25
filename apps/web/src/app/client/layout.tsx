"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { auth } from "@/lib/auth";
import Link from "next/link";
import { LayoutDashboard, Calendar, User, Heart, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
    { label: "Tableau de bord", href: "/client/dashboard", icon: LayoutDashboard },
    { label: "Mes réservations", href: "/client/bookings", icon: Calendar },
    { label: "Mes favoris", href: "/client/favorites", icon: Heart },
    { label: "Mon profil", href: "/client/profile", icon: User },
];

export default function ClientLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const [checking, setChecking] = useState(true);

    useEffect(() => {
        if (!auth.isAuthenticated()) {
            router.push(`/login?redirect=${encodeURIComponent(pathname)}`);
            return;
        }
        const user = auth.getUser();
        if (user?.role === "PRO") {
            router.push("/pro/dashboard");
            return;
        }
        if (user?.role === "ADMIN") {
            router.push("/admin");
            return;
        }
        setChecking(false);
    }, [router, pathname]);

    if (checking) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50/50">
            <div className="flex">
                {/* ════ Sidebar Desktop ════ */}
                <aside className="hidden md:flex flex-col w-[240px] shrink-0 border-r border-gray-100 bg-white min-h-[calc(100vh-64px)] sticky top-16">
                    <nav className="p-4 space-y-1">
                        {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
                            const isActive = pathname === href;
                            return (
                                <Link
                                    key={href}
                                    href={href}
                                    className={cn(
                                        "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
                                        isActive
                                            ? "bg-gray-100 text-gray-900 font-medium"
                                            : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                                    )}
                                >
                                    <Icon className={cn("w-4 h-4", isActive ? "text-gray-900" : "text-gray-400")} />
                                    {label}
                                </Link>
                            );
                        })}
                    </nav>
                </aside>

                {/* ════ Main Content ════ */}
                <main className="flex-1 py-6 px-4 md:px-8 pb-20 md:pb-6 max-w-5xl">
                    {children}
                </main>
            </div>

            {/* ════ Bottom Nav Mobile ════ */}
            <nav className="fixed bottom-0 inset-x-0 z-40 bg-white/80 backdrop-blur-lg border-t border-gray-100 md:hidden">
                <div className="flex items-center justify-around py-2">
                    {NAV_ITEMS.map(({ label, href, icon: Icon }) => {
                        const isActive = pathname === href;
                        return (
                            <Link
                                key={href}
                                href={href}
                                className={cn(
                                    "flex flex-col items-center gap-0.5 px-3 py-1.5 text-xs font-medium transition-colors",
                                    isActive ? "text-gray-900" : "text-gray-400"
                                )}
                            >
                                <Icon className="w-5 h-5" />
                                <span>{label}</span>
                            </Link>
                        );
                    })}
                </div>
            </nav>
        </div>
    );
}
