"use client";

import { Service } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatFCFA } from "@/lib/utils/currency";
import { Clock } from "lucide-react";
import { useRouter } from "next/navigation";

interface ServicesListProps {
    services: Service[];
    businessId: string;
}

export function ServicesList({ services, businessId }: ServicesListProps) {
    const router = useRouter();

    // Group services by category
    const servicesByCategory = services.reduce((acc, svc) => {
        const cat = svc.category || "Autres";
        if (!acc[cat]) acc[cat] = [];
        acc[cat].push(svc);
        return acc;
    }, {} as Record<string, Service[]>);

    if (Object.keys(servicesByCategory).length === 0) {
        return (
            <div className="text-center py-16">
                <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center mx-auto mb-4">
                    <Clock className="w-7 h-7 text-gray-300" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                    Aucun service disponible
                </h3>
                <p className="text-sm text-gray-500">
                    Ce professionnel n&apos;a pas encore ajouté de services.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {Object.entries(servicesByCategory).map(([category, catServices]) => (
                <div key={category}>
                    {/* Category Header */}
                    <h3 className="text-base font-semibold text-gray-900 mb-3 px-1">
                        {category}
                    </h3>

                    {/* Service Rows */}
                    <div className="bg-white rounded-xl border border-gray-100 divide-y divide-gray-100 overflow-hidden">
                        {catServices.map((svc) => (
                            <div
                                key={svc.id}
                                className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-gray-50/50 transition-colors"
                            >
                                {/* Left — Name + Description */}
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-medium text-gray-900 truncate">
                                        {svc.name}
                                    </h4>
                                    {svc.description && (
                                        <p className="text-sm text-gray-500 mt-0.5 line-clamp-1">
                                            {svc.description}
                                        </p>
                                    )}
                                </div>

                                {/* Center — Duration */}
                                <Badge
                                    variant="secondary"
                                    className="bg-gray-100 text-gray-600 text-xs font-normal border-0 shrink-0"
                                >
                                    {svc.duration_minutes} min
                                </Badge>

                                {/* Right — Price + Book */}
                                <div className="flex items-center gap-3 shrink-0">
                                    <span className="font-semibold text-gray-900 whitespace-nowrap">
                                        {formatFCFA(svc.price_amount)}
                                    </span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="text-xs rounded-full"
                                        onClick={() =>
                                            router.push(
                                                `/business/${businessId}/booking?serviceId=${svc.id}`
                                            )
                                        }
                                    >
                                        Réserver
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}
