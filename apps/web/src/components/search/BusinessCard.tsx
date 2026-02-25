"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Building2, Home, Star } from "lucide-react";
import { BusinessCard as IBusinessCard } from "@/lib/types";
import { formatFCFA } from "@/lib/utils/currency";
import { HeartButton } from "@/components/ui/HeartButton";

interface SearchBusinessCardProps {
    business: IBusinessCard;
}

function StarRating({ rating }: { rating: number }) {
    return (
        <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((i) => (
                <Star
                    key={i}
                    className={`w-3 h-3 ${i <= Math.round(rating) ? "text-amber-400 fill-amber-400" : "text-gray-200 fill-gray-200"}`}
                />
            ))}
        </div>
    );
}

export function SearchBusinessCard({ business }: SearchBusinessCardProps) {
    const imageUrl =
        business.cover_image_url ||
        business.avatar_url ||
        "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=600&q=80";

    const hasRating = business.average_rating != null && (business.review_count ?? 0) > 0;

    return (
        <Link href={`/business/${business.id}`} className="block group">
            <Card className="overflow-hidden border-0 shadow-sm hover:shadow-md transition-all duration-200 hover:scale-[1.02] h-full flex flex-col cursor-pointer">
                {/* Cover Image — 16:9 ratio */}
                <div className="relative aspect-video overflow-hidden">
                    <img
                        src={imageUrl}
                        alt={business.name}
                        className="w-full h-full object-cover rounded-t-xl transition-transform duration-300 group-hover:scale-105"
                    />
                    {/* ─── Overlay: type badges (left) + Heart (right) ─── */}
                    <div className="absolute top-2.5 left-2.5 flex gap-1.5">
                        {business.is_salon && (
                            <Badge className="bg-white/90 backdrop-blur-sm text-gray-800 text-xs font-medium shadow-sm border-0 hover:bg-white/90">
                                <Building2 className="w-3 h-3 mr-1" />
                                Salon
                            </Badge>
                        )}
                        {business.is_home_service && (
                            <Badge className="bg-emerald-50/90 backdrop-blur-sm text-emerald-700 text-xs font-medium shadow-sm border-0 hover:bg-emerald-50/90">
                                <Home className="w-3 h-3 mr-1" />
                                Domicile
                            </Badge>
                        )}
                    </div>
                    {/* Heart button — top-right */}
                    <div className="absolute top-2.5 right-2.5">
                        <HeartButton businessId={business.id} size="sm" />
                    </div>
                </div>

                {/* Card Content */}
                <CardContent className="p-4 flex flex-col flex-1">
                    {/* Business Name */}
                    <h3 className="text-lg font-semibold text-gray-900 truncate mb-1">
                        {business.name}
                    </h3>

                    {/* Location */}
                    <div className="flex items-center gap-1 text-sm text-gray-500 mb-2">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{business.primary_commune}</span>
                    </div>

                    {/* Rating */}
                    {hasRating ? (
                        <div className="flex items-center gap-1.5 mb-3">
                            <StarRating rating={business.average_rating!} />
                            <span className="text-sm font-semibold text-gray-900">{business.average_rating!.toFixed(1)}</span>
                            <span className="text-xs text-gray-400">({business.review_count} avis)</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-1.5 mb-3">
                            <Badge className="bg-amber-50 text-amber-700 text-xs font-medium border-0 hover:bg-amber-50 px-2 py-0.5">
                                Nouveau
                            </Badge>
                            <span className="text-xs text-gray-400">sur Sefaizo</span>
                        </div>
                    )}

                    {/* Price — pushed to bottom */}
                    <div className="mt-auto pt-3 border-t border-gray-100">
                        <p className="text-sm font-medium text-gray-900">
                            À partir de{" "}
                            <span className="font-bold">
                                {formatFCFA(business.starting_price ?? 5000)}
                            </span>
                        </p>
                    </div>
                </CardContent>
            </Card>
        </Link>
    );
}
