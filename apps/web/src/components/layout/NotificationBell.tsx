"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Bell, Calendar, X, CheckCircle2, AlertCircle } from "lucide-react";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";

/* ─── Types ──────────────────────────────────────────────────────────────── */
interface Notification {
    id: string;
    type: "CONFIRMED" | "CANCELLED" | "REMINDER";
    message: string;
    booking_id: string;
    created_at: string;
    read: boolean;
}

/* ─── Icon per notification type ─────────────────────────────────────────── */
function NotifIcon({ type }: { type: Notification["type"] }) {
    if (type === "CONFIRMED")
        return <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />;
    if (type === "CANCELLED")
        return <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />;
    return <Calendar className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />;
}

/* ─── Main Component ─────────────────────────────────────────────────────── */
export function NotificationBell() {
    const [notifs, setNotifs] = useState<Notification[]>([]);
    const [open, setOpen] = useState(false);
    const [readIds, setReadIds] = useState<Set<string>>(new Set());
    const popoverRef = useRef<HTMLDivElement>(null);

    const fetchNotifications = useCallback(async () => {
        const token = auth.getToken();
        if (!token) return;
        try {
            const res = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8013"}/api/v1/client/notifications`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            if (!res.ok) return;
            const data: Notification[] = await res.json();
            setNotifs(data);
        } catch { /* silent */ }
    }, []);

    // Initial fetch + polling every 60s + refetch on page focus
    useEffect(() => {
        fetchNotifications();
        const interval = setInterval(fetchNotifications, 60_000);
        const onFocus = () => fetchNotifications();
        window.addEventListener("focus", onFocus);
        return () => {
            clearInterval(interval);
            window.removeEventListener("focus", onFocus);
        };
    }, [fetchNotifications]);

    // Close on outside click
    useEffect(() => {
        if (!open) return;
        function handleClick(e: MouseEvent) {
            if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, [open]);

    const unread = notifs.filter((n) => !readIds.has(n.id)).length;

    const handleOpen = () => {
        setOpen((prev) => !prev);
        // Mark all as read when opened
        if (!open) {
            setReadIds(new Set(notifs.map((n) => n.id)));
        }
    };

    return (
        <div className="relative" ref={popoverRef}>
            {/* Bell button */}
            <button
                onClick={handleOpen}
                aria-label="Notifications"
                className={cn(
                    "relative flex items-center justify-center w-9 h-9 rounded-full transition-colors duration-200",
                    open
                        ? "bg-gray-100 text-gray-900"
                        : "text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                )}
            >
                <Bell className="w-5 h-5" />
                {unread > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
                        {unread > 9 ? "9+" : unread}
                    </span>
                )}
            </button>

            {/* Popover panel */}
            {open && (
                <div className="absolute right-0 top-11 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                    {/* Header */}
                    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                        <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
                        <button
                            onClick={() => setOpen(false)}
                            className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
                        >
                            <X className="w-3.5 h-3.5 text-gray-400" />
                        </button>
                    </div>

                    {/* List */}
                    <div className="max-h-80 overflow-y-auto divide-y divide-gray-50">
                        {notifs.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-10 text-center px-4">
                                <Bell className="w-8 h-8 text-gray-200 mb-2" />
                                <p className="text-sm text-gray-500">Aucune notification</p>
                                <p className="text-xs text-gray-400 mt-0.5">Tout est à jour ✓</p>
                            </div>
                        ) : (
                            notifs.map((n) => (
                                <Link
                                    key={n.id}
                                    href="/client/bookings"
                                    onClick={() => setOpen(false)}
                                    className={cn(
                                        "flex items-start gap-3 px-4 py-3 hover:bg-gray-50 transition-colors",
                                        !readIds.has(n.id) && "bg-blue-50/50"
                                    )}
                                >
                                    <NotifIcon type={n.type} />
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm text-gray-800 leading-snug">{n.message}</p>
                                        <p className="text-xs text-gray-400 mt-0.5">
                                            {formatDistanceToNow(new Date(n.created_at), {
                                                addSuffix: true,
                                                locale: fr,
                                            })}
                                        </p>
                                    </div>
                                    {!readIds.has(n.id) && (
                                        <span className="w-2 h-2 bg-blue-500 rounded-full shrink-0 mt-1.5" />
                                    )}
                                </Link>
                            ))
                        )}
                    </div>

                    {/* Footer */}
                    {notifs.length > 0 && (
                        <div className="px-4 py-2.5 border-t border-gray-100">
                            <Link
                                href="/client/bookings"
                                onClick={() => setOpen(false)}
                                className="text-xs text-gray-500 hover:text-gray-900 transition-colors font-medium"
                            >
                                Voir toutes mes réservations →
                            </Link>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
