"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { BusinessCard as IBusinessCard, Category, Commune } from "@/lib/types";
import { SearchBusinessCard } from "@/components/search/BusinessCard";
import { FiltersSidebar } from "@/components/search/FiltersSidebar";
import { MobileFiltersSheet } from "@/components/search/MobileFiltersSheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";

const LIMIT = 20;

function SearchPageContent() {
    const searchParams = useSearchParams();
    const router = useRouter();

    // — Filter state (strings for Select compatibility) —
    const [selectedCommune, setSelectedCommune] = useState<string | null>(null);
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [selectedMode, setSelectedMode] = useState<"SALON" | "DOMICILE" | null>(null);
    const [currentPage, setCurrentPage] = useState(1);

    // — Data state —
    const [businesses, setBusinesses] = useState<IBusinessCard[]>([]);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);

    // — Metadata —
    const [communes, setCommunes] = useState<Commune[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);

    // ——————————————————————————————————————
    // Init filters from URL on mount
    // ——————————————————————————————————————
    useEffect(() => {
        const cId = searchParams.get("commune_id");
        const catId = searchParams.get("category_id");
        const mode = searchParams.get("mode") as "SALON" | "DOMICILE" | null;
        const page = searchParams.get("page");

        if (cId) setSelectedCommune(cId);
        if (catId) setSelectedCategory(catId);
        if (mode) setSelectedMode(mode);
        if (page) setCurrentPage(parseInt(page));

        // Load metadata once
        Promise.all([api.getCommunes(), api.getCategories()]).then(([c, cat]) => {
            setCommunes(c);
            setCategories(cat);
        });
        // Only run on mount
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ——————————————————————————————————————
    // Sync URL with current filters
    // ——————————————————————————————————————
    const pushURL = useCallback(
        (commune: string | null, category: string | null, mode: "SALON" | "DOMICILE" | null, page: number) => {
            const params = new URLSearchParams();
            if (commune) params.set("commune_id", commune);
            if (category) params.set("category_id", category);
            if (mode) params.set("mode", mode);
            if (page > 1) params.set("page", page.toString());
            router.push(`/search?${params.toString()}`, { scroll: false });
        },
        [router]
    );

    // ——————————————————————————————————————
    // Fetch businesses
    // ——————————————————————————————————————
    const fetchData = useCallback(async (commune: string | null, category: string | null, mode: "SALON" | "DOMICILE" | null, page: number) => {
        setLoading(true);
        try {
            const res = await api.searchBusinesses({
                commune_id: commune ? parseInt(commune) : undefined,
                category_id: category ? parseInt(category) : undefined,
                mode: mode || undefined,
                page,
                limit: LIMIT,
            });
            setBusinesses(res.data || []);
            setTotal(res.total || 0);
            setTotalPages(res.pages || 1);
        } catch (error) {
            console.error("Search error:", error);
            setBusinesses([]);
            setTotal(0);
        } finally {
            setLoading(false);
        }
    }, []);

    // Fetch on filter/page changes
    useEffect(() => {
        fetchData(selectedCommune, selectedCategory, selectedMode, currentPage);
    }, [selectedCommune, selectedCategory, selectedMode, currentPage, fetchData]);

    // ——————————————————————————————————————
    // Handlers
    // ——————————————————————————————————————
    const handleApply = () => {
        setCurrentPage(1);
        pushURL(selectedCommune, selectedCategory, selectedMode, 1);
    };

    const handleReset = () => {
        setSelectedCommune(null);
        setSelectedCategory(null);
        setSelectedMode(null);
        setCurrentPage(1);
        router.push("/search", { scroll: false });
    };

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
        pushURL(selectedCommune, selectedCategory, selectedMode, page);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    // ——————————————————————————————————————
    // Derived data
    // ——————————————————————————————————————
    const communeName = selectedCommune
        ? communes.find((c) => c.id.toString() === selectedCommune)?.name
        : null;

    const headerText = communeName
        ? `${total} pro${total > 1 ? "s" : ""} trouvé${total > 1 ? "s" : ""} à ${communeName}`
        : `${total} professionnel${total > 1 ? "s" : ""} trouvé${total > 1 ? "s" : ""}`;

    // ——————————————————————————————————————
    // Shared filter props
    // ——————————————————————————————————————
    const filterProps = {
        communes,
        categories,
        selectedCommune,
        selectedCategory,
        selectedMode,
        onCommuneChange: setSelectedCommune,
        onCategoryChange: setSelectedCategory,
        onModeChange: setSelectedMode,
        onApply: handleApply,
        onReset: handleReset,
    };

    // ——————————————————————————————————————
    // Pagination numbers
    // ——————————————————————————————————————
    const getPageNumbers = () => {
        const pages: number[] = [];
        const maxVisible = 5;
        let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
        const end = Math.min(totalPages, start + maxVisible - 1);
        start = Math.max(1, end - maxVisible + 1);
        for (let i = start; i <= end; i++) pages.push(i);
        return pages;
    };

    return (
        <div className="bg-white min-h-screen">
            <div className="container py-6 md:py-8">
                {/* ——— Desktop: 2-column layout ——— */}
                <div className="flex gap-8">
                    {/* Sidebar — desktop only */}
                    <aside className="hidden md:block w-[280px] shrink-0">
                        <FiltersSidebar {...filterProps} className="sticky top-24" />
                    </aside>

                    {/* Results column */}
                    <div className="flex-1 min-w-0">
                        {/* Header */}
                        {!loading && (
                            <div className="mb-6">
                                <h1 className="text-xl md:text-2xl font-semibold text-gray-900">
                                    {headerText}
                                </h1>
                            </div>
                        )}

                        {/* Loading State */}
                        {loading ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                {Array.from({ length: 6 }).map((_, i) => (
                                    <div key={i} className="space-y-3">
                                        <Skeleton className="aspect-video w-full rounded-xl" />
                                        <Skeleton className="h-5 w-3/4" />
                                        <Skeleton className="h-4 w-1/2" />
                                        <Skeleton className="h-4 w-1/3" />
                                    </div>
                                ))}
                            </div>
                        ) : businesses.length > 0 ? (
                            <>
                                {/* Results Grid */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {businesses.map((biz) => (
                                        <SearchBusinessCard key={biz.id} business={biz} />
                                    ))}
                                </div>

                                {/* Pagination */}
                                {totalPages > 1 && (
                                    <div className="flex items-center justify-center gap-2 mt-10">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handlePageChange(currentPage - 1)}
                                            disabled={currentPage <= 1}
                                            className="gap-1"
                                        >
                                            <ChevronLeft className="w-4 h-4" />
                                            Précédent
                                        </Button>

                                        {getPageNumbers().map((page) => (
                                            <Button
                                                key={page}
                                                variant={page === currentPage ? "default" : "outline"}
                                                size="sm"
                                                onClick={() => handlePageChange(page)}
                                                className="min-w-[36px]"
                                            >
                                                {page}
                                            </Button>
                                        ))}

                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handlePageChange(currentPage + 1)}
                                            disabled={currentPage >= totalPages}
                                            className="gap-1"
                                        >
                                            Suivant
                                            <ChevronRight className="w-4 h-4" />
                                        </Button>
                                    </div>
                                )}
                            </>
                        ) : (
                            /* Empty State */
                            <div className="flex flex-col items-center justify-center py-20 px-4">
                                <div className="w-20 h-20 rounded-full bg-gray-50 flex items-center justify-center mb-6">
                                    <Search className="w-8 h-8 text-gray-300" />
                                </div>
                                <h2 className="text-xl font-semibold text-gray-900 mb-2">
                                    Aucun professionnel trouvé
                                </h2>
                                <p className="text-gray-500 text-center max-w-sm mb-6">
                                    Essayez de modifier vos filtres ou cherchez dans une autre commune
                                    pour trouver un professionnel.
                                </p>
                                <Button variant="outline" onClick={handleReset}>
                                    Réinitialiser les filtres
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Mobile Filters Sheet */}
            <MobileFiltersSheet {...filterProps} />
        </div>
    );
}

export default function SearchPage() {
    return (
        <Suspense
            fallback={
                <div className="container py-8">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <div key={i} className="space-y-3">
                                <Skeleton className="aspect-video w-full rounded-xl" />
                                <Skeleton className="h-5 w-3/4" />
                                <Skeleton className="h-4 w-1/2" />
                            </div>
                        ))}
                    </div>
                </div>
            }
        >
            <SearchPageContent />
        </Suspense>
    );
}
