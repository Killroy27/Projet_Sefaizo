export function Footer() {
    return (
        <footer className="border-t bg-slate-50 dark:bg-slate-950">
            <div className="container py-8 md:py-12">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                    <div>
                        <h3 className="font-semibold mb-4">À propos</h3>
                        <ul className="space-y-2 text-sm text-muted-foreground">
                            <li><a href="#" className="hover:underline">Qui sommes-nous ?</a></li>
                            <li><a href="#" className="hover:underline">Carrières</a></li>
                            <li><a href="#" className="hover:underline">Presse</a></li>
                        </ul>
                    </div>
                    <div>
                        <h3 className="font-semibold mb-4">Découvrir</h3>
                        <ul className="space-y-2 text-sm text-muted-foreground">
                            <li><a href="#" className="hover:underline">Coiffure</a></li>
                            <li><a href="#" className="hover:underline">Instituts de beauté</a></li>
                            <li><a href="#" className="hover:underline">Spas</a></li>
                        </ul>
                    </div>
                    <div>
                        <h3 className="font-semibold mb-4">Partenaires</h3>
                        <ul className="space-y-2 text-sm text-muted-foreground">
                            <li><a href="/for-business" className="hover:underline">S'inscrire comme Pro</a></li>
                            <li><a href="#" className="hover:underline">Centre d'aide Pro</a></li>
                        </ul>
                    </div>
                    <div>
                        <h3 className="font-semibold mb-4">Légal</h3>
                        <ul className="space-y-2 text-sm text-muted-foreground">
                            <li><a href="#" className="hover:underline">Confidentialité</a></li>
                            <li><a href="#" className="hover:underline">Conditions d'utilisation</a></li>
                        </ul>
                    </div>
                </div>
                <div className="mt-8 pt-8 border-t text-center text-sm text-muted-foreground">
                    © {new Date().getFullYear()} SEFAIZO. Tous droits réservés. Abidjan, Côte d'Ivoire.
                </div>
            </div>
        </footer>
    );
}
