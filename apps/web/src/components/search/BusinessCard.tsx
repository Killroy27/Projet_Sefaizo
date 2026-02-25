"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Building2, Home, Star } from "lucide-react";
import { BusinessCard as IBusinessCard } from "@/lib/types";
import { formatFCFA } from "@/lib/utils/currency";

interface SearchBusinessCardProps {
    business: IBusinessCard;
}

export function SearchBusinessCard({ business }: SearchBusinessCardProps) {
    const imageUrl =
        business.cover_image_url ||
        business.avatar_url ||
        "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=600&q=80";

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
                    {/* Badges overlay */}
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
                </div>

                {/* Card Content */}
                <CardContent className="p-4 flex flex-col flex-1">
                    {/* Business Name */}
                    <h3 className="text-lg font-semibold text-gray-900 truncate mb-1">
                        {business.name}
                    </h3>

                    {/* Location */}
                    <div className="flex items-center gap-1 text-sm text-gray-500 mb-3">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{business.primary_commune}</span>
                    </div>

                    {/* Rating */}
                    <div className="flex items-center gap-1 mb-3">
                        <Star className="h-4 w-4 text-amber-400 fill-amber-400" />
                        <span className="font-semibold text-sm text-gray-900">Nouveau</span>
                        <span className="text-xs text-gray-400 ml-0.5">sur Sefaizo</span>
                    </div>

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
