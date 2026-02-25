import Link from "next/link";
import { Instagram, Facebook, Twitter } from "lucide-react";

const footerColumns = [
    {
        title: "Découvrir",
        links: [
            { label: "Rechercher", href: "/search" },
            { label: "Catégories", href: "/search" },
            { label: "Communes", href: "/search" },
        ],
    },
    {
        title: "Pour les pros",
        links: [
            { label: "Devenir partenaire", href: "/register?role=PRO" },
            { label: "Tableau de bord", href: "/pro/dashboard" },
        ],
    },
    {
        title: "SEFAIZO",
        links: [
            { label: "À propos", href: "#" },
            { label: "Contact", href: "#" },
            { label: "CGU", href: "#" },
        ],
    },
];

const socialLinks = [
    { icon: Instagram, href: "#", label: "Instagram" },
    { icon: Facebook, href: "#", label: "Facebook" },
    { icon: Twitter, href: "#", label: "Twitter" },
];

export function Footer() {
    return (
        <footer className="bg-[#F9FAFB] border-t border-gray-100">
            <div className="container py-12 md:py-16">
                {/* ---- Grid Columns ---- */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
                    {/* ---- Col 1: Brand ---- */}
                    <div className="sm:col-span-2 lg:col-span-1">
                        <Link href="/" className="inline-block">
                            <span className="text-xl font-bold tracking-tight text-gray-900">
                                SEFAIZO
                            </span>
                        </Link>
                        <p className="mt-3 text-sm text-gray-500 leading-relaxed max-w-[240px]">
                            Réservation beauté instantanée à Abidjan, Côte d&apos;Ivoire.
                        </p>
                    </div>

                    {/* ---- Col 2, 3, 4: Link Columns ---- */}
                    {footerColumns.map((column) => (
                        <div key={column.title}>
                            <h3 className="text-sm font-semibold text-gray-900 mb-4">
                                {column.title}
                            </h3>
                            <ul className="space-y-3">
                                {column.links.map((link) => (
                                    <li key={link.label}>
                                        <Link
                                            href={link.href}
                                            className="text-sm text-gray-500 hover:text-gray-900 transition-colors duration-200"
                                        >
                                            {link.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                {/* ---- Bottom Bar ---- */}
                <div className="mt-12 pt-8 border-t border-gray-200">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                        <p className="text-sm text-gray-400">
                            © {new Date().getFullYear()} SEFAIZO. Tous droits réservés.
                        </p>

                        {/* ---- Social Icons ---- */}
                        <div className="flex items-center gap-4">
                            {socialLinks.map((social) => (
                                <a
                                    key={social.label}
                                    href={social.href}
                                    aria-label={social.label}
                                    className="text-gray-400 hover:text-gray-600 transition-colors duration-200"
                                >
                                    <social.icon className="h-4 w-4" />
                                </a>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </footer>
    );
}
