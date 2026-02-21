export function formatFCFA(amount: number): string {
    if (isNaN(amount)) return "0 FCFA";
    // Format with thousands separator (space or dot depending on locale usually space for FCFA)
    // Using 'fr-FR' locale often gives narrow non-breaking space
    return new Intl.NumberFormat('fr-FR', {
        style: 'decimal',
        maximumFractionDigits: 0
    }).format(amount) + " FCFA";
}
