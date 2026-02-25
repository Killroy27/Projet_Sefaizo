"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { BusinessDetail, Service } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { ServicesList } from "@/components/business/ServicesList";
import { BusinessInfo } from "@/components/business/BusinessInfo";
import { MapPin, Building2, Home, CalendarCheck } from "lucide-react";

export default function BusinessPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = use(params);
    const router = useRouter();

    const [business, setBusiness] = useState<BusinessDetail | null>(null);
    const [services, setServices] = useState<Service[]>([]);
    const [loading, setLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);

    useEffect(() => {
        async function loadData() {
            try {
                const [biz, svcs] = await Promise.all([
                    api.getBusinessById(id),
                    api.getBusinessServices(id),
                ]);
                setBusiness(biz);
                setServices(svcs);
            } catch (error) {
                console.error("Failed to load business", error);
                setNotFound(true);
            } finally {
                setLoading(false);
            }
        }
        if (id) loadData();
    }, [id]);

    // ——————————————————————————————————————
    // Loading skeleton
    // ——————————————————————————————————————
    if (loading) {
        return (
            <div className="min-h-screen bg-white">
                {/* Cover skeleton */}
                <Skeleton className="w-full h-48 md:h-64 rounded-none" />
                <div className="container">
                    {/* Profile skeleton */}
                    <div className="flex items-end gap-4 -mt-12 mb-6">
                        <Skeleton className="w-24 h-24 rounded-full shrink-0" />
                        <div className="space-y-2 pb-2">
                            <Skeleton className="h-7 w-56" />
                            <Skeleton className="h-4 w-36" />
                        </div>
                    </div>
                    {/* Tabs skeleton */}
                    <div className="flex gap-6 mb-6 border-b">
                        <Skeleton className="h-9 w-24" />
                        <Skeleton className="h-9 w-20" />
                    </div>
                    {/* Services skeleton */}
                    <div className="space-y-3">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <Skeleton key={i} className="h-16 w-full rounded-xl" />
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    // ——————————————————————————————————————
    // 404 state
    // ——————————————————————————————————————
    if (notFound || !business) {
        return (
            <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4">
                <div className="text-6xl font-bold text-gray-200 mb-4">404</div>
                <h1 className="text-xl font-semibold text-gray-900 mb-2">
                    Professionnel introuvable
                </h1>
                <p className="text-gray-500 text-center max-w-sm mb-6">
                    Ce professionnel n&apos;existe pas ou a été retiré de la plateforme.
                </p>
                <Button variant="outline" onClick={() => router.push("/search")}>
                    Retour à la recherche
                </Button>
            </div>
        );
    }

    // ——————————————————————————————————————
    // Cover image
    // ——————————————————————————————————————
    const coverImage =
        business.cover_image_url ||
        "https://images.unsplash.com/photo-1600948836101-f9ffda59d250?auto=format&fit=crop&w=1200&q=80";

    const avatarImage =
        business.avatar_url ||
        "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=200&q=80";

    return (
        <div className="min-h-screen bg-white pb-24 md:pb-8">
            {/* ═══════════════════════════════════════
                Cover Image
               ═══════════════════════════════════════ */}
            <div className="relative w-full h-48 md:h-64 bg-gray-200">
                <img
                    src={coverImage}
                    alt={`${business.name} cover`}
                    className="w-full h-full object-cover"
                />
            </div>

            {/* ═══════════════════════════════════════
                Profile Section — overlaps cover
               ═══════════════════════════════════════ */}
            <div className="container">
                <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 -mt-12 mb-6">
                    {/* Left: Avatar + Info */}
                    <div className="flex items-end gap-4">
                        {/* Avatar */}
                        <div className="w-24 h-24 rounded-full border-4 border-white shadow-lg overflow-hidden shrink-0 bg-white">
                            <img
                                src={avatarImage}
                                alt={business.name}
                                className="w-full h-full object-cover"
                            />
                        </div>
                        <div className="pb-1">
                            <h1 className="text-2xl font-bold text-gray-900">
                                {business.name}
                            </h1>
                            <div className="flex items-center gap-1 text-gray-500 text-sm mt-0.5">
                                <MapPin className="w-3.5 h-3.5" />
                                <span>
                                    {business.address_text
                                        ? `${business.address_text}, `
                                        : ""}
                                    {business.primary_commune}
                                </span>
                            </div>
                            {/* Badges */}
                            <div className="flex gap-1.5 mt-2">
                                {business.is_salon && (
                                    <Badge className="bg-gray-100 text-gray-700 text-xs font-medium border-0 hover:bg-gray-100">
                                        <Building2 className="w-3 h-3 mr-1" />
                                        Salon
                                    </Badge>
                                )}
                                {business.is_home_service && (
                                    <Badge className="bg-emerald-50 text-emerald-700 text-xs font-medium border-0 hover:bg-emerald-50">
                                        <Home className="w-3 h-3 mr-1" />
                                        Domicile
                                    </Badge>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right: Desktop Booking CTA */}
                    <div className="hidden md:block">
                        <Button
                            size="lg"
                            className="gap-2 rounded-full px-8"
                            onClick={() => router.push(`/business/${id}/booking`)}
                        >
                            <CalendarCheck className="w-4 h-4" />
                            Réserver
                        </Button>
                    </div>
                </div>

                {/* ═══════════════════════════════════════
                    Tabs — Fresha underline style
                   ═══════════════════════════════════════ */}
                <Tabs defaultValue="services" className="w-full">
                    <TabsList
                        variant="line"
                        className="w-full justify-start border-b border-gray-200 mb-6"
                    >
                        <TabsTrigger value="services" className="text-base py-2.5 px-1">
                            Services
                        </TabsTrigger>
                        <TabsTrigger value="infos" className="text-base py-2.5 px-1">
                            Infos
                        </TabsTrigger>
                    </TabsList>

                    {/* Tab: Services */}
                    <TabsContent value="services">
                        <ServicesList services={services} businessId={id} />
                    </TabsContent>

                    {/* Tab: Infos */}
                    <TabsContent value="infos">
                        <BusinessInfo business={business} />
                    </TabsContent>
                </Tabs>
            </div>

            {/* ═══════════════════════════════════════
                Mobile Fixed Booking CTA
               ═══════════════════════════════════════ */}
            <div className="fixed bottom-0 inset-x-0 z-40 p-3 bg-white/80 backdrop-blur-lg border-t border-gray-100 md:hidden">
                <Button
                    className="w-full gap-2 rounded-full"
                    size="lg"
                    onClick={() => router.push(`/business/${id}/booking`)}
                >
                    <CalendarCheck className="w-4 h-4" />
                    Réserver
                </Button>
            </div>
        </div>
    );
}
