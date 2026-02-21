"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { BusinessCard as IBusinessCard, Category, Commune } from "@/lib/types";
import { BusinessCard } from "@/components/BusinessCard";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Filter } from "lucide-react";

function SearchPageContent() {
    const searchParams = useSearchParams();

    // Filters State
    const [selectedCommune, setSelectedCommune] = useState<number | null>(null);
    const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
    const [mode, setMode] = useState<'SALON' | 'DOMICILE' | null>(null);

    // Data State
    const [businesses, setBusinesses] = useState<IBusinessCard[]>([]);
    const [loading, setLoading] = useState(true);

    // Static options for now (or fetch them)
    const [communes, setCommunes] = useState<Commune[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);

    useEffect(() => {
        // Init filters from URL
        const cId = searchParams.get("commune_id");
        const catId = searchParams.get("category_id");
        if (cId) setSelectedCommune(parseInt(cId));
        if (catId) setSelectedCategory(parseInt(catId));

        // Load metadata
        Promise.all([api.getCommunes(), api.getCategories()]).then(([c, cat]) => {
            setCommunes(c);
            setCategories(cat);
        });
    }, [searchParams]);

    useEffect(() => {
        async function fetchData() {
            setLoading(true);
            try {
                const res = await api.searchBusinesses({
                    commune_id: selectedCommune || undefined,
                    category_id: selectedCategory || undefined,
                    mode: mode || undefined
                });
                setBusinesses(res.data);
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        }
        fetchData();
    }, [selectedCommune, selectedCategory, mode]);

    return (
        <div className="container py-8">
            <h1 className="text-3xl font-bold mb-8">Résultats de recherche</h1>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                {/* Sidebar Filters */}
                <div className="bg-white p-6 rounded-lg shadow-sm h-fit">
                    <div className="flex items-center gap-2 font-semibold mb-6 text-lg">
                        <Filter className="w-5 h-5" /> Filtres
                    </div>

                    {/* Mode Filter */}
                    <div className="mb-6">
                        <h3 className="font-medium mb-3">Mode</h3>
                        <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="mode-salon"
                                    checked={mode === 'SALON'}
                                    onCheckedChange={(c) => setMode(c ? 'SALON' : null)}
                                />
                                <Label htmlFor="mode-salon">En Salon</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="mode-domicile"
                                    checked={mode === 'DOMICILE'}
                                    onCheckedChange={(c) => setMode(c ? 'DOMICILE' : null)}
                                />
                                <Label htmlFor="mode-domicile">À Domicile</Label>
                            </div>
                        </div>
                    </div>

                    {/* Commune Filter */}
                    <div className="mb-6">
                        <h3 className="font-medium mb-3">Commune</h3>
                        <select
                            className="w-full p-2 border rounded-md bg-background"
                            value={selectedCommune || ""}
                            onChange={(e) => setSelectedCommune(e.target.value ? parseInt(e.target.value) : null)}
                        >
                            <option value="">Toutes les communes</option>
                            {communes.map(c => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </select>
                    </div>

                    {/* Category Filter */}
                    <div className="mb-6">
                        <h3 className="font-medium mb-3">Catégorie</h3>
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                            {categories.map(cat => (
                                <div key={cat.id} className="flex items-center space-x-2">
                                    <Checkbox
                                        id={`cat-${cat.id}`}
                                        checked={selectedCategory === cat.id}
                                        onCheckedChange={(c) => setSelectedCategory(c ? cat.id : null)}
                                    />
                                    <Label htmlFor={`cat-${cat.id}`} className="text-sm">{cat.name}</Label>
                                </div>
                            ))}
                        </div>
                    </div>

                    <Button variant="outline" className="w-full" onClick={() => {
                        setSelectedCategory(null);
                        setSelectedCommune(null);
                        setMode(null);
                    }}>
                        Réinitialiser
                    </Button>
                </div>

                {/* Results Grid */}
                <div className="md:col-span-3">
                    {loading ? (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {[1, 2, 3, 4, 5, 6].map(i => (
                                <div key={i} className="space-y-3">
                                    <Skeleton className="h-48 w-full rounded-xl" />
                                    <Skeleton className="h-4 w-[250px]" />
                                    <Skeleton className="h-4 w-[200px]" />
                                </div>
                            ))}
                        </div>
                    ) : businesses.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {businesses.map(biz => (
                                <BusinessCard key={biz.id} business={biz} />
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-20 bg-gray-50 rounded-lg">
                            <h3 className="text-xl font-semibold text-gray-900 mb-2">Aucun résultat trouvé</h3>
                            <p className="text-muted-foreground">Essayez de modifier vos filtres.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function SearchPage() {
    return (
        <Suspense fallback={<div>Chargement...</div>}>
            <SearchPageContent />
        </Suspense>
    );
}
