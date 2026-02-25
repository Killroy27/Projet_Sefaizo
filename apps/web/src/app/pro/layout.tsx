"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import {
    LayoutDashboard,
    Store,
    Scissors,
    Home,
    Calendar,
    BookOpen,
    LogOut,
    ExternalLink
} from "lucide-react";

const PRO_NAV = [
    { name: "Tableau de bord", href: "/pro/dashboard", icon: LayoutDashboard },
    { name: "Mon salon", href: "/pro/business", icon: Store },
    { name: "Services", href: "/pro/services", icon: Scissors },
    { name: "Domicile", href: "/pro/domicile", icon: Home },
    { name: "Agenda", href: "/pro/agenda", icon: Calendar },
    { name: "Réservations", href: "/pro/bookings", icon: BookOpen },
];

export default function ProLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        if (!auth.isAuthenticated()) {
            router.push("/login?redirect=/pro/dashboard");
            return;
        }
        const user = auth.getUser();
        if (user?.role !== "PRO") {
            router.push("/");
        }
    }, [router]);

    if (!mounted) return null;

    const handleLogout = () => {
        auth.logout();
        router.push("/login");
    };

    return (
        <div className="flex min-h-screen bg-gray-50/50">
            {/* ════ Sidebar Desktop ════ */}
            <aside className="hidden md:flex flex-col w-[260px] bg-white border-r border-gray-100 flex-shrink-0 fixed inset-y-0 z-10">
                <div className="p-6">
                    <h1 className="text-xl font-bold tracking-tight text-gray-900">
                        SEFAIZO <span className="text-emerald-600">Pro</span>
                    </h1>
                </div>

                <nav className="flex-1 px-4 space-y-1.5 overflow-y-auto">
                    {PRO_NAV.map((item) => {
                        const isActive = pathname.startsWith(item.href);
                        return (
                            <Link
                                key={item.name}
                                href={item.href}
                                className={`
                                    flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors
                                    ${isActive
                                        ? "bg-gray-100 text-gray-900 font-medium"
                                        : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                                    }
                                `}
                            >
                                <item.icon className={`w-5 h-5 ${isActive ? "text-gray-900" : "text-gray-400"}`} />
                                {item.name}
                            </Link>
                        );
                    })}
                </nav>

                <div className="p-4 border-t border-gray-100 space-y-2">
                    <Link
                        href="/"
                        className="flex items-center gap-2 px-3 py-2 text-sm text-gray-500 hover:text-gray-900 transition-colors"
                    >
                        <ExternalLink className="w-4 h-4" />
                        Retour marketplace
                    </Link>
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg w-full transition-colors"
                    >
                        <LogOut className="w-4 h-4" />
                        Se déconnecter
                    </button>
                </div>
            </aside>

            {/* ════ Contenu principal ════ */}
            <main className="flex-1 md:pl-[260px] pb-20 md:pb-0">
                <div className="p-4 md:p-6 max-w-7xl mx-auto min-h-screen">
                    {children}
                </div>
            </main>

            {/* ════ Bottom Nav Mobile ════ */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 flex justify-around items-center p-2 pb-safe z-20">
                {PRO_NAV.slice(0, 5).map((item) => {
                    const isActive = pathname.startsWith(item.href);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`
                                flex flex-col items-center p-2 rounded-lg min-w-[64px]
                                ${isActive ? "text-emerald-600" : "text-gray-400 hover:text-gray-600"}
                            `}
                        >
                            <item.icon className="w-5 h-5 mb-1" />
                            <span className="text-[10px] font-medium">{item.name}</span>
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}
