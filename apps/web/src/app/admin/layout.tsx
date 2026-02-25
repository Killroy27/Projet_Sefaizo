"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { auth } from "@/lib/auth";
import { Loader2, BarChart3, Building2, CalendarRange, Users, LogOut, ShieldCheck, User } from "lucide-react";

const NAV = [
    { href: "/admin", label: "Dashboard", icon: BarChart3 },
    { href: "/admin/businesses", label: "Businesses", icon: Building2 },
    { href: "/admin/bookings", label: "Réservations", icon: CalendarRange },
    { href: "/admin/users", label: "Utilisateurs", icon: Users },
    { href: "/admin/profile", label: "Mon profil", icon: User },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const [checking, setChecking] = useState(true);

    useEffect(() => {
        const user = auth.getUser();
        if (!user || user.role !== "ADMIN") {
            router.replace("/login");
        } else {
            setChecking(false);
        }
    }, [router]);

    if (checking) {
        return (
            <div className="flex h-screen items-center justify-center bg-gray-950">
                <Loader2 className="w-8 h-8 animate-spin text-white" />
            </div>
        );
    }

    return (
        <div className="flex h-screen bg-gray-100 overflow-hidden">
            {/* Sidebar */}
            <aside className="w-60 flex-shrink-0 bg-gray-900 text-white flex flex-col">
                {/* Logo */}
                <div className="px-6 py-6 border-b border-gray-800">
                    <div className="flex items-center gap-2">
                        <ShieldCheck className="w-6 h-6 text-emerald-400" />
                        <div>
                            <p className="font-bold text-white text-sm leading-tight">SEFAIZO</p>
                            <p className="text-gray-400 text-xs">Administration</p>
                        </div>
                    </div>
                </div>

                {/* Nav */}
                <nav className="flex-1 px-3 py-4 space-y-1">
                    {NAV.map(({ href, label, icon: Icon }) => {
                        const isActive = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
                        return (
                            <Link
                                key={href}
                                href={href}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                                    ${isActive
                                        ? "bg-emerald-600 text-white"
                                        : "text-gray-400 hover:bg-gray-800 hover:text-white"
                                    }`}
                            >
                                <Icon className="w-4 h-4" />
                                {label}
                            </Link>
                        );
                    })}
                </nav>

                {/* Logout */}
                <div className="px-3 pb-6">
                    <button
                        onClick={() => { auth.logout(); router.push("/login"); }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-400 hover:bg-gray-800 hover:text-white transition-colors"
                    >
                        <LogOut className="w-4 h-4" />
                        Déconnexion
                    </button>
                </div>
            </aside>

            {/* Main */}
            <main className="flex-1 overflow-y-auto">
                <div className="p-8">
                    {children}
                </div>
            </main>
        </div>
    );
}
