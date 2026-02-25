"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";
import { FiltersSidebar } from "./FiltersSidebar";
import { Commune, Category } from "@/lib/types";

interface MobileFiltersSheetProps {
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
}

export function MobileFiltersSheet({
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
}: MobileFiltersSheetProps) {
    const [open, setOpen] = useState(false);

    const handleApply = () => {
        onApply();
        setOpen(false);
    };

    const handleReset = () => {
        onReset();
        setOpen(false);
    };

    return (
        <>
            {/* Sticky bottom button — mobile only */}
            <div className="fixed bottom-0 inset-x-0 z-40 p-3 bg-white/80 backdrop-blur-lg border-t border-gray-100 md:hidden">
                <Sheet open={open} onOpenChange={setOpen}>
                    <SheetTrigger asChild>
                        <Button
                            variant="outline"
                            className="w-full gap-2 shadow-sm font-medium"
                        >
                            <SlidersHorizontal className="w-4 h-4" />
                            Filtres
                        </Button>
                    </SheetTrigger>
                    <SheetContent side="bottom" className="rounded-t-2xl max-h-[85vh] overflow-y-auto">
                        <SheetHeader>
                            <SheetTitle>Filtres</SheetTitle>
                        </SheetHeader>
                        <div className="px-1 pb-4">
                            <FiltersSidebar
                                communes={communes}
                                categories={categories}
                                selectedCommune={selectedCommune}
                                selectedCategory={selectedCategory}
                                selectedMode={selectedMode}
                                onCommuneChange={onCommuneChange}
                                onCategoryChange={onCategoryChange}
                                onModeChange={onModeChange}
                                onApply={handleApply}
                                onReset={handleReset}
                                className="border-0 shadow-none p-0"
                            />
                        </div>
                    </SheetContent>
                </Sheet>
            </div>
        </>
    );
}
