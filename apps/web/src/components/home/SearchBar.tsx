"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { Commune, Category } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { MapPin, Scissors, Search } from "lucide-react";

export function SearchBar() {
    const router = useRouter();
    const [communes, setCommunes] = useState<Commune[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [communeId, setCommuneId] = useState<string>("");
    const [categoryId, setCategoryId] = useState<string>("");
    const [mode, setMode] = useState<"SALON" | "DOMICILE" | "">("");
    const [isFocused, setIsFocused] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadData() {
            try {
                const [c, cat] = await Promise.all([
                    api.getCommunes(),
                    api.getCategories(),
                ]);
                setCommunes(Array.isArray(c) ? c : []);
                setCategories(Array.isArray(cat) ? cat : []);
            } catch (err) {
                console.error("Failed to load search data", err);
            } finally {
                setLoading(false);
            }
        }
        loadData();
    }, []);

    const handleSearch = () => {
        const params = new URLSearchParams();
        if (communeId) params.set("commune_id", communeId);
        if (categoryId) params.set("category_id", categoryId);
        if (mode) params.set("mode", mode);
        router.push(`/search?${params.toString()}`);
    };

    return (
        <div
            className={`
        w-full max-w-3xl mx-auto
        bg-white rounded-2xl border border-gray-200
        shadow-lg p-3 md:p-4
        transition-all duration-300
        ${isFocused ? "shadow-xl scale-[1.01] border-gray-300" : ""}
      `}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
        >
            <div className="flex flex-col md:flex-row gap-3 md:gap-2 items-stretch md:items-center">
                {/* ---- Commune Select ---- */}
                <div className="flex-1 min-w-0">
                    <Select value={communeId} onValueChange={setCommuneId}>
                        <SelectTrigger className="w-full border-0 shadow-none bg-gray-50 hover:bg-gray-100 transition-colors h-12 rounded-xl px-4 text-sm">
                            <div className="flex items-center gap-2 text-left">
                                <MapPin className="h-4 w-4 text-gray-400 shrink-0" />
                                <SelectValue placeholder="Où ? (Commune)" />
                            </div>
                        </SelectTrigger>
                        <SelectContent>
                            {communes.map((c) => (
                                <SelectItem key={c.id} value={c.id.toString()}>
                                    {c.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {/* ---- Separator (desktop) ---- */}
                <div className="hidden md:block w-px h-8 bg-gray-200" />

                {/* ---- Category Select ---- */}
                <div className="flex-1 min-w-0">
                    <Select value={categoryId} onValueChange={setCategoryId}>
                        <SelectTrigger className="w-full border-0 shadow-none bg-gray-50 hover:bg-gray-100 transition-colors h-12 rounded-xl px-4 text-sm">
                            <div className="flex items-center gap-2 text-left">
                                <Scissors className="h-4 w-4 text-gray-400 shrink-0" />
                                <SelectValue placeholder="Quel service ?" />
                            </div>
                        </SelectTrigger>
                        <SelectContent>
                            {categories.map((cat) => (
                                <SelectItem key={cat.id} value={cat.id.toString()}>
                                    {cat.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                {/* ---- Separator (desktop) ---- */}
                <div className="hidden md:block w-px h-8 bg-gray-200" />

                {/* ---- Mode Toggle (Salon / Domicile) ---- */}
                <div className="flex bg-gray-50 rounded-xl p-1 shrink-0">
                    <button
                        type="button"
                        onClick={() => setMode(mode === "SALON" ? "" : "SALON")}
                        className={`
              px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200
              ${mode === "SALON"
                                ? "bg-gray-900 text-white shadow-sm"
                                : "text-gray-500 hover:text-gray-700"
                            }
            `}
                    >
                        Salon
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode(mode === "DOMICILE" ? "" : "DOMICILE")}
                        className={`
              px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200
              ${mode === "DOMICILE"
                                ? "bg-gray-900 text-white shadow-sm"
                                : "text-gray-500 hover:text-gray-700"
                            }
            `}
                    >
                        Domicile
                    </button>
                </div>

                {/* ---- Search Button ---- */}
                <Button
                    onClick={handleSearch}
                    className="h-12 px-6 bg-gray-900 hover:bg-gray-800 text-white rounded-xl font-medium shrink-0 transition-all duration-200"
                >
                    <Search className="h-4 w-4 mr-2" />
                    Rechercher
                </Button>
            </div>
        </div>
    );
}
