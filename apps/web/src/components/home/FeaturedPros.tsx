"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { BusinessCard as IBusinessCard } from "@/lib/types";
import { SearchBusinessCard } from "@/components/search/BusinessCard";

export function FeaturedPros() {
    const [businesses, setBusinesses] = useState<IBusinessCard[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function load() {
            try {
                // Fetch featured pros — default Cocody (commune_id=6)
                const result = await api.searchBusinesses({
                    commune_id: 6,
                    page: 1,
                });
                setBusinesses(result.data?.slice(0, 6) || []);
            } catch (err) {
                console.error("Failed to load featured pros", err);
            } finally {
                setLoading(false);
            }
        }
        load();
    }, []);

    if (loading) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {Array.from({ length: 3 }).map((_, i) => (
                    <div
                        key={i}
                        className="h-72 rounded-2xl bg-gray-100 animate-pulse"
                    />
                ))}
            </div>
        );
    }

    if (businesses.length === 0) return null;

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {businesses.map((biz) => (
                <SearchBusinessCard key={biz.id} business={biz} />
            ))}
        </div>
    );
}
