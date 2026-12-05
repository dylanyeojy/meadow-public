import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { listDass } from "@/lib/api";
import type { DassSummary } from "@/types/api";

// The user's DASS-21 results, newest first, for Stats and More (DASS-10),
// fetched each time the screen comes into view, so a new result shows on
// return. Works like useCheckInHistory: `results` is null until the first
// load succeeds, and a failed refresh keeps what is already shown.
export function useDassHistory() {
    const [results, setResults] = useState<DassSummary[] | null>(null);
    const [failed, setFailed] = useState(false);

    const reload = useCallback(async () => {
        setFailed(false);
        try {
            setResults(await listDass());
        } catch {
            setFailed(true);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            reload();
        }, [reload]),
    );

    return { results, failed, reload };
}
