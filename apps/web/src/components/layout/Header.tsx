import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, MapPin, Calendar } from "lucide-react";

export function Header() {
    return (
        <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="container flex h-16 items-center justify-between">
                {/* Logo */}
                <Link href="/" className="mr-6 flex items-center space-x-2">
                    <span className="text-xl font-bold bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent">
                        SEFAIZO
                    </span>
                </Link>

                {/* Search Bar (Desktop) */}
                <div className="hidden md:flex flex-1 max-w-2xl mx-4">
                    <div className="relative flex w-full items-center bg-muted/50 rounded-full border hover:bg-background transition-colors">
                        <Search className="ml-3 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="text"
                            placeholder="Coiffure, Manucure, Soins..."
                            className="border-0 bg-transparent focus-visible:ring-0 placeholder:text-muted-foreground/70"
                        />
                        <div className="h-6 w-[1px] bg-border mx-2"></div>
                        <MapPin className="h-4 w-4 text-muted-foreground ml-2" />
                        <Input
                            type="text"
                            placeholder="Abidjan"
                            className="border-0 bg-transparent focus-visible:ring-0 w-32 placeholder:text-muted-foreground/70"
                        />
                        <Button size="icon" className="rounded-full m-1 h-8 w-8">
                            <Search className="h-4 w-4" />
                        </Button>
                    </div>
                </div>

                {/* Navigation */}
                <nav className="flex items-center space-x-4">
                    <Link href="/for-business" className="text-sm font-medium text-muted-foreground hover:text-primary hidden md:block">
                        Pour les Pros
                    </Link>
                    <div className="flex items-center space-x-2">
                        <Button variant="ghost" size="sm" asChild>
                            <Link href="/login">Se connecter</Link>
                        </Button>
                        <Button size="sm" asChild>
                            <Link href="/register">S'inscrire</Link>
                        </Button>
                    </div>
                </nav>
            </div>
        </header>
    );
}
