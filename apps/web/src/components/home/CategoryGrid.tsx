"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Category } from "@/lib/types";

/* ---- Icon mapping by category icon_name ---- */
const categoryIcons: Record<string, string> = {
    woman: "👩",
    man: "💈",
    braid: "✨",
    treatment: "🧴",
    color: "🎨",
    style: "💇‍♀️",
    wig: "👸",
    nails: "💅",
    makeup: "💄",
    facial: "🧖‍♀️",
    massage: "💆",
    wax: "🪒",
    wedding: "💍",
};

function getCategoryIcon(iconName?: string): string {
    if (!iconName) return "✂️";
    return categoryIcons[iconName] || "✂️";
}

export function CategoryGrid() {
    const router = useRouter();
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function load() {
            try {
                const cats = await api.getCategories();
                setCategories(Array.isArray(cats) ? cats : []);
            } catch (err) {
                console.error("Failed to load categories", err);
            } finally {
                setLoading(false);
            }
        }
        load();
    }, []);

    if (loading) {
        return (
            <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {Array.from({ length: 6 }).map((_, i) => (
                    <div
                        key={i}
                        className="h-28 rounded-2xl bg-gray-100 animate-pulse"
                    />
                ))}
            </div>
        );
    }

    if (categories.length === 0) return null;

    return (
        <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 md:gap-4">
            {categories.map((cat) => (
                <button
                    key={cat.id}
                    onClick={() => router.push(`/search?category_id=${cat.id}`)}
                    className="
            group flex flex-col items-center justify-center
            gap-2.5 p-5 rounded-2xl
            bg-gray-50 hover:bg-gray-100
            border border-transparent hover:border-gray-200
            transition-all duration-200
            cursor-pointer
          "
                >
                    <span className="text-2xl md:text-3xl group-hover:scale-110 transition-transform duration-200">
                        {getCategoryIcon(cat.icon_name)}
                    </span>
                    <span className="text-xs md:text-sm font-medium text-gray-700 text-center leading-tight">
                        {cat.name}
                    </span>
                </button>
            ))}
        </div>
    );
}
