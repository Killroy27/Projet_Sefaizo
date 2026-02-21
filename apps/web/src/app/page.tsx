"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Search, MapPin, Star } from "lucide-react";
import { api } from "@/lib/api";
import { Category, Commune } from "@/lib/types";

export default function Home() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loading, setLoading] = useState(true);

  // Search State
  const [selectedCommune, setSelectedCommune] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    async function loadData() {
      try {
        const [cats, coms] = await Promise.all([
          api.getCategories(),
          api.getCommunes()
        ]);
        setCategories(cats);
        setCommunes(coms);
      } catch (e) {
        console.error("Failed to fetch data", e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleSearch = () => {
    let query = "/search?";
    if (selectedCommune) query += `commune_id=${selectedCommune}&`;
    if (searchTerm) query += `q=${encodeURIComponent(searchTerm)}`;
    router.push(query);
  };

  const handleCategoryClick = (catId: number) => {
    router.push(`/search?category_id=${catId}`);
  };

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative bg-[#0D1626] text-white py-20 px-4 md:px-0 overflow-hidden">
        {/* Abstract Background Shapes */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 bg-[#FF4785]/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-80 h-80 bg-blue-500/20 rounded-full blur-3xl"></div>

        <div className="container relative z-10 flex flex-col items-center text-center">
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-6">
            Réservez votre moment <br /> de <span className="text-[#FF4785]">beauté</span> & bien-être
          </h1>
          <p className="text-lg md:text-xl text-gray-300 mb-8 max-w-2xl">
            Trouvez les meilleurs coiffeurs, maquilleurs et instituts à Abidjan.
            Réservation instantanée, 24h/7j.
          </p>

          {/* Search Bar (Hero) */}
          <div className="w-full max-w-4xl bg-white rounded-2xl p-2 shadow-2xl shadow-blue-900/20 flex flex-col md:flex-row items-center gap-2">
            <div className="flex-1 flex items-center px-4 w-full md:w-auto border-b md:border-b-0 md:border-r border-gray-100 py-3 md:py-0">
              <Search className="h-5 w-5 text-gray-400 mr-3" />
              <Input
                placeholder="Quelle prestation recherchez-vous ?"
                className="border-0 focus-visible:ring-0 text-black placeholder:text-gray-400 text-base h-auto p-0 shadow-none"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex-1 flex items-center px-4 w-full md:w-auto py-3 md:py-0">
              <MapPin className="h-5 w-5 text-gray-400 mr-3" />
              <select
                className="w-full bg-transparent border-0 focus:ring-0 text-black text-base outline-none"
                value={selectedCommune}
                onChange={(e) => setSelectedCommune(e.target.value)}
              >
                <option value="">Toute la ville</option>
                {communes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <Button
              size="lg"
              className="w-full md:w-auto rounded-xl px-8 py-6 text-lg font-semibold bg-[#FF4785] hover:bg-[#E03572] transition-all"
              onClick={handleSearch}
            >
              Rechercher
            </Button>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-16 bg-white">
        <div className="container">
          <h2 className="text-3xl font-bold mb-10 text-gray-900">Explorer par catégorie</h2>

          {loading ? (
            <div className="text-center py-10">Chargement des catégories...</div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {categories.map((cat) => (
                <Card
                  key={cat.id}
                  className="hover:shadow-lg transition-shadow cursor-pointer border-gray-100 group"
                  onClick={() => handleCategoryClick(cat.id)}
                >
                  <CardContent className="flex flex-col items-center justify-center p-6 bg-gray-50 group-hover:bg-white transition-colors h-40">
                    <div className="h-12 w-12 rounded-full bg-blue-50 flex items-center justify-center mb-4 group-hover:bg-[#FF4785]/10 group-hover:text-[#FF4785] transition-colors">
                      <Star className="h-6 w-6 text-blue-500 group-hover:text-[#FF4785]" />
                    </div>
                    <span className="font-semibold text-gray-700 group-hover:text-gray-900">{cat.name}</span>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Featured Businesses */}
      <section className="py-16 bg-gray-50/50">
        <div className="container">
          <div className="flex justify-between items-end mb-10">
            <h2 className="text-3xl font-bold text-gray-900">Salons recommandés</h2>
            <Button variant="link" className="text-[#FF4785]">Voir tout</Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Mockup for featured */}
            {[1, 2, 3].map((i) => (
              <Card key={i} className="overflow-hidden border-none shadow-md hover:shadow-xl transition-shadow cursor-pointer">
                <div className="h-48 bg-gray-200 relative">
                  <div className="absolute inset-0 flex items-center justify-center text-gray-400">Image Salon</div>
                  <div className="absolute top-4 left-4">
                    <span className="bg-white/90 backdrop-blur px-2 py-1 rounded text-xs font-bold shadow-sm">
                      Promos
                    </span>
                  </div>
                </div>
                <CardContent className="p-5">
                  <h3 className="font-bold text-lg mb-1">Salon Exemple {i}</h3>
                  <p className="text-gray-500 text-sm mb-3">Cocody, Abidjan • {i} km</p>
                  <div className="flex items-center space-x-1 mb-4">
                    <Star className="h-4 w-4 text-[#FF4785] fill-[#FF4785]" />
                    <span className="font-bold text-sm">4.8</span>
                    <span className="text-gray-400 text-sm">(124 avis)</span>
                  </div>
                  <div className="border-t pt-3">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-gray-600">Coiffure Femme</span>
                      <span className="font-semibold">dès 5 000 FCFA</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
