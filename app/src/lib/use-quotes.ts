import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { listQuotes } from "@/lib/api";
import type { Quote } from "@/types/api";

// The user's quotes, fetched each time the screen comes into view, so a
// change in Reminders shows on Home on return. `quotes` is null until the
// first load succeeds, and empty if the user removed every quote.
export function useQuotes() {
    const [quotes, setQuotes] = useState<Quote[] | null>(null);

    const reload = useCallback(async () => {
        try {
            setQuotes(await listQuotes());
        } catch {
            // Home keeps the quote it already has, or shows none
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            reload();
        }, [reload]),
    );

    return quotes;
}
