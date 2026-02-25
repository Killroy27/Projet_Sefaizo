"use client";

import { useState } from "react";
import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { auth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface HeartButtonProps {
    businessId: string;
    initialFavorited?: boolean;
    /** "sm" for search card overlay, "md" for business detail page */
    size?: "sm" | "md";
    className?: string;
    onToggled?: (favorited: boolean) => void;
}

export function HeartButton({
    businessId,
    initialFavorited = false,
    size = "sm",
    className,
    onToggled,
}: HeartButtonProps) {
    const router = useRouter();
    const [favorited, setFavorited] = useState(initialFavorited);
    const [loading, setLoading] = useState(false);

    const iconClass = size === "md" ? "w-6 h-6" : "w-4 h-4";

    const handleClick = async (e: React.MouseEvent) => {
        e.preventDefault();   // don't navigate on card click
        e.stopPropagation();

        const token = auth.getToken();
        if (!token) {
            router.push("/login");
            return;
        }

        setLoading(true);
        // Optimistic update
        const next = !favorited;
        setFavorited(next);
        onToggled?.(next);

        try {
            const res = await api.toggleFavorite(token, businessId);
            setFavorited(res.favorited);
            onToggled?.(res.favorited);
            toast.success(
                res.favorited ? "Ajouté à vos favoris" : "Retiré de vos favoris",
                { duration: 1500 }
            );
        } catch {
            // Rollback
            setFavorited(!next);
            onToggled?.(!next);
            toast.error("Impossible de modifier vos favoris");
        } finally {
            setLoading(false);
        }
    };

    return (
        <button
            onClick={handleClick}
            disabled={loading}
            aria-label={favorited ? "Retirer des favoris" : "Ajouter aux favoris"}
            className={cn(
                "flex items-center justify-center rounded-full transition-all duration-200",
                "focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400",
                size === "md"
                    ? "w-10 h-10 bg-white/90 backdrop-blur-sm shadow-sm hover:bg-white hover:scale-110 active:scale-95"
                    : "w-7 h-7 bg-white/90 backdrop-blur-sm shadow-sm hover:bg-white hover:scale-110 active:scale-95",
                loading && "opacity-60 cursor-not-allowed",
                className
            )}
        >
            <Heart
                className={cn(
                    iconClass,
                    "transition-all duration-200",
                    favorited
                        ? "text-red-500 fill-red-500 scale-110"
                        : "text-gray-500 fill-transparent"
                )}
            />
        </button>
    );
}
