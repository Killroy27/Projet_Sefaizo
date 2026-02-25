"use client";

import { BusinessDetail } from "@/lib/types";
import { formatFCFA } from "@/lib/utils/currency";
import { MapPin, Phone, Car, Info, Clock } from "lucide-react";

interface BusinessInfoProps {
    business: BusinessDetail;
}

export function BusinessInfo({ business }: BusinessInfoProps) {
    return (
        <div className="space-y-6">
            {/* Address — shown if is_salon */}
            {business.is_salon && business.address_text && (
                <Section
                    icon={<MapPin className="w-5 h-5 text-gray-400" />}
                    title="Adresse"
                >
                    <p className="text-gray-700">{business.address_text}</p>
                    {business.primary_commune && (
                        <p className="text-sm text-gray-500 mt-0.5">
                            {business.primary_commune}
                        </p>
                    )}
                </Section>
            )}

            {/* Phone */}
            {business.phone && (
                <Section
                    icon={<Phone className="w-5 h-5 text-gray-400" />}
                    title="Téléphone"
                >
                    <a
                        href={`tel:${business.phone}`}
                        className="text-gray-900 font-medium hover:underline"
                    >
                        {business.phone}
                    </a>
                </Section>
            )}

            {/* Served Communes — shown if is_home_service */}
            {business.is_home_service && business.served_communes.length > 0 && (
                <Section
                    icon={<Car className="w-5 h-5 text-gray-400" />}
                    title="Service à domicile"
                >
                    <div className="space-y-2.5">
                        {business.served_communes.map((sc) => (
                            <div
                                key={sc.commune_id}
                                className="flex items-center justify-between text-sm"
                            >
                                <div className="flex items-center gap-2">
                                    <Car className="w-4 h-4 text-gray-300" />
                                    <span className="text-gray-700">{sc.commune_name}</span>
                                </div>
                                <span className="font-medium text-gray-900">
                                    {sc.travel_fee === 0
                                        ? "Gratuit"
                                        : `+${formatFCFA(sc.travel_fee)}`}
                                </span>
                            </div>
                        ))}
                    </div>
                </Section>
            )}

            {/* Cancellation Policy */}
            <div className="rounded-xl bg-blue-50 border border-blue-100 p-4 flex gap-3">
                <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                <div>
                    <h4 className="text-sm font-semibold text-blue-900 mb-0.5">
                        Politique d&apos;annulation
                    </h4>
                    <p className="text-sm text-blue-700">
                        Annulation gratuite jusqu&apos;à 24h avant le rendez-vous.
                    </p>
                </div>
            </div>

            {/* Opening Hours (static for now) */}
            <Section
                icon={<Clock className="w-5 h-5 text-gray-400" />}
                title="Horaires d'ouverture"
            >
                <div className="space-y-2 text-sm">
                    {[
                        { day: "Lundi – Vendredi", hours: "09:00 – 18:00" },
                        { day: "Samedi", hours: "09:00 – 18:00" },
                        { day: "Dimanche", hours: "Fermé", closed: true },
                    ].map((row) => (
                        <div key={row.day} className="flex justify-between">
                            <span className="text-gray-500">{row.day}</span>
                            <span
                                className={
                                    row.closed
                                        ? "text-red-500 font-medium"
                                        : "text-gray-900 font-medium"
                                }
                            >
                                {row.hours}
                            </span>
                        </div>
                    ))}
                </div>
            </Section>
        </div>
    );
}

/* ———————————————————————————————— */
/* Reusable section wrapper         */
/* ———————————————————————————————— */
function Section({
    icon,
    title,
    children,
}: {
    icon: React.ReactNode;
    title: string;
    children: React.ReactNode;
}) {
    return (
        <div className="bg-white rounded-xl border border-gray-100 p-5">
            <div className="flex items-center gap-2 mb-3">
                {icon}
                <h3 className="font-semibold text-gray-900">{title}</h3>
            </div>
            {children}
        </div>
    );
}
