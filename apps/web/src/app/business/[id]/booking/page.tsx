"use client";

import { useEffect, useState, use } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { auth } from "@/lib/auth";
import { BusinessDetail, Service, AvailabilitySlot } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Loader2, CheckCircle, MapPin, Calendar as CalendarIcon, Clock, ChevronLeft } from "lucide-react";
import { formatFCFA } from "@/lib/utils/currency"; // Assuming this exists or I'll use inline

export default function BookingPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const router = useRouter();
    const searchParams = useSearchParams();

    // State
    const [step, setStep] = useState(1);
    const [business, setBusiness] = useState<BusinessDetail | null>(null);
    const [services, setServices] = useState<Service[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    // Selection State
    const [selectedServiceId, setSelectedServiceId] = useState<string | null>(searchParams.get('serviceId'));
    const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
    const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
    const [loadingSlots, setLoadingSlots] = useState(false);
    const [selectedSlot, setSelectedSlot] = useState<AvailabilitySlot | null>(null);
    const [bookingType, setBookingType] = useState<'SALON' | 'DOMICILE'>('SALON');

    // Load Business & Services
    useEffect(() => {
        async function loadData() {
            try {
                const [biz, svcs] = await Promise.all([
                    api.getBusinessById(id),
                    api.getBusinessServices(id)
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

    // Fetch Availability when Date or Service changes
    useEffect(() => {
        if (!selectedServiceId || !selectedDate || !business) return;

        async function fetchSlots() {
            setLoadingSlots(true);
            try {
                const dateStr = format(selectedDate!, 'yyyy-MM-dd');
                const slots = await api.getAvailability(id, dateStr, selectedServiceId!);
                setSlots(slots);
            } catch (e) {
                console.error("Failed to fetch slots", e);
            } finally {
                setLoadingSlots(false);
            }
        }
        fetchSlots();
    }, [id, selectedDate, selectedServiceId, business]);

    // Handlers
    const handleServiceSelect = (serviceId: string) => {
        setSelectedServiceId(serviceId);
        setStep(2);
    };

    const handleSlotSelect = (slot: AvailabilitySlot) => {
        setSelectedSlot(slot);
        setStep(3);
    };

    const handleConfirm = async () => {
        if (!auth.isAuthenticated()) {
            // Redirect to Login with callback
            const currentPath = `/business/${id}/booking?serviceId=${selectedServiceId}`;
            router.push(`/login?redirect=${encodeURIComponent(currentPath)}`);
            return;
        }

        setSubmitting(true);
        try {
            await api.createBooking(auth.getToken()!, {
                business_id: id,
                service_id: selectedServiceId!,
                start_at: selectedSlot!.start_at,
                mode: bookingType,
                commune_id: null // TODO: Add commune selection for DOMICILE
            });
            alert("Réservation confirmée !");
            router.push("/"); // TODO: Redirect to My Bookings
        } catch (e: any) {
            alert(`Erreur: ${e.message}`);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading || !business) return <div className="flex h-screen items-center justify-center"><Loader2 className="animate-spin text-[#FF4785]" /></div>;

    const selectedService = services.find(s => s.id === selectedServiceId);

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            {/* Header */}
            <header className="bg-white border-b py-4 px-4 sticky top-0 z-10">
                <div className="container max-w-3xl flex items-center justify-between">
                    <Button variant="ghost" size="sm" onClick={() => step > 1 ? setStep(step - 1) : router.back()}>
                        <ChevronLeft className="w-5 h-5 mr-1" /> Retour
                    </Button>
                    <h1 className="font-bold text-lg">Réservation</h1>
                    <div className="w-16"></div> {/* Spacer */}
                </div>
            </header>

            <div className="flex-1 container max-w-3xl py-8 px-4">
                {/* Progress Bar */}
                <div className="flex justify-between mb-8 relative">
                    <div className="absolute top-1/2 left-0 w-full h-1 bg-gray-200 -z-10 -translate-y-1/2 rounded"></div>
                    {[1, 2, 3].map((s) => (
                        <div key={s} className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm transition-colors ${step >= s ? 'bg-[#0D1626] text-white' : 'bg-gray-200 text-gray-400'}`}>
                            {step > s ? <CheckCircle className="w-5 h-5" /> : s}
                        </div>
                    ))}
                </div>

                {/* STEP 1: SERVICE SELECTION */}
                {step === 1 && (
                    <div className="space-y-4">
                        <h2 className="text-xl font-bold text-gray-900 mb-4">Choisissez un service</h2>
                        {services.map(svc => (
                            <Card
                                key={svc.id}
                                className={`cursor-pointer hover:border-[#FF4785] transition-all ${selectedServiceId === svc.id ? 'border-[#FF4785] bg-[#FF4785]/5' : ''}`}
                                onClick={() => handleServiceSelect(svc.id)}
                            >
                                <CardContent className="p-4 flex justify-between items-center">
                                    <div>
                                        <h3 className="font-semibold text-gray-900">{svc.name}</h3>
                                        <p className="text-sm text-gray-500">{svc.duration_minutes} min</p>
                                    </div>
                                    <span className="font-bold text-[#0D1626]">{(svc.price_amount).toLocaleString('fr-FR')} FCFA</span>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}

                {/* STEP 2: DATE & SLOT */}
                {step === 2 && (
                    <div className="grid md:grid-cols-2 gap-8">
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 mb-4">Date</h2>
                            <div className="bg-white p-4 rounded-xl shadow-sm border inline-block">
                                <Calendar
                                    mode="single"
                                    selected={selectedDate}
                                    onSelect={setSelectedDate}
                                    locale={fr}
                                    className="rounded-md border-0"
                                    disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                                />
                            </div>
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 mb-4">Créneaux disponibles</h2>
                            {loadingSlots ? (
                                <div className="text-center py-10"><Loader2 className="animate-spin h-8 w-8 mx-auto text-gray-400" /></div>
                            ) : (
                                <div className="grid grid-cols-3 gap-3">
                                    {slots.filter(s => s.available).map((slot, idx) => (
                                        <Button
                                            key={idx}
                                            variant="outline"
                                            className="hover:bg-[#FF4785] hover:text-white border-gray-300"
                                            onClick={() => handleSlotSelect(slot)}
                                        >
                                            {format(new Date(slot.start_at), 'HH:mm')}
                                        </Button>
                                    ))}
                                    {slots.filter(s => s.available).length === 0 && (
                                        <p className="col-span-3 text-center text-gray-500 italic py-4">Aucun créneau disponible pour cette date.</p>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* STEP 3: CONFIRMATION */}
                {step === 3 && selectedService && selectedSlot && (
                    <div className="space-y-6">
                        <h2 className="text-xl font-bold text-gray-900">Récapitulatif</h2>

                        <Card>
                            <CardContent className="p-6 space-y-4">
                                <div className="flex items-start gap-4 pb-4 border-b">
                                    <div className="h-16 w-16 bg-gray-200 rounded-lg"></div> {/* Img Placeholder */}
                                    <div>
                                        <h3 className="font-bold text-lg">{business.name}</h3>
                                        <p className="text-gray-500 text-sm flex items-center"><MapPin className="w-3 h-3 mr-1" /> {business.address_text}</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4 py-2">
                                    <div>
                                        <p className="text-sm text-gray-500 mb-1">Service</p>
                                        <p className="font-medium">{selectedService.name}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500 mb-1">Prix</p>
                                        <p className="font-medium">{(selectedService.price_amount).toLocaleString('fr-FR')} FCFA</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500 mb-1">Date</p>
                                        <p className="font-medium flex items-center"><CalendarIcon className="w-4 h-4 mr-1 text-[#FF4785]" /> {format(selectedDate!, 'dd MMMM yyyy', { locale: fr })}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500 mb-1">Heure</p>
                                        <p className="font-medium flex items-center"><Clock className="w-4 h-4 mr-1 text-[#FF4785]" /> {format(new Date(selectedSlot.start_at), 'HH:mm')}</p>
                                    </div>
                                </div>

                                <div className="pt-4 border-t flex justify-between items-center">
                                    <span className="font-bold text-lg">Total à payer</span>
                                    <span className="font-bold text-xl text-[#FF4785]">{(selectedService.price_amount).toLocaleString('fr-FR')} FCFA</span>
                                </div>
                            </CardContent>
                        </Card>

                        <div className="flex gap-4 p-4 bg-yellow-50 text-yellow-800 rounded-lg text-sm">
                            <Clock className="w-5 h-5 flex-shrink-0" />
                            <p>Annulation gratuite jusqu'à 24h avant le rendez-vous. En confirmant, vous acceptez les conditions générales.</p>
                        </div>

                        <Button
                            className="w-full py-6 text-lg font-bold bg-[#0D1626] hover:bg-[#1a2c4d]"
                            onClick={handleConfirm}
                            disabled={submitting}
                        >
                            {submitting ? <Loader2 className="animate-spin mr-2" /> : "Confirmer le rendez-vous"}
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}
