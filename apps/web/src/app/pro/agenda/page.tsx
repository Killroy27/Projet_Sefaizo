"use client";

import { useEffect, useState, useCallback } from "react";
import {
    format, startOfWeek, endOfWeek, addWeeks, subWeeks, addDays, isToday, parseISO
} from "date-fns";
import { fr } from "date-fns/locale";
import { auth } from "@/lib/auth";
import { ProBooking } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
    Loader2, ChevronLeft, ChevronRight, Calendar, Home, Building2, X
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8013";

// ─── Grid constants ─────────────────────────────────────────────────
const GRID_START_HOUR = 8;
const GRID_END_HOUR = 20;
const SLOT_HEIGHT = 48; // px per 30-min slot
const TOTAL_SLOTS = (GRID_END_HOUR - GRID_START_HOUR) * 2;

const WEEK_DAYS_FR = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

const formatFCFA = (v: number) => new Intl.NumberFormat("fr-FR").format(v) + " FCFA";

// ─── Helpers ────────────────────────────────────────────────────────
function timeToSlot(time: string): number {
    const [h, m] = time.split(":").map(Number);
    return (h - GRID_START_HOUR) * 2 + (m >= 30 ? 1 : 0);
}

function bookingToGrid(booking: ProBooking) {
    const start = parseISO(booking.start_at);
    const end = parseISO(booking.end_at);
    const startMinutes = start.getHours() * 60 + start.getMinutes();
    const endMinutes = end.getHours() * 60 + end.getMinutes();
    const slotStart = (startMinutes - GRID_START_HOUR * 60) / 30;
    const slotSpan = (endMinutes - startMinutes) / 30;
    return { slotStart, slotSpan };
}

interface BusinessHour {
    day_of_week: number;
    start_time: string;
    end_time: string;
    is_closed: boolean;
}

// ─── Main Component ─────────────────────────────────────────────────
export default function ProAgendaPage() {
    const [weekStart, setWeekStart] = useState(() =>
        startOfWeek(new Date(), { weekStartsOn: 1 })
    );
    const [bookings, setBookings] = useState<ProBooking[]>([]);
    const [businessHours, setBusinessHours] = useState<BusinessHour[]>([]);
    const [loading, setLoading] = useState(true);
    const [mobileDay, setMobileDay] = useState(0); // 0-6 index

    // Detail dialog
    const [selectedBooking, setSelectedBooking] = useState<ProBooking | null>(null);
    const [detailOpen, setDetailOpen] = useState(false);

    // Cancel dialog
    const [cancelOpen, setCancelOpen] = useState(false);
    const [cancelReason, setCancelReason] = useState("");
    const [cancelling, setCancelling] = useState(false);

    const weekEnd = endOfWeek(weekStart, { weekStartsOn: 1 });

    const fetchData = useCallback(async () => {
        setLoading(true);
        const token = auth.getToken();
        if (!token) { setLoading(false); return; }

        const dateFrom = format(weekStart, "yyyy-MM-dd");
        const dateTo = format(weekEnd, "yyyy-MM-dd");

        try {
            const [bookRes, hoursRes] = await Promise.all([
                fetch(`${API_URL}/api/v1/pro/bookings?date_from=${dateFrom}&date_to=${dateTo}&limit=100`, {
                    headers: { Authorization: `Bearer ${token}` },
                }),
                fetch(`${API_URL}/api/v1/pro/business-hours`, {
                    headers: { Authorization: `Bearer ${token}` },
                }),
            ]);

            if (bookRes.ok) setBookings(await bookRes.json());
            if (hoursRes.ok) setBusinessHours(await hoursRes.json());
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [weekStart]);

    useEffect(() => { fetchData(); }, [fetchData]);

    const goToday = () => setWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }));
    const prevWeek = () => setWeekStart((w) => subWeeks(w, 1));
    const nextWeek = () => setWeekStart((w) => addWeeks(w, 1));

    // ─── Is slot closed ───
    const isSlotClosed = (dayIdx: number, slotIdx: number): boolean => {
        const bh = businessHours.find((h) => h.day_of_week === dayIdx);
        if (!bh || bh.is_closed) return true;
        const slotStart = timeToSlot(bh.start_time);
        const slotEnd = timeToSlot(bh.end_time);
        return slotIdx < slotStart || slotIdx >= slotEnd;
    };

    // ─── Bookings per day ───
    const bookingsForDay = (dayIdx: number): ProBooking[] => {
        const day = addDays(weekStart, dayIdx);
        const dayStr = format(day, "yyyy-MM-dd");
        return bookings.filter((b) => b.start_at.startsWith(dayStr));
    };

    // ─── Cancel booking ───
    const handleCancel = async () => {
        if (!selectedBooking || !cancelReason.trim()) {
            toast.error("Veuillez saisir une raison.");
            return;
        }
        setCancelling(true);
        const token = auth.getToken()!;
        try {
            const res = await fetch(`${API_URL}/api/v1/pro/bookings/${selectedBooking.id}/cancel`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ reason: cancelReason }),
            });
            if (!res.ok) throw new Error();
            toast.success("Rendez-vous annulé.");
            setCancelOpen(false);
            setDetailOpen(false);
            fetchData();
        } catch {
            toast.error("Impossible d'annuler.");
        } finally {
            setCancelling(false);
        }
    };

    // ─── Time labels ───
    const timeLabels = Array.from({ length: TOTAL_SLOTS }, (_, i) => {
        const totalMinutes = GRID_START_HOUR * 60 + i * 30;
        const h = Math.floor(totalMinutes / 60);
        const m = totalMinutes % 60;
        return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    });

    // ─── Render ───
    return (
        <div className="space-y-6 h-full">
            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900 flex items-center gap-3">
                        <Calendar className="w-7 h-7 text-emerald-600" />
                        Agenda
                    </h1>
                    <p className="text-gray-500 mt-1 capitalize">
                        Semaine du{" "}
                        <span className="font-medium text-gray-900">
                            {format(weekStart, "d", { locale: fr })} au {format(weekEnd, "d MMMM yyyy", { locale: fr })}
                        </span>
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" size="icon" onClick={prevWeek}>
                        <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" onClick={goToday} className="text-sm">
                        Aujourd'hui
                    </Button>
                    <Button variant="outline" size="icon" onClick={nextWeek}>
                        <ChevronRight className="w-4 h-4" />
                    </Button>
                </div>
            </div>

            {loading ? (
                <div className="flex h-[50vh] items-center justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
                </div>
            ) : (
                <>
                    {/* ═══ Mobile Day Switcher ═══ */}
                    <div className="flex md:hidden gap-1 overflow-x-auto pb-1">
                        {WEEK_DAYS_FR.map((day, i) => {
                            const date = addDays(weekStart, i);
                            const isActive = i === mobileDay;
                            const isTodayDate = isToday(date);
                            return (
                                <button
                                    key={i}
                                    onClick={() => setMobileDay(i)}
                                    className={`
                                        flex-shrink-0 flex flex-col items-center px-4 py-2 rounded-xl text-sm font-medium transition-all
                                        ${isActive ? "bg-gray-900 text-white" : isTodayDate ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "text-gray-500 hover:bg-gray-50"}
                                    `}
                                >
                                    <span className="text-xs">{day}</span>
                                    <span className="text-lg font-bold">{format(date, "d")}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* ═══ Grid ═══ */}
                    <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-sm">
                        <div className="min-w-[700px]">
                            {/* Day headers - hidden on mobile */}
                            <div className="hidden md:grid grid-cols-[56px_repeat(7,1fr)] border-b border-gray-100">
                                <div className="p-2" />
                                {WEEK_DAYS_FR.map((dayName, i) => {
                                    const date = addDays(weekStart, i);
                                    const isT = isToday(date);
                                    return (
                                        <div
                                            key={i}
                                            className={`text-center py-3 px-1 text-sm font-medium transition-colors border-l border-gray-50 ${isT ? "bg-emerald-50" : ""}`}
                                        >
                                            <div className={`text-xs ${isT ? "text-emerald-600" : "text-gray-400"}`}>{dayName}</div>
                                            <div className={`text-lg font-bold mt-0.5 ${isT ? "text-emerald-700 w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto" : "text-gray-900"}`}>
                                                {format(date, "d")}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Time rows */}
                            <div className="relative">
                                {timeLabels.map((label, slotIdx) => (
                                    <div
                                        key={slotIdx}
                                        className="hidden md:grid grid-cols-[56px_repeat(7,1fr)] border-b border-gray-50 last:border-0"
                                        style={{ height: `${SLOT_HEIGHT}px` }}
                                    >
                                        <div className="flex items-center justify-end pr-2 text-xs text-gray-400 font-medium select-none">
                                            {slotIdx % 2 === 0 ? label : ""}
                                        </div>
                                        {WEEK_DAYS_FR.map((_, dayIdx) => (
                                            <div
                                                key={dayIdx}
                                                className={`border-l border-gray-50 transition-colors ${isSlotClosed(dayIdx, slotIdx) ? "bg-gray-50" : ""}`}
                                                style={{ backgroundImage: isSlotClosed(dayIdx, slotIdx) ? "repeating-linear-gradient(-45deg, transparent, transparent 4px, rgba(0,0,0,0.025) 4px, rgba(0,0,0,0.025) 8px)" : "none" }}
                                            />
                                        ))}
                                    </div>
                                ))}

                                {/* Booking blocks - Desktop */}
                                <div className="hidden md:block absolute inset-0 grid grid-cols-[56px_repeat(7,1fr)] pointer-events-none">
                                    <div />
                                    {WEEK_DAYS_FR.map((_, dayIdx) => {
                                        const dayBookings = bookingsForDay(dayIdx);
                                        return (
                                            <div key={dayIdx} className="relative border-l border-gray-50 pointer-events-auto">
                                                {dayBookings.map((booking) => {
                                                    const { slotStart, slotSpan } = bookingToGrid(booking);
                                                    if (slotStart < 0 || slotStart >= TOTAL_SLOTS) return null;
                                                    const top = slotStart * SLOT_HEIGHT;
                                                    const height = Math.max(slotSpan * SLOT_HEIGHT - 2, SLOT_HEIGHT - 2);
                                                    const isSalon = booking.booking_type === "SALON";
                                                    return (
                                                        <button
                                                            key={booking.id}
                                                            onClick={() => { setSelectedBooking(booking); setDetailOpen(true); }}
                                                            className={`absolute left-0.5 right-0.5 rounded-lg p-1.5 text-left overflow-hidden transition-all hover:z-10 hover:scale-[1.02] hover:shadow-lg
                                                                ${isSalon ? "bg-gray-800 hover:bg-gray-700" : "bg-emerald-600 hover:bg-emerald-500"} text-white`}
                                                            style={{ top: `${top}px`, height: `${height}px` }}
                                                        >
                                                            <p className="text-xs font-semibold truncate leading-tight">
                                                                {booking.client_name || "Client"}
                                                            </p>
                                                            <p className="text-[10px] opacity-80 truncate">{booking.service_name}</p>
                                                            {height > 40 && (
                                                                <p className="text-[10px] opacity-70 mt-0.5">
                                                                    {format(parseISO(booking.start_at), "HH:mm")}
                                                                </p>
                                                            )}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Mobile single-day view */}
                                <div className="md:hidden">
                                    {timeLabels.map((label, slotIdx) => (
                                        <div
                                            key={slotIdx}
                                            className="flex items-center gap-2 border-b border-gray-50"
                                            style={{ height: `${SLOT_HEIGHT}px` }}
                                        >
                                            <div className="w-14 text-right pr-2 text-xs text-gray-400 font-medium select-none flex-shrink-0">
                                                {slotIdx % 2 === 0 ? label : ""}
                                            </div>
                                            <div
                                                className={`flex-1 h-full ${isSlotClosed(mobileDay, slotIdx) ? "bg-gray-50" : ""}`}
                                                style={{ backgroundImage: isSlotClosed(mobileDay, slotIdx) ? "repeating-linear-gradient(-45deg, transparent, transparent 4px, rgba(0,0,0,0.025) 4px, rgba(0,0,0,0.025) 8px)" : "none" }}
                                            />
                                        </div>
                                    ))}
                                    {/* Mobile Booking Blocks */}
                                    <div className="absolute inset-0 md:hidden" style={{ left: "56px", right: 0 }}>
                                        {bookingsForDay(mobileDay).map((booking) => {
                                            const { slotStart, slotSpan } = bookingToGrid(booking);
                                            if (slotStart < 0) return null;
                                            const isSalon = booking.booking_type === "SALON";
                                            return (
                                                <button
                                                    key={booking.id}
                                                    onClick={() => { setSelectedBooking(booking); setDetailOpen(true); }}
                                                    className={`absolute inset-x-1 rounded-lg p-2 text-left ${isSalon ? "bg-gray-800" : "bg-emerald-600"} text-white`}
                                                    style={{
                                                        top: `${slotStart * SLOT_HEIGHT}px`,
                                                        height: `${Math.max(slotSpan * SLOT_HEIGHT - 2, SLOT_HEIGHT - 2)}px`,
                                                    }}
                                                >
                                                    <p className="text-xs font-semibold truncate">{booking.client_name || "Client"}</p>
                                                    <p className="text-[10px] opacity-80 truncate">{booking.service_name}</p>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {/* ═══ Detail Dialog ═══ */}
            <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
                <DialogContent className="sm:max-w-md">
                    {selectedBooking && (
                        <>
                            <DialogHeader>
                                <DialogTitle className="text-lg">Détail du rendez-vous</DialogTitle>
                                <DialogDescription asChild>
                                    <div className="text-sm text-gray-500">
                                        {format(parseISO(selectedBooking.start_at), "EEEE d MMMM yyyy • HH:mm", { locale: fr })}
                                    </div>
                                </DialogDescription>
                            </DialogHeader>

                            <div className="space-y-4 py-2">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="font-semibold text-gray-900 text-base">
                                            {selectedBooking.client_name || "Client anonyme"}
                                        </p>
                                    </div>
                                    <Badge className={selectedBooking.status === "CONFIRMED" ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-600"}>
                                        {selectedBooking.status}
                                    </Badge>
                                </div>

                                <div className="grid grid-cols-2 gap-3 text-sm">
                                    <div className="p-3 rounded-lg bg-gray-50">
                                        <p className="text-gray-500 text-xs mb-1">Service</p>
                                        <p className="font-medium">{selectedBooking.service_name}</p>
                                    </div>
                                    <div className="p-3 rounded-lg bg-gray-50">
                                        <p className="text-gray-500 text-xs mb-1">Montant total</p>
                                        <p className="font-bold text-emerald-600">{formatFCFA(selectedBooking.total_price_amount)}</p>
                                    </div>
                                    <div className="p-3 rounded-lg bg-gray-50">
                                        <p className="text-gray-500 text-xs mb-1">Mode</p>
                                        <p className="font-medium flex items-center gap-1">
                                            {selectedBooking.booking_type === "SALON"
                                                ? <><Building2 className="w-3.5 h-3.5 text-gray-400" /> En salon</>
                                                : <><Home className="w-3.5 h-3.5 text-emerald-500" /> {selectedBooking.commune_name}</>
                                            }
                                        </p>
                                    </div>
                                    <div className="p-3 rounded-lg bg-gray-50">
                                        <p className="text-gray-500 text-xs mb-1">Heure</p>
                                        <p className="font-medium">
                                            {format(parseISO(selectedBooking.start_at), "HH:mm")} → {format(parseISO(selectedBooking.end_at), "HH:mm")}
                                        </p>
                                    </div>
                                </div>

                                {selectedBooking.travel_fee_amount > 0 && (
                                    <div className="text-sm text-gray-500 flex justify-between px-1">
                                        <span>Frais de déplacement</span>
                                        <span className="font-medium">{formatFCFA(selectedBooking.travel_fee_amount)}</span>
                                    </div>
                                )}
                            </div>

                            <DialogFooter className="gap-2">
                                <Button variant="outline" onClick={() => setDetailOpen(false)}>
                                    Fermer
                                </Button>
                                {selectedBooking.status === "CONFIRMED" && (
                                    <Button
                                        variant="destructive"
                                        onClick={() => { setCancelOpen(true); }}
                                        className="gap-2"
                                    >
                                        <X className="w-4 h-4" />
                                        Annuler ce RDV
                                    </Button>
                                )}
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            {/* ═══ Cancel Confirm Dialog ═══ */}
            <Dialog open={cancelOpen} onOpenChange={(v) => { setCancelOpen(v); if (!v) setCancelReason(""); }}>
                <DialogContent className="sm:max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Annuler le rendez-vous</DialogTitle>
                        <DialogDescription>
                            Cette action est irréversible et le client sera notifié. Précisez la raison de l'annulation.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2">
                        <Label>Raison de l'annulation *</Label>
                        <Textarea
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            placeholder="Ex: Problème de santé, fermeture exceptionnelle..."
                            rows={3}
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setCancelOpen(false)} disabled={cancelling}>
                            Annuler
                        </Button>
                        <Button variant="destructive" onClick={handleCancel} disabled={cancelling} className="gap-2">
                            {cancelling && <Loader2 className="w-4 h-4 animate-spin" />}
                            Confirmer l'annulation
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
