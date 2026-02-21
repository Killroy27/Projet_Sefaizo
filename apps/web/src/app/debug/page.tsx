import { api } from "@/lib/api";

export default async function DebugPage() {
    console.log("Debug Page: Starting fetch...");
    try {
        const categories = await api.getCategories();
        console.log("Debug Page: Categories fetched:", categories);
        return (
            <div>
                <h1>Debug Result</h1>
                <pre>{JSON.stringify(categories, null, 2)}</pre>
            </div>
        );
    } catch (error) {
        console.error("Debug Page: Error fetching:", error);
        return (
            <div>
                <h1>Debug Failed</h1>
                <p>{String(error)}</p>
            </div>
        );
    }
}
