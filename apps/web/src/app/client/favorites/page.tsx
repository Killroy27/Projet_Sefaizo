"use client";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
import { auth } from "@/lib/auth";
import { BusinessCard } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { HeartButton } from "@/components/ui/HeartButton";
import { Star, MapPin, Building2, Home, Heart, Search } from "lucide-react";
import Link from "next/link";
import { formatFCFA } from "@/lib/utils/currency";

/* ─── Mini card for favorites grid ─── */
function FavoriteCard({
    business,
    onRemoved,
}: {
    business: BusinessCard;
    onRemoved: () => void;
}) {
    const image =
        business.cover_image_url ||
        business.avatar_url ||
        "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=600&q=80";

    const hasRating = business.average_rating != null && (business.review_count ?? 0) > 0;

    return (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col">
            {/* Image */}
            <Link href={`/business/${business.id}`} className="block relative">
                <div className="aspect-video overflow-hidden relative">
                    <img
                        src={image}
                        alt={business.name}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                    {/* Heart button overlay */}
                    <div className="absolute top-2.5 right-2.5">
                        <HeartButton
                            businessId={business.id}
                            initialFavorited
                            size="sm"
                            onToggled={(fav) => { if (!fav) onRemoved(); }}
                        />
                    </div>
                    {/* Type badges */}
                    <div className="absolute top-2.5 left-2.5 flex gap-1.5">
                        {business.is_salon && (
                            <Badge className="bg-white/90 text-gray-800 text-xs font-medium shadow-sm border-0 hover:bg-white/90">
                                <Building2 className="w-3 h-3 mr-1" /> Salon
                            </Badge>
                        )}
                        {business.is_home_service && (
                            <Badge className="bg-emerald-50/90 text-emerald-700 text-xs font-medium shadow-sm border-0 hover:bg-emerald-50/90">
                                <Home className="w-3 h-3 mr-1" /> Domicile
                            </Badge>
                        )}
                    </div>
                </div>
            </Link>

            {/* Content */}
            <div className="p-4 flex flex-col flex-1">
                <Link href={`/business/${business.id}`}>
                    <h3 className="font-semibold text-gray-900 truncate hover:text-gray-700 transition-colors">
                        {business.name}
                    </h3>
                </Link>

                <div className="flex items-center gap-1 text-sm text-gray-500 mt-1">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{business.primary_commune}</span>
                </div>

                {hasRating ? (
                    <div className="flex items-center gap-1.5 mt-2">
                        <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                        <span className="text-sm font-semibold text-gray-900">
                            {business.average_rating!.toFixed(1)}
                        </span>
                        <span className="text-xs text-gray-400">({business.review_count} avis)</span>
                    </div>
                ) : (
                    <div className="mt-2">
                        <Badge className="bg-amber-50 text-amber-700 text-xs border-0 hover:bg-amber-50">Nouveau</Badge>
                    </div>
                )}

                <div className="mt-auto pt-3 border-t border-gray-100 flex items-center justify-between">
                    <p className="text-sm font-medium text-gray-900">
                        À partir de{" "}
                        <span className="font-bold">{formatFCFA(business.starting_price ?? 5000)}</span>
                    </p>
                    <Link href={`/business/${business.id}`}>
                        <Button size="sm" variant="outline" className="text-xs rounded-full h-7">
                            Réserver
                        </Button>
                    </Link>
                </div>
            </div>
        </div>
    );
}

/* ─── Skeleton grid ─── */
function FavoritesSkeleton() {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                    <Skeleton className="w-full aspect-video rounded-none" />
                    <div className="p-4 space-y-2">
                        <Skeleton className="h-5 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-4 w-1/3" />
                    </div>
                </div>
            ))}
        </div>
    );
}

/* ─── Empty state ─── */
function EmptyFavorites() {
    return (
        <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
            <div className="w-20 h-20 rounded-full bg-red-50 flex items-center justify-center mb-5">
                <Heart className="w-9 h-9 text-red-200" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Aucun favori pour l&apos;instant</h2>
            <p className="text-gray-500 max-w-sm mb-6">
                Vous n&apos;avez pas encore de favoris. Explorez les pros et ajoutez vos établissements préférés !
            </p>
            <Link href="/search">
                <Button className="gap-2 rounded-full">
                    <Search className="w-4 h-4" />
                    Explorer les pros
                </Button>
            </Link>
        </div>
    );
}

/* ─── Page ─── */
export default function FavoritesPage() {
    const [favorites, setFavorites] = useState<BusinessCard[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchFavorites = useCallback(async () => {
        const token = auth.getToken();
        if (!token) return;
        try {
            const data = await api.getFavorites(token);
            setFavorites(data);
        } catch (e) {
            console.error("Failed to load favorites", e);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchFavorites(); }, [fetchFavorites]);

    const handleRemoved = (id: string) => {
        setFavorites((prev) => prev.filter((b) => b.id !== id));
    };

    return (
        <div>
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
                <div className="w-9 h-9 rounded-xl bg-red-50 flex items-center justify-center shrink-0">
                    <Heart className="w-5 h-5 text-red-500 fill-red-100" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Mes favoris</h1>
                    {!loading && favorites.length > 0 && (
                        <p className="text-sm text-gray-500">{favorites.length} établissement{favorites.length > 1 ? "s" : ""}</p>
                    )}
                </div>
            </div>

            {loading ? (
                <FavoritesSkeleton />
            ) : favorites.length === 0 ? (
                <EmptyFavorites />
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {favorites.map((biz) => (
                        <FavoriteCard
                            key={biz.id}
                            business={biz}
                            onRemoved={() => handleRemoved(biz.id)}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
