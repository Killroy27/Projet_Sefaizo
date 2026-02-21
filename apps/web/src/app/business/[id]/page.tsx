"use client";

import { useEffect, useState, use } from "react";
import { api } from "@/lib/api";
import { BusinessDetail, Service } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { formatFCFA } from "@/lib/utils/currency";
import { MapPin, Star, Clock, Store, Home, Share2, Heart } from "lucide-react";

import { useRouter } from "next/navigation";

export default function BusinessPage({ params }: { params: Promise<{ id: string }> }) {
    // Unpack params
    const { id } = use(params);
    const router = useRouter();

    const [business, setBusiness] = useState<BusinessDetail | null>(null);
    const [services, setServices] = useState<Service[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadData() {
            try {
                const [biz, svcs] = await Promise.all([
                    api.getBusinessById(id),
                    api.getBusinessServices(id)
                ]);
                setBusiness(biz);
                setServices(svcs);
            } catch (error) {
                console.error("Failed to load business", error);
            } finally {
                setLoading(false);
            }
        }
        if (id) loadData();
    }, [id]);

    if (loading) {
        return <div className="container py-10 space-y-4">
            <Skeleton className="h-64 w-full rounded-2xl" />
            <div className="flex justify-between">
                <div className="space-y-2">
                    <Skeleton className="h-8 w-64" />
                    <Skeleton className="h-4 w-48" />
                </div>
            </div>
        </div>;
    }

    if (!business) return <div className="container py-20 text-center">Business not found</div>;

    // Group Services by Category
    const servicesByCategory = services.reduce((acc, svc) => {
        if (!acc[svc.category]) acc[svc.category] = [];
        acc[svc.category].push(svc);
        return acc;
    }, {} as Record<string, Service[]>);

    return (
        <div className="min-h-screen bg-gray-50 pb-20">
            {/* Hero Banner */}
            <div className="relative h-64 md:h-80 bg-gray-900">
                <img
                    src={business.cover_image_url || "https://images.unsplash.com/photo-1600948836101-f9ffda59d250?auto=format&fit=crop&w=1200&q=80"}
                    alt="Cover"
                    className="w-full h-full object-cover opacity-60"
                />
                <div className="absolute bottom-0 left-0 w-full p-6 bg-gradient-to-t from-black/80 to-transparent text-white">
                    <div className="container flex flex-col md:flex-row md:items-end justify-between gap-4">
                        <div>
                            <div className="flex gap-2 mb-2">
                                {business.is_salon && <Badge variant="secondary" className="bg-white/20 hover:bg-white/30 text-white border-0"><Store className="w-3 h-3 mr-1" /> Salon</Badge>}
                                {business.is_home_service && <Badge variant="secondary" className="bg-blue-500/80 hover:bg-blue-500 text-white border-0"><Home className="w-3 h-3 mr-1" /> Domicile</Badge>}
                            </div>
                            <h1 className="text-3xl md:text-4xl font-bold mb-2">{business.name}</h1>
                            <div className="flex items-center text-gray-200 text-sm md:text-base">
                                <MapPin className="w-4 h-4 mr-1" /> {business.address_text}, {business.primary_commune}
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <Button variant="outline" size="icon" className="rounded-full bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white">
                                <Share2 className="w-5 h-5" />
                            </Button>
                            <Button variant="outline" size="icon" className="rounded-full bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white">
                                <Heart className="w-5 h-5" />
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="container mt-8 grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Main Content: Tabs */}
                <div className="md:col-span-2">
                    <Tabs defaultValue="services" className="w-full">
                        <TabsList className="w-full justify-start bg-white p-1 h-auto rounded-xl shadow-sm mb-6">
                            <TabsTrigger value="services" className="flex-1 md:flex-none text-base py-3">Services</TabsTrigger>
                            <TabsTrigger value="reviews" className="flex-1 md:flex-none text-base py-3">Avis (0)</TabsTrigger>
                            <TabsTrigger value="infos" className="flex-1 md:flex-none text-base py-3">Infos</TabsTrigger>
                        </TabsList>

                        <TabsContent value="services" className="space-y-8">
                            {Object.entries(servicesByCategory).length === 0 ? (
                                <div className="text-center py-10 bg-white rounded-xl">Aucun service disponible.</div>
                            ) : (
                                Object.entries(servicesByCategory).map(([category, catServices]) => (
                                    <div key={category} className="bg-white rounded-xl shadow-sm overflow-hidden">
                                        <div className="bg-gray-50 px-6 py-4 border-b">
                                            <h3 className="font-bold text-lg text-gray-800">{category}</h3>
                                        </div>
                                        <div className="divide-y">
                                            {catServices.map(svc => (
                                                <div key={svc.id} className="p-6 flex justify-between items-center hover:bg-gray-50 transition-colors">
                                                    <div>
                                                        <h4 className="font-semibold text-gray-900">{svc.name}</h4>
                                                        <p className="text-sm text-gray-500 mb-1">{svc.duration_minutes} min</p>
                                                        {svc.description && <p className="text-sm text-gray-400">{svc.description}</p>}
                                                    </div>
                                                    <div className="flex flex-col items-end gap-2">
                                                        <span className="font-bold text-lg text-[#0D1626]">{formatFCFA(svc.price_amount)}</span>
                                                        <Button
                                                            size="sm"
                                                            className="rounded-full bg-[#FF4785] hover:bg-[#E03572]"
                                                            onClick={() => router.push(`/business/${id}/booking?serviceId=${svc.id}`)}
                                                        >
                                                            Réserver
                                                        </Button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))
                            )}
                        </TabsContent>

                        <TabsContent value="reviews">
                            <div className="bg-white p-8 rounded-xl text-center shadow-sm">
                                <Star className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                                <h3 className="text-lg font-semibold text-gray-900">Aucun avis pour le moment</h3>
                                <p className="text-gray-500">Soyez le premier à donner votre avis sur ce professionnel.</p>
                            </div>
                        </TabsContent>

                        <TabsContent value="infos" className="bg-white p-6 rounded-xl shadow-sm space-y-6">
                            <div>
                                <h3 className="font-semibold text-lg mb-2">À propos</h3>
                                <p className="text-gray-600 leading-relaxed">
                                    {business.description || "Aucune description disponible."}
                                </p>
                            </div>

                            {business.served_communes.length > 0 && (
                                <div>
                                    <h3 className="font-semibold text-lg mb-2">Zones desservies (Domicile)</h3>
                                    <div className="flex flex-wrap gap-2">
                                        {business.served_communes.map(sc => (
                                            <Badge key={sc.commune_id} variant="outline" className="text-sm py-1">
                                                {sc.commune_name} (+{formatFCFA(sc.travel_fee)})
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </TabsContent>
                    </Tabs>
                </div>

                {/* Sidebar Info (Desktop) */}
                <div className="hidden md:block space-y-6">
                    <div className="bg-white p-6 rounded-xl shadow-sm sticky top-24">
                        <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                            <Clock className="w-5 h-5 mr-2 text-gray-400" /> Horaires d'ouverture
                        </h3>
                        <div className="space-y-3 text-sm">
                            {/* Static hours for now, dynamic later */}
                            <div className="flex justify-between">
                                <span className="text-gray-500">Lundi - Vendredi</span>
                                <span className="font-medium">09:00 - 18:00</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">Samedi</span>
                                <span className="font-medium">09:00 - 18:00</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">Dimanche</span>
                                <span className="text-red-500 font-medium">Fermé</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
