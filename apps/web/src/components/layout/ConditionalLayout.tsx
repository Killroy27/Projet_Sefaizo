"use client";

import { usePathname } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

const EXCLUDED_PREFIXES = ["/pro", "/admin"];

export function ConditionalLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const isExcluded = EXCLUDED_PREFIXES.some((prefix) => pathname.startsWith(prefix));

    if (isExcluded) {
        return <>{children}</>;
    }

    return (
        <>
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
        </>
    );
}
