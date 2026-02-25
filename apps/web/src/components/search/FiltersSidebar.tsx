"use client";

import { Commune, Category } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Building2, Home, LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";

interface FiltersSidebarProps {
    communes: Commune[];
    categories: Category[];
    selectedCommune: string | null;
    selectedCategory: string | null;
    selectedMode: "SALON" | "DOMICILE" | null;
    onCommuneChange: (value: string | null) => void;
    onCategoryChange: (value: string | null) => void;
    onModeChange: (value: "SALON" | "DOMICILE" | null) => void;
    onApply: () => void;
    onReset: () => void;
    className?: string;
}

export function FiltersSidebar({
    communes,
    categories,
    selectedCommune,
    selectedCategory,
    selectedMode,
    onCommuneChange,
    onCategoryChange,
    onModeChange,
    onApply,
    onReset,
    className,
}: FiltersSidebarProps) {
    return (
        <div className={cn("bg-white rounded-xl border border-gray-100 shadow-sm p-5", className)}>
            <h3 className="text-lg font-semibold text-gray-900 mb-5">Filtres</h3>

            {/* Commune Select */}
            <div className="mb-5">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Commune
                </label>
                <Select
                    value={selectedCommune ?? "all"}
                    onValueChange={(v) => onCommuneChange(v === "all" ? null : v)}
                >
                    <SelectTrigger className="w-full">
                        <SelectValue placeholder="Toutes les communes" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Toutes les communes</SelectItem>
                        {communes.map((c) => (
                            <SelectItem key={c.id} value={c.id.toString()}>
                                {c.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* Category Select */}
            <div className="mb-5">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Catégorie
                </label>
                <Select
                    value={selectedCategory ?? "all"}
                    onValueChange={(v) => onCategoryChange(v === "all" ? null : v)}
                >
                    <SelectTrigger className="w-full">
                        <SelectValue placeholder="Toutes les catégories" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Toutes les catégories</SelectItem>
                        {categories.map((cat) => (
                            <SelectItem key={cat.id} value={cat.id.toString()}>
                                {cat.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* Mode Radio Group */}
            <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                    Type de service
                </label>
                <div className="space-y-2">
                    {[
                        { value: null, label: "Tous", icon: LayoutGrid },
                        { value: "SALON" as const, label: "En salon", icon: Building2 },
                        { value: "DOMICILE" as const, label: "À domicile", icon: Home },
                    ].map((option) => {
                        const isActive = selectedMode === option.value;
                        const Icon = option.icon;
                        return (
                            <button
                                key={option.label}
                                onClick={() => onModeChange(option.value)}
                                className={cn(
                                    "flex items-center gap-2.5 w-full rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                                    isActive
                                        ? "bg-gray-900 text-white shadow-sm"
                                        : "bg-gray-50 text-gray-700 hover:bg-gray-100"
                                )}
                            >
                                <Icon className="w-4 h-4" />
                                {option.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-2 border-t border-gray-100">
                <Button onClick={onApply} className="w-full">
                    Appliquer
                </Button>
                <Button variant="ghost" onClick={onReset} className="w-full text-sm text-gray-500">
                    Réinitialiser
                </Button>
            </div>
        </div>
    );
}
