import { SearchBar } from "@/components/home/SearchBar";
import { CategoryGrid } from "@/components/home/CategoryGrid";
import { FeaturedPros } from "@/components/home/FeaturedPros";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

export default function HomePage() {
  return (
    <>
      {/* ========================================
          HERO SECTION
          ======================================== */}
      <section className="relative bg-gradient-to-b from-white to-gray-50/50">
        <div className="container py-20 md:py-28">
          <div className="text-center max-w-3xl mx-auto mb-10 md:mb-14">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 tracking-tight leading-tight">
              Réservez votre coiffure
              <br />
              <span className="text-gray-400">à Abidjan</span>
            </h1>
            <p className="mt-5 text-lg text-gray-500 max-w-2xl mx-auto leading-relaxed">
              Trouvez et réservez instantanément les meilleurs coiffeurs
              et salons de beauté. En salon ou à domicile.
            </p>
          </div>

          {/* ---- Search Bar ---- */}
          <SearchBar />
        </div>
      </section>

      {/* ========================================
          CATEGORIES SECTION
          ======================================== */}
      <section className="bg-white">
        <div className="container py-14 md:py-20">
          <div className="flex items-end justify-between mb-8 md:mb-10">
            <div>
              <h2 className="text-2xl md:text-3xl font-semibold text-gray-900 tracking-tight">
                Catégories populaires
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                Explorez nos services les plus recherchés
              </p>
            </div>
            <Link
              href="/search"
              className="hidden md:flex items-center gap-1 text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors duration-200"
            >
              Tout voir
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <CategoryGrid />
        </div>
      </section>

      {/* ========================================
          FEATURED PROS SECTION
          ======================================== */}
      <section className="bg-gray-50/50">
        <div className="container py-14 md:py-20">
          <div className="flex items-end justify-between mb-8 md:mb-10">
            <div>
              <h2 className="text-2xl md:text-3xl font-semibold text-gray-900 tracking-tight">
                Nouveaux pros à Abidjan
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                Découvrez les professionnels récemment inscrits
              </p>
            </div>
            <Link
              href="/search"
              className="hidden md:flex items-center gap-1 text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors duration-200"
            >
              Tout voir
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <FeaturedPros />
        </div>
      </section>

      {/* ========================================
          CTA SECTION (Devenir Partenaire)
          ======================================== */}
      <section className="bg-gray-900">
        <div className="container py-16 md:py-20">
          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="text-center md:text-left">
              <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
                Vous êtes professionnel de la beauté ?
              </h2>
              <p className="mt-3 text-gray-400 max-w-lg">
                Rejoignez SEFAIZO et recevez des réservations instantanément.
                Gratuit au lancement.
              </p>
            </div>
            <Link
              href="/register?role=PRO"
              className="
                inline-flex items-center gap-2
                px-8 py-3.5 rounded-xl
                bg-white text-gray-900
                font-semibold text-sm
                hover:bg-gray-100
                transition-all duration-200
                shrink-0
              "
            >
              Devenir partenaire
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
