"use client";

import { useEffect, useState, use, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { auth } from "@/lib/auth";
import {
    BusinessDetail,
    Service,
    AvailabilitySlot,
    ServedCommune,
} from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar } from "@/components/ui/calendar";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { format, addDays } from "date-fns";
import { fr } from "date-fns/locale";
import { toast } from "sonner";
import {
    Loader2,
    Check,
    MapPin,
    Clock,
    ChevronRight,
    ChevronLeft,
    CreditCard,
    Info,
    Building2,
    Home,
} from "lucide-react";
import { formatFCFA } from "@/lib/utils/currency";

/* ═══════════════════════════════════════════════════════
   Stepper Component
   ═══════════════════════════════════════════════════════ */
const STEPS = [
    { label: "Service", icon: "1" },
    { label: "Date & Heure", icon: "2" },
    { label: "Confirmation", icon: "3" },
];

function Stepper({ currentStep }: { currentStep: number }) {
    return (
        <div className="flex items-center justify-center gap-0 mb-8">
            {STEPS.map((s, i) => {
                const stepNum = i + 1;
                const isCompleted = currentStep > stepNum;
                const isActive = currentStep === stepNum;

                return (
                    <div key={i} className="flex items-center">
                        {/* Circle */}
                        <div className="flex flex-col items-center gap-1.5">
                            <div
                                className={`
                                    w-9 h-9 rounded-full flex items-center justify-center
                                    text-sm font-semibold transition-all duration-200
                                    ${isCompleted
                                        ? "bg-emerald-500 text-white"
                                        : isActive
                                            ? "bg-gray-900 text-white"
                                            : "bg-white border-2 border-gray-300 text-gray-400"
                                    }
                                `}
                            >
                                {isCompleted ? (
                                    <Check className="w-4 h-4" />
                                ) : (
                                    stepNum
                                )}
                            </div>
                            <span
                                className={`
                                    text-xs font-medium hidden md:block
                                    ${isActive ? "text-gray-900" : "text-gray-400"}
                                `}
                            >
                                {s.label}
                            </span>
                        </div>
                        {/* Connector line */}
                        {i < STEPS.length - 1 && (
                            <div
                                className={`
                                    w-16 md:w-24 h-0.5 mx-2
                                    ${currentStep > stepNum + 1 || (currentStep > stepNum)
                                        ? "bg-emerald-500"
                                        : "bg-gray-200"
                                    }
                                `}
                            />
                        )}
                    </div>
                );
            })}
        </div>
    );
}

/* ═══════════════════════════════════════════════════════
   Sidebar Recap (Desktop)
   ═══════════════════════════════════════════════════════ */
function SidebarRecap({
    business,
    selectedService,
    travelFee,
}: {
    business: BusinessDetail;
    selectedService: Service | null;
    travelFee: number;
}) {
    const total = (selectedService?.price_amount ?? 0) + travelFee;

    return (
        <div className="hidden lg:block w-[280px] shrink-0">
            <div className="sticky top-24 bg-white rounded-xl border border-gray-100 shadow-sm p-5 space-y-4">
                <h3 className="font-semibold text-gray-900">{business.name}</h3>
                {business.primary_commune && (
                    <p className="text-sm text-gray-500 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {business.primary_commune}
                    </p>
                )}
                <div className="h-px bg-gray-100" />
                {selectedService ? (
                    <>
                        <div>
                            <p className="text-sm font-medium text-gray-900">
                                {selectedService.name}
                            </p>
                            <p className="text-xs text-gray-500">
                                {selectedService.duration_minutes} min
                            </p>
                        </div>
                        <div className="space-y-1 text-sm">
                            <div className="flex justify-between">
                                <span className="text-gray-500">Service</span>
                                <span className="font-medium">
                                    {formatFCFA(selectedService.price_amount)}
                                </span>
                            </div>
                            {travelFee > 0 && (
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Déplacement</span>
                                    <span className="font-medium">
                                        {formatFCFA(travelFee)}
                                    </span>
                                </div>
                            )}
                            <div className="h-px bg-gray-100 my-1" />
                            <div className="flex justify-between font-semibold">
                                <span>Total</span>
                                <span>{formatFCFA(total)}</span>
                            </div>
                        </div>
                    </>
                ) : (
                    <p className="text-sm text-gray-400 italic">
                        Sélectionnez un service
                    </p>
                )}
            </div>
        </div>
    );
}

/* ═══════════════════════════════════════════════════════
   Main Booking Content
   ═══════════════════════════════════════════════════════ */
function BookingContent({ id }: { id: string }) {
    const router = useRouter();
    const searchParams = useSearchParams();

    // ---- Auth guard ----
    useEffect(() => {
        if (!auth.isAuthenticated()) {
            const redirectPath = `/business/${id}/booking`;
            router.push(`/login?redirect=${encodeURIComponent(redirectPath)}`);
        }
    }, [id, router]);

    // ---- Wizard state ----
    const [step, setStep] = useState(1);
    const [business, setBusiness] = useState<BusinessDetail | null>(null);
    const [services, setServices] = useState<Service[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // ---- Step 1 state ----
    const [selectedServiceId, setSelectedServiceId] = useState<string | null>(
        searchParams.get("serviceId")
    );
    const [mode, setMode] = useState<"SALON" | "DOMICILE">("SALON");
    const [selectedCommuneId, setSelectedCommuneId] = useState<string | null>(null);

    // ---- Step 2 state ----
    const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
    const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
    const [loadingSlots, setLoadingSlots] = useState(false);
    const [selectedSlot, setSelectedSlot] = useState<AvailabilitySlot | null>(null);

    // ---- Load data ----
    useEffect(() => {
        async function loadData() {
            try {
                const [biz, svcs] = await Promise.all([
                    api.getBusinessById(id),
                    api.getBusinessServices(id),
                ]);
                setBusiness(biz);
                setServices(svcs);
            } catch (e) {
                console.error("Failed to load business", e);
            } finally {
                setLoading(false);
            }
        }
        loadData();
    }, [id]);

    // ---- Fetch slots when date/service changes (step 2) ----
    useEffect(() => {
        if (step !== 2 || !selectedServiceId || !selectedDate) return;
        async function fetchSlots() {
            setLoadingSlots(true);
            setSelectedSlot(null);
            try {
                const dateStr = format(selectedDate!, "yyyy-MM-dd");
                const result = await api.getAvailability(id, dateStr, selectedServiceId!);
                setSlots(result);
            } catch (e) {
                console.error("Failed to fetch slots", e);
                setSlots([]);
            } finally {
                setLoadingSlots(false);
            }
        }
        fetchSlots();
    }, [id, selectedDate, selectedServiceId, step]);

    // ---- Derived data ----
    const selectedService = services.find((s) => s.id === selectedServiceId) ?? null;
    const selectedCommune: ServedCommune | null =
        business?.served_communes.find(
            (sc) => sc.commune_id.toString() === selectedCommuneId
        ) ?? null;
    const travelFee =
        mode === "DOMICILE" && selectedCommune ? selectedCommune.travel_fee : 0;
    const total = (selectedService?.price_amount ?? 0) + travelFee;

    const showModeToggle =
        business && business.is_salon && business.is_home_service;

    // ---- Confirm handler ----
    const handleConfirm = async () => {
        if (!selectedSlot) return;
        setSubmitting(true);
        try {
            // Construct ISO start_at from selectedDate + selectedSlot.start
            const [hours, minutes] = selectedSlot.start.split(":").map(Number);
            const startAtDate = new Date(selectedDate!);
            startAtDate.setHours(hours, minutes, 0, 0);

            await api.createBooking(auth.getToken()!, {
                business_id: id,
                service_id: selectedServiceId!,
                start_at: startAtDate.toISOString(),
                booking_type: mode,
                commune_id:
                    mode === "DOMICILE" && selectedCommuneId
                        ? parseInt(selectedCommuneId)
                        : null,
            });
            toast.success("Réservation confirmée !", {
                description: "Vous allez recevoir un email de confirmation.",
            });
            router.push("/client/bookings");
        } catch (e: unknown) {
            const msg = e instanceof Error ? e.message : "Une erreur est survenue";
            toast.error("Échec de la réservation", { description: msg });
        } finally {
            setSubmitting(false);
        }
    };

    // ---- Loading state ----
    if (loading) {
        return (
            <div className="min-h-screen bg-white">
                <div className="container max-w-4xl py-10">
                    <div className="flex justify-center gap-4 mb-10">
                        {[1, 2, 3].map((i) => (
                            <Skeleton key={i} className="w-9 h-9 rounded-full" />
                        ))}
                    </div>
                    <div className="space-y-4">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <Skeleton key={i} className="h-20 w-full rounded-xl" />
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    if (!business) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center">
                <p className="text-gray-500">Établissement introuvable.</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white">
            <div className="container py-8">
                <div className="flex gap-8">
                    {/* ════ Main Column ════ */}
                    <div className="flex-1 max-w-2xl mx-auto lg:mx-0">
                        <Stepper currentStep={step} />

                        {/* ═══════════════════════════════════
                           STEP 1 — Service Selection
                           ═══════════════════════════════════ */}
                        {step === 1 && (
                            <div>
                                <h2 className="text-xl font-semibold text-gray-900 mb-6">
                                    Choisissez votre prestation
                                </h2>

                                {/* Service Cards */}
                                <div className="space-y-3 mb-8">
                                    {services.map((svc) => {
                                        const isSelected =
                                            selectedServiceId === svc.id;
                                        return (
                                            <button
                                                key={svc.id}
                                                onClick={() =>
                                                    setSelectedServiceId(svc.id)
                                                }
                                                className={`
                                                    w-full text-left rounded-xl border-2 p-4
                                                    flex items-center gap-4
                                                    transition-all duration-200
                                                    ${isSelected
                                                        ? "border-gray-900 bg-gray-50"
                                                        : "border-transparent bg-white hover:bg-gray-50"
                                                    }
                                                    shadow-sm
                                                `}
                                            >
                                                {/* Radio indicator */}
                                                <div
                                                    className={`
                                                        w-5 h-5 rounded-full border-2 shrink-0
                                                        flex items-center justify-center
                                                        ${isSelected
                                                            ? "border-gray-900"
                                                            : "border-gray-300"
                                                        }
                                                    `}
                                                >
                                                    {isSelected && (
                                                        <div className="w-2.5 h-2.5 rounded-full bg-gray-900" />
                                                    )}
                                                </div>
                                                {/* Info */}
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-medium text-gray-900">
                                                        {svc.name}
                                                    </p>
                                                    {svc.description && (
                                                        <p className="text-sm text-gray-500 mt-0.5 line-clamp-1">
                                                            {svc.description}
                                                        </p>
                                                    )}
                                                </div>
                                                {/* Duration */}
                                                <Badge
                                                    variant="secondary"
                                                    className="bg-gray-100 text-gray-600 text-xs border-0 shrink-0"
                                                >
                                                    {svc.duration_minutes} min
                                                </Badge>
                                                {/* Price */}
                                                <span className="font-semibold text-gray-900 whitespace-nowrap shrink-0">
                                                    {formatFCFA(svc.price_amount)}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>

                                {/* Mode toggle (if both salon + domicile) */}
                                {showModeToggle && (
                                    <div className="mb-6">
                                        <h3 className="text-sm font-medium text-gray-700 mb-3">
                                            Type de service
                                        </h3>
                                        <div className="flex gap-3">
                                            <button
                                                onClick={() => setMode("SALON")}
                                                className={`
                                                    flex-1 flex items-center justify-center gap-2
                                                    py-3 rounded-xl border-2 text-sm font-medium
                                                    transition-all duration-200
                                                    ${mode === "SALON"
                                                        ? "border-gray-900 bg-gray-900 text-white"
                                                        : "border-gray-200 text-gray-600 hover:bg-gray-50"
                                                    }
                                                `}
                                            >
                                                <Building2 className="w-4 h-4" />
                                                En salon
                                            </button>
                                            <button
                                                onClick={() => setMode("DOMICILE")}
                                                className={`
                                                    flex-1 flex items-center justify-center gap-2
                                                    py-3 rounded-xl border-2 text-sm font-medium
                                                    transition-all duration-200
                                                    ${mode === "DOMICILE"
                                                        ? "border-gray-900 bg-gray-900 text-white"
                                                        : "border-gray-200 text-gray-600 hover:bg-gray-50"
                                                    }
                                                `}
                                            >
                                                <Home className="w-4 h-4" />
                                                À domicile
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Domicile commune select */}
                                {mode === "DOMICILE" &&
                                    business.served_communes.length > 0 && (
                                        <div className="mb-6">
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Votre commune
                                            </label>
                                            <Select
                                                value={selectedCommuneId ?? ""}
                                                onValueChange={setSelectedCommuneId}
                                            >
                                                <SelectTrigger className="w-full">
                                                    <SelectValue placeholder="Choisir votre commune" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {business.served_communes.map(
                                                        (sc) => (
                                                            <SelectItem
                                                                key={sc.commune_id}
                                                                value={sc.commune_id.toString()}
                                                            >
                                                                {sc.commune_name}{" "}
                                                                {sc.travel_fee > 0
                                                                    ? `(+${formatFCFA(sc.travel_fee)})`
                                                                    : "(Gratuit)"}
                                                            </SelectItem>
                                                        )
                                                    )}
                                                </SelectContent>
                                            </Select>
                                            {selectedCommune && selectedCommune.travel_fee > 0 && (
                                                <p className="text-sm text-amber-600 mt-2 flex items-center gap-1">
                                                    <Info className="w-3.5 h-3.5" />
                                                    +{formatFCFA(selectedCommune.travel_fee)} frais de déplacement
                                                </p>
                                            )}
                                        </div>
                                    )}

                                {/* Continue */}
                                <Button
                                    className="w-full gap-2"
                                    size="lg"
                                    disabled={
                                        !selectedServiceId ||
                                        (mode === "DOMICILE" && !selectedCommuneId)
                                    }
                                    onClick={() => setStep(2)}
                                >
                                    Continuer
                                    <ChevronRight className="w-4 h-4" />
                                </Button>
                            </div>
                        )}

                        {/* ═══════════════════════════════════
                           STEP 2 — Date & Time
                           ═══════════════════════════════════ */}
                        {step === 2 && (
                            <div>
                                <h2 className="text-xl font-semibold text-gray-900 mb-6">
                                    Choisissez la date et l&apos;heure
                                </h2>

                                {/* Calendar */}
                                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 mb-6 inline-block">
                                    <Calendar
                                        mode="single"
                                        selected={selectedDate}
                                        onSelect={setSelectedDate}
                                        locale={fr}
                                        className="rounded-md border-0"
                                        disabled={(date) =>
                                            date < new Date(new Date().setHours(0, 0, 0, 0)) ||
                                            date > addDays(new Date(), 30)
                                        }
                                    />
                                </div>

                                {/* Slots */}
                                {selectedDate && (
                                    <div className="mb-8">
                                        <h3 className="text-sm font-medium text-gray-700 mb-3">
                                            Créneaux disponibles pour le{" "}
                                            <span className="font-semibold">
                                                {format(selectedDate, "EEEE d MMMM", {
                                                    locale: fr,
                                                })}
                                            </span>
                                        </h3>

                                        {loadingSlots ? (
                                            <div className="grid grid-cols-4 md:grid-cols-6 gap-2">
                                                {Array.from({ length: 8 }).map((_, i) => (
                                                    <Skeleton
                                                        key={i}
                                                        className="h-10 rounded-full"
                                                    />
                                                ))}
                                            </div>
                                        ) : slots.length > 0 ? (
                                            <div className="grid grid-cols-4 md:grid-cols-6 gap-2">
                                                {slots.map((slot, idx) => {
                                                    const isSelected =
                                                        selectedSlot?.start ===
                                                        slot.start;
                                                    return (
                                                        <button
                                                            key={idx}
                                                            disabled={!slot.available}
                                                            onClick={() =>
                                                                setSelectedSlot(slot)
                                                            }
                                                            className={`
                                                                py-2.5 rounded-full text-sm font-medium
                                                                transition-all duration-200
                                                                ${!slot.available
                                                                    ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                                                                    : isSelected
                                                                        ? "bg-gray-900 text-white"
                                                                        : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
                                                                }
                                                            `}
                                                        >
                                                            {slot.start}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <div className="text-center py-8 bg-gray-50 rounded-xl">
                                                <Clock className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                                                <p className="text-sm text-gray-500">
                                                    Aucun créneau disponible ce jour.
                                                    <br />
                                                    Essayez une autre date.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Navigation */}
                                <div className="flex gap-3">
                                    <Button
                                        variant="outline"
                                        className="gap-1"
                                        onClick={() => setStep(1)}
                                    >
                                        <ChevronLeft className="w-4 h-4" />
                                        Retour
                                    </Button>
                                    <Button
                                        className="flex-1 gap-2"
                                        disabled={!selectedSlot}
                                        onClick={() => setStep(3)}
                                    >
                                        Continuer
                                        <ChevronRight className="w-4 h-4" />
                                    </Button>
                                </div>
                            </div>
                        )}

                        {/* ═══════════════════════════════════
                           STEP 3 — Confirmation
                           ═══════════════════════════════════ */}
                        {step === 3 && selectedService && selectedSlot && (
                            <div>
                                <h2 className="text-xl font-semibold text-gray-900 mb-6">
                                    Confirmez votre réservation
                                </h2>

                                {/* Summary card */}
                                <Card className="bg-gray-50 border-0 mb-6">
                                    <CardContent className="p-6 space-y-4">
                                        {/* Business */}
                                        <div>
                                            <p className="font-semibold text-gray-900">
                                                {business.name}
                                            </p>
                                            <p className="text-sm text-gray-500 flex items-center gap-1 mt-0.5">
                                                <MapPin className="w-3.5 h-3.5" />
                                                {business.address_text || business.primary_commune}
                                            </p>
                                        </div>

                                        <div className="h-px bg-gray-200" />

                                        {/* Details */}
                                        <div className="space-y-3 text-sm">
                                            <div className="flex justify-between">
                                                <span className="text-gray-500">Service</span>
                                                <span className="font-medium text-gray-900">
                                                    {selectedService.name} ({selectedService.duration_minutes} min)
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-500">Date</span>
                                                <span className="font-medium text-gray-900">
                                                    {format(selectedDate!, "EEEE d MMMM yyyy", { locale: fr })}
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-500">Heure</span>
                                                <span className="font-medium text-gray-900">
                                                    {selectedSlot.start}
                                                    {" – "}
                                                    {selectedSlot.end}
                                                </span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-gray-500">Mode</span>
                                                <span className="font-medium text-gray-900">
                                                    {mode === "SALON"
                                                        ? "En salon"
                                                        : `À domicile — ${selectedCommune?.commune_name ?? ""}`}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="h-px bg-gray-200" />

                                        {/* Price breakdown */}
                                        <div className="space-y-2 text-sm">
                                            <div className="flex justify-between">
                                                <span className="text-gray-500">Prestation</span>
                                                <span>{formatFCFA(selectedService.price_amount)}</span>
                                            </div>
                                            {travelFee > 0 && (
                                                <div className="flex justify-between">
                                                    <span className="text-gray-500">
                                                        Frais de déplacement
                                                    </span>
                                                    <span>{formatFCFA(travelFee)}</span>
                                                </div>
                                            )}
                                            <div className="h-px bg-gray-200" />
                                            <div className="flex justify-between text-xl font-bold text-gray-900 pt-1">
                                                <span>Total</span>
                                                <span>{formatFCFA(total)}</span>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* Badges */}
                                <div className="flex flex-wrap gap-2 mb-4">
                                    <Badge className="bg-blue-50 text-blue-700 border-0 hover:bg-blue-50 gap-1">
                                        <CreditCard className="w-3 h-3" />
                                        Paiement sur place
                                    </Badge>
                                </div>

                                {/* Cancellation policy */}
                                <p className="text-sm text-gray-500 mb-6">
                                    Annulation gratuite jusqu&apos;à 24h avant le rendez-vous.
                                </p>

                                {/* Action buttons */}
                                <div className="space-y-3">
                                    <Button
                                        className="w-full py-6 text-lg font-semibold gap-2"
                                        size="lg"
                                        onClick={handleConfirm}
                                        disabled={submitting}
                                    >
                                        {submitting ? (
                                            <>
                                                <Loader2 className="w-5 h-5 animate-spin" />
                                                Confirmation en cours…
                                            </>
                                        ) : (
                                            "Confirmer mon rendez-vous"
                                        )}
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        className="w-full text-gray-500 gap-1"
                                        onClick={() => setStep(2)}
                                    >
                                        <ChevronLeft className="w-4 h-4" />
                                        Modifier
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* ════ Sidebar (Desktop) ════ */}
                    <SidebarRecap
                        business={business}
                        selectedService={selectedService}
                        travelFee={travelFee}
                    />
                </div>
            </div>
        </div>
    );
}

/* ═══════════════════════════════════════════════════════
   Page Export
   ═══════════════════════════════════════════════════════ */
export default function BookingPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = use(params);

    return (
        <Suspense
            fallback={
                <div className="min-h-screen bg-white flex items-center justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
                </div>
            }
        >
            <BookingContent id={id} />
        </Suspense>
    );
}
