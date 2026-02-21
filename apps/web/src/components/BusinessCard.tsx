"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { formatFCFA } from "@/lib/utils/currency";
import { Star, MapPin, Store, Home } from "lucide-react";
import { BusinessCard as IBusinessCard } from "@/lib/types";

interface BusinessCardProps {
    business: IBusinessCard;
}

export function BusinessCard({ business }: BusinessCardProps) {
    return (
        <Link href={`/business/${business.id}`}>
            <Card className="overflow-hidden hover:shadow-lg transition-shadow h-full flex flex-col cursor-pointer border-none shadow-sm">
                <div className="h-48 bg-gray-200 relative shrink-0">
                    <img
                        src={business.avatar_url || "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=400&q=80"}
                        alt={business.name}
                        className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 left-2 flex gap-1">
                        {business.is_salon && (
                            <Badge variant="secondary" className="bg-white/90 backdrop-blur text-xs font-semibold shadow-sm">
                                <Store className="w-3 h-3 mr-1" /> Salon
                            </Badge>
                        )}
                        {business.is_home_service && (
                            <Badge variant="secondary" className="bg-white/90 backdrop-blur text-xs font-semibold shadow-sm text-blue-600">
                                <Home className="w-3 h-3 mr-1" /> Domicile
                            </Badge>
                        )}
                    </div>
                </div>
                <CardContent className="p-4 flex flex-col flex-1">
                    <h3 className="font-bold text-lg mb-1 truncate">{business.name}</h3>
                    <div className="flex items-center text-sm text-muted-foreground mb-3">
                        <MapPin className="w-3.5 h-3.5 mr-1" />
                        {business.primary_commune}
                    </div>

                    <div className="flex items-center space-x-1 mb-4">
                        <Star className="h-4 w-4 text-[#FF4785] fill-[#FF4785]" />
                        <span className="font-bold text-sm">New</span>
                        <span className="text-gray-400 text-xs">(Nouveau sur Sefaizo)</span>
                    </div>

                    <div className="mt-auto pt-3 border-t flex justify-between items-center text-sm">
                        <span className="text-gray-500">Service dès</span>
                        <span className="font-bold text-[#0D1626]">{formatFCFA(business.starting_price || 5000)}</span>
                    </div>
                </CardContent>
            </Card>
        </Link>
    );
}
