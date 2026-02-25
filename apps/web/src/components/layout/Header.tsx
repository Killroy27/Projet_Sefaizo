"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { auth } from "@/lib/auth";
import { AuthUser } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";
import {
    Search,
    Menu,
    X,
    CalendarDays,
    User,
    LogOut,
    Briefcase,
} from "lucide-react";
import { NotificationBell } from "./NotificationBell";

export function Header() {
    const pathname = usePathname();
    const [user, setUser] = useState<AuthUser | null>(null);
    const [isVisible, setIsVisible] = useState(true);
    const [lastScrollY, setLastScrollY] = useState(0);
    const [mobileOpen, setMobileOpen] = useState(false);

    // ---- Load auth user on mount ----
    useEffect(() => {
        if (auth.isAuthenticated()) {
            setUser(auth.getUser());
        }
    }, []);

    // ---- Show/hide header on scroll (Fresha effect) ----
    const handleScroll = useCallback(() => {
        const currentScrollY = window.scrollY;
        if (currentScrollY < 10) {
            setIsVisible(true);
        } else if (currentScrollY > lastScrollY && currentScrollY > 80) {
            setIsVisible(false); // scrolling down → hide
        } else {
            setIsVisible(true); // scrolling up → show
        }
        setLastScrollY(currentScrollY);
    }, [lastScrollY]);

    useEffect(() => {
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, [handleScroll]);

    const handleLogout = () => {
        auth.logout();
        setUser(null);
    };

    const navLinks = [
        { href: "/search", label: "Trouver un pro", icon: Search },
        { href: "/register?role=PRO", label: "Devenir partenaire", icon: Briefcase },
    ];

    const displayName = user
        ? `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim() || user.email
        : "";

    const userInitials = displayName
        ? displayName
            .split(" ")
            .map((n) => n[0])
            .join("")
            .toUpperCase()
            .slice(0, 2)
        : "U";

    return (
        <header
            className={`
        sticky top-0 z-50 w-full bg-white border-b border-gray-100
        transition-transform duration-300 ease-in-out
        ${isVisible ? "translate-y-0" : "-translate-y-full"}
      `}
        >
            <div className="container flex h-16 items-center justify-between">
                {/* ======== Logo ======== */}
                <Link href="/" className="flex items-center gap-2 shrink-0">
                    <span className="text-xl font-bold tracking-tight text-gray-900">
                        SEFAIZO
                    </span>
                </Link>

                {/* ======== Desktop Navigation (centre) ======== */}
                <nav className="hidden md:flex items-center gap-8 ml-12">
                    {navLinks.map((link) => (
                        <Link
                            key={link.href}
                            href={link.href}
                            className={`
                text-sm font-medium transition-colors duration-200
                ${pathname === link.href
                                    ? "text-gray-900"
                                    : "text-gray-500 hover:text-gray-900"
                                }
              `}
                        >
                            {link.label}
                        </Link>
                    ))}
                </nav>

                {/* ======== Desktop Right Zone ======== */}
                <div className="hidden md:flex items-center gap-3">
                    {user ? (
                        /* ---- Authenticated: Bell (CLIENT only) + Avatar Dropdown ---- */
                        <>
                            {user.role === "CLIENT" && <NotificationBell />}
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        className="relative h-9 w-9 rounded-full"
                                    >
                                        <Avatar className="h-9 w-9">
                                            <AvatarFallback className="bg-gray-900 text-white text-xs font-medium">
                                                {userInitials}
                                            </AvatarFallback>
                                        </Avatar>
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-56">
                                    <div className="px-3 py-2">
                                        <p className="text-sm font-medium text-gray-900">
                                            {displayName}
                                        </p>
                                        <p className="text-xs text-gray-500 truncate">
                                            {user.email}
                                        </p>
                                    </div>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem asChild>
                                        <Link href="/client/bookings" className="cursor-pointer">
                                            <CalendarDays className="mr-2 h-4 w-4" />
                                            Mes réservations
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem asChild>
                                        <Link href="/client/profile" className="cursor-pointer">
                                            <User className="mr-2 h-4 w-4" />
                                            Mon profil
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        onClick={handleLogout}
                                        className="cursor-pointer text-red-600 focus:text-red-600"
                                    >
                                        <LogOut className="mr-2 h-4 w-4" />
                                        Déconnexion
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </>
                    ) : (
                        /* ---- Not Authenticated ---- */
                        <>
                            <Button variant="ghost" size="sm" asChild>
                                <Link href="/login" className="text-gray-600">
                                    Connexion
                                </Link>
                            </Button>
                            <Button
                                size="sm"
                                asChild
                                className="bg-gray-900 text-white hover:bg-gray-800 rounded-lg"
                            >
                                <Link href="/register">Inscription</Link>
                            </Button>
                        </>
                    )}
                </div>

                {/* ======== Mobile Hamburger ======== */}
                <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                    <SheetTrigger asChild className="md:hidden">
                        <Button variant="ghost" size="icon" className="h-9 w-9">
                            <Menu className="h-5 w-5 text-gray-700" />
                            <span className="sr-only">Menu</span>
                        </Button>
                    </SheetTrigger>
                    <SheetContent side="right" className="w-[300px] bg-white p-0">
                        <SheetHeader className="px-6 pt-6 pb-4 border-b border-gray-100">
                            <SheetTitle className="text-left text-lg font-bold tracking-tight text-gray-900">
                                SEFAIZO
                            </SheetTitle>
                        </SheetHeader>

                        <nav className="flex flex-col px-6 py-4 gap-1">
                            {/* User info (if logged in) */}
                            {user && (
                                <div className="flex items-center gap-3 py-3 mb-2">
                                    <Avatar className="h-10 w-10">
                                        <AvatarFallback className="bg-gray-900 text-white text-sm font-medium">
                                            {userInitials}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-gray-900">
                                            {displayName}
                                        </p>
                                        <p className="text-xs text-gray-500">{user.email}</p>
                                    </div>
                                    {user.role === "CLIENT" && <NotificationBell />}
                                </div>
                            )}

                            {/* Nav links */}
                            {navLinks.map((link) => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    onClick={() => setMobileOpen(false)}
                                    className={`
                    flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium
                    transition-colors duration-200
                    ${pathname === link.href
                                            ? "bg-gray-50 text-gray-900"
                                            : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                                        }
                  `}
                                >
                                    <link.icon className="h-4 w-4" />
                                    {link.label}
                                </Link>
                            ))}

                            {/* Divider */}
                            <div className="h-px bg-gray-100 my-2" />

                            {user ? (
                                <>
                                    <Link
                                        href="/client/bookings"
                                        onClick={() => setMobileOpen(false)}
                                        className="flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors duration-200"
                                    >
                                        <CalendarDays className="h-4 w-4" />
                                        Mes réservations
                                    </Link>
                                    <Link
                                        href="/client/profile"
                                        onClick={() => setMobileOpen(false)}
                                        className="flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors duration-200"
                                    >
                                        <User className="h-4 w-4" />
                                        Mon profil
                                    </Link>
                                    <div className="h-px bg-gray-100 my-2" />
                                    <button
                                        onClick={() => {
                                            handleLogout();
                                            setMobileOpen(false);
                                        }}
                                        className="flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-colors duration-200 w-full text-left"
                                    >
                                        <LogOut className="h-4 w-4" />
                                        Déconnexion
                                    </button>
                                </>
                            ) : (
                                <div className="flex flex-col gap-2 mt-2">
                                    <Button variant="outline" asChild className="w-full">
                                        <Link
                                            href="/login"
                                            onClick={() => setMobileOpen(false)}
                                        >
                                            Connexion
                                        </Link>
                                    </Button>
                                    <Button
                                        asChild
                                        className="w-full bg-gray-900 text-white hover:bg-gray-800"
                                    >
                                        <Link
                                            href="/register"
                                            onClick={() => setMobileOpen(false)}
                                        >
                                            Inscription
                                        </Link>
                                    </Button>
                                </div>
                            )}
                        </nav>
                    </SheetContent>
                </Sheet>
            </div>
        </header>
    );
}
