"use client";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
import { auth } from "@/lib/auth";
import { Booking, BookingStatus } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { formatFCFA } from "@/lib/utils/currency";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import {
    MapPin,
    Clock,
    Building2,
    Home,
    Search,
    Loader2,
    Calendar,
    Star,
    CheckCircle2,
} from "lucide-react";
import Link from "next/link";

/* ═══════════════════════════════════════════════════════
   Status Helpers
   ═══════════════════════════════════════════════════════ */
const STATUS_CONFIG: Record<BookingStatus, { label: string; className: string }> = {
    CONFIRMED: { label: "Confirmé", className: "bg-emerald-50 text-emerald-700 border-0 hover:bg-emerald-50" },
    DONE: { label: "Terminé", className: "bg-gray-100 text-gray-600 border-0 hover:bg-gray-100" },
    CANCELLED_BY_CLIENT: { label: "Annulé", className: "bg-red-50 text-red-700 border-0 hover:bg-red-50" },
    CANCELLED_BY_PRO: { label: "Annulé par le pro", className: "bg-red-50 text-red-700 border-0 hover:bg-red-50" },
};

const TAB_STATUS_MAP: Record<string, string> = {
    upcoming: "CONFIRMED",
    past: "DONE",
    cancelled: "CANCELLED_BY_CLIENT,CANCELLED_BY_PRO",
};

/* ═══════════════════════════════════════════════════════
   Star Selector
   ═══════════════════════════════════════════════════════ */
function StarSelector({
    value,
    onChange,
}: {
    value: number;
    onChange: (v: number) => void;
}) {
    const [hovered, setHovered] = useState(0);

    return (
        <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= (hovered || value);
                return (
                    <button
                        key={star}
                        type="button"
                        onClick={() => onChange(star)}
                        onMouseEnter={() => setHovered(star)}
                        onMouseLeave={() => setHovered(0)}
                        className="focus:outline-none transition-transform hover:scale-110 active:scale-95"
                        aria-label={`${star} étoile${star > 1 ? "s" : ""}`}
                    >
                        <Star
                            className={`w-8 h-8 transition-colors duration-150 ${filled
                                    ? "text-amber-400 fill-amber-400"
                                    : "text-gray-200 fill-gray-200"
                                }`}
                        />
                    </button>
                );
            })}
        </div>
    );
}

/* ═══════════════════════════════════════════════════════
   Review Dialog
   ═══════════════════════════════════════════════════════ */
function ReviewButton({ booking }: { booking: Booking }) {
    const [open, setOpen] = useState(false);
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [published, setPublished] = useState(false);

    const RATING_LABELS: Record<number, string> = {
        1: "Très déçu(e)",
        2: "Déçu(e)",
        3: "Correct",
        4: "Bien",
        5: "Excellent !",
    };

    const handleSubmit = async () => {
        if (rating === 0) {
            toast.error("Veuillez sélectionner une note");
            return;
        }
        setSubmitting(true);
        try {
            const token = auth.getToken();
            if (!token) throw new Error("Non authentifié");
            await api.createReview(token, {
                booking_id: booking.id,
                rating,
                comment: comment.trim() || undefined,
            });
            toast.success("Merci pour votre avis !", {
                description: "Votre avis a été publié avec succès.",
            });
            setPublished(true);
            setOpen(false);
        } catch (e: unknown) {
            const msg = e instanceof Error ? e.message : "Une erreur est survenue";
            toast.error("Impossible de publier l'avis", { description: msg });
        } finally {
            setSubmitting(false);
        }
    };

    // After publication, show a "Avis publié" chip instead of the button
    if (published) {
        return (
            <div className="flex items-center gap-1 text-xs text-emerald-600 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Avis publié
            </div>
        );
    }

    return (
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setRating(0); setComment(""); } }}>
            <DialogTrigger asChild>
                <Button
                    variant="outline"
                    size="sm"
                    className="text-amber-600 border-amber-200 hover:bg-amber-50 hover:text-amber-700 gap-1 text-xs"
                >
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    Laisser un avis
                </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="text-lg">
                        Votre avis sur {booking.business_name}
                    </DialogTitle>
                    <DialogDescription className="text-sm text-gray-500">
                        {booking.service_name} · {format(new Date(booking.start_at), "d MMM yyyy", { locale: fr })}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-5 py-2">
                    {/* Star selector */}
                    <div className="space-y-2">
                        <p className="text-sm font-medium text-gray-700">Note globale</p>
                        <StarSelector value={rating} onChange={setRating} />
                        {rating > 0 && (
                            <p className="text-sm text-amber-600 font-medium">
                                {RATING_LABELS[rating]}
                            </p>
                        )}
                    </div>

                    {/* Comment */}
                    <div className="space-y-2">
                        <p className="text-sm font-medium text-gray-700">
                            Commentaire <span className="text-gray-400 font-normal">(optionnel)</span>
                        </p>
                        <Textarea
                            placeholder="Partagez votre expérience..."
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            maxLength={1000}
                            rows={4}
                            className="resize-none text-sm"
                        />
                        <p className="text-xs text-gray-400 text-right">{comment.length}/1000</p>
                    </div>
                </div>

                <DialogFooter className="gap-2 sm:gap-0">
                    <Button variant="ghost" onClick={() => setOpen(false)} disabled={submitting}>
                        Annuler
                    </Button>
                    <Button
                        onClick={handleSubmit}
                        disabled={submitting || rating === 0}
                        className="bg-gray-900 hover:bg-gray-800 gap-2"
                    >
                        {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                        Publier l&apos;avis
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

/* ═══════════════════════════════════════════════════════
   Booking Card
   ═══════════════════════════════════════════════════════ */
function BookingCard({
    booking,
    onCancelled,
}: {
    booking: Booking;
    onCancelled: () => void;
}) {
    const [cancelling, setCancelling] = useState(false);
    const [cancelOpen, setCancelOpen] = useState(false);

    const startDate = new Date(booking.start_at);
    const endDate = new Date(booking.end_at);
    const statusConfig = STATUS_CONFIG[booking.status];

    const handleCancel = async () => {
        setCancelling(true);
        try {
            await api.cancelBooking(auth.getToken()!, booking.id);
            toast.success("Réservation annulée avec succès");
            setCancelOpen(false);
            onCancelled();
        } catch (e: unknown) {
            const msg = e instanceof Error ? e.message : "Une erreur est survenue";
            toast.error("Annulation impossible", { description: msg });
        } finally {
            setCancelling(false);
        }
    };

    return (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden">
            <div className="flex flex-col md:flex-row">
                {/* ---- Date block ---- */}
                <div className="flex md:flex-col items-center justify-center gap-1 p-4 md:p-6 md:w-24 bg-gray-50 md:border-r border-b md:border-b-0 border-gray-100 shrink-0">
                    <span className="text-2xl md:text-3xl font-bold text-gray-900">
                        {format(startDate, "dd")}
                    </span>
                    <span className="text-sm font-medium text-gray-500 uppercase">
                        {format(startDate, "MMM", { locale: fr })}
                    </span>
                </div>

                {/* ---- Content ---- */}
                <div className="flex-1 p-4 md:p-5 flex flex-col md:flex-row md:items-center gap-3 md:gap-6">
                    {/* Info */}
                    <div className="flex-1 min-w-0 space-y-1.5">
                        <h3 className="font-semibold text-gray-900 truncate">{booking.business_name}</h3>
                        <p className="text-sm text-gray-500">{booking.service_name}</p>
                        <div className="flex items-center gap-3 text-sm text-gray-500">
                            <span className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5" />
                                {format(startDate, "HH:mm")} – {format(endDate, "HH:mm")}
                            </span>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="secondary" className="bg-gray-100 text-gray-600 text-xs border-0 gap-1">
                                {booking.booking_type === "SALON" ? (
                                    <><Building2 className="w-3 h-3" /> En salon</>
                                ) : (
                                    <><Home className="w-3 h-3" /> À domicile{booking.commune_name && ` — ${booking.commune_name}`}</>
                                )}
                            </Badge>
                            <span className="text-sm font-semibold text-gray-900">
                                {formatFCFA(booking.total_price)}
                            </span>
                        </div>
                    </div>

                    {/* Status + Actions */}
                    <div className="flex flex-row md:flex-col items-center md:items-end gap-2 shrink-0">
                        <Badge className={statusConfig.className}>{statusConfig.label}</Badge>

                        {/* Cancel button (CONFIRMED only) */}
                        {booking.can_cancel && (
                            <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
                                <DialogTrigger asChild>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 text-xs"
                                    >
                                        Annuler
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Annuler la réservation ?</DialogTitle>
                                        <DialogDescription>
                                            Êtes-vous sûr de vouloir annuler cette réservation chez{" "}
                                            <strong>{booking.business_name}</strong> le{" "}
                                            {format(startDate, "EEEE d MMMM à HH:mm", { locale: fr })} ?
                                        </DialogDescription>
                                    </DialogHeader>
                                    <DialogFooter className="gap-2">
                                        <Button variant="outline" onClick={() => setCancelOpen(false)}>
                                            Non, garder
                                        </Button>
                                        <Button
                                            variant="destructive"
                                            onClick={handleCancel}
                                            disabled={cancelling}
                                        >
                                            {cancelling && <Loader2 className="w-4 h-4 animate-spin mr-1" />}
                                            Oui, annuler
                                        </Button>
                                    </DialogFooter>
                                </DialogContent>
                            </Dialog>
                        )}

                        {/* Review button (DONE only) */}
                        {booking.status === "DONE" && <ReviewButton booking={booking} />}
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ═══════════════════════════════════════════════════════
   Empty State
   ═══════════════════════════════════════════════════════ */
function EmptyState({ message, showCTA = false }: { message: string; showCTA?: boolean }) {
    return (
        <div className="flex flex-col items-center justify-center py-16 px-4">
            <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center mb-4">
                <Calendar className="w-7 h-7 text-gray-300" />
            </div>
            <p className="text-gray-500 text-center mb-4">{message}</p>
            {showCTA && (
                <Link href="/search">
                    <Button className="gap-2">
                        <Search className="w-4 h-4" />
                        Trouver un pro
                    </Button>
                </Link>
            )}
        </div>
    );
}

/* ═══════════════════════════════════════════════════════
   Skeleton Cards
   ═══════════════════════════════════════════════════════ */
function BookingSkeleton() {
    return (
        <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="bg-white rounded-xl border border-gray-100 p-5 flex gap-4">
                    <Skeleton className="w-16 h-16 rounded-lg" />
                    <div className="flex-1 space-y-2">
                        <Skeleton className="h-5 w-2/3" />
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-4 w-1/3" />
                    </div>
                    <Skeleton className="w-20 h-6 rounded-full" />
                </div>
            ))}
        </div>
    );
}

/* ═══════════════════════════════════════════════════════
   Page
   ═══════════════════════════════════════════════════════ */
export default function BookingsPage() {
    const [activeTab, setActiveTab] = useState("upcoming");
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchBookings = useCallback(async (tab: string) => {
        setLoading(true);
        try {
            const token = auth.getToken();
            if (!token) return;
            const status = TAB_STATUS_MAP[tab] || "CONFIRMED";
            const data = await api.getBookings(token, status);
            setBookings(Array.isArray(data) ? data : []);
        } catch (e) {
            console.error("Failed to fetch bookings", e);
            setBookings([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchBookings(activeTab); }, [activeTab, fetchBookings]);

    const handleCancelled = () => fetchBookings(activeTab);

    const renderList = (emptyMsg: string, showCTA = false) =>
        loading ? (
            <BookingSkeleton />
        ) : bookings.length > 0 ? (
            <div className="space-y-4">
                {bookings.map((b) => (
                    <BookingCard key={b.id} booking={b} onCancelled={handleCancelled} />
                ))}
            </div>
        ) : (
            <EmptyState message={emptyMsg} showCTA={showCTA} />
        );

    return (
        <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-6">Mes réservations</h1>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList variant="line" className="mb-6">
                    <TabsTrigger value="upcoming">À venir</TabsTrigger>
                    <TabsTrigger value="past">Passées</TabsTrigger>
                    <TabsTrigger value="cancelled">Annulées</TabsTrigger>
                </TabsList>

                <TabsContent value="upcoming">{renderList("Aucune réservation à venir", true)}</TabsContent>
                <TabsContent value="past">{renderList("Aucune réservation passée")}</TabsContent>
                <TabsContent value="cancelled">{renderList("Aucune réservation annulée")}</TabsContent>
            </Tabs>
        </div>
    );
}
