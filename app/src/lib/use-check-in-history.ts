import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { listCheckIns } from "@/lib/api";
import type { CheckInSummary } from "@/types/api";

// The user's check-in history for Home, Calendar and Stats (F006), fetched
// each time the screen comes into view, so a new check-in shows on return.
//
// `entries` is null until the first load succeeds: the screen shows its
// loading state, or, if `failed`, the offline state with `reload` on its
// "Try again". After that, a failed refresh keeps the entries already shown
// rather than blanking the screen.
export function useCheckInHistory() {
    const [entries, setEntries] = useState<CheckInSummary[] | null>(null);
    const [failed, setFailed] = useState(false);

    const reload = useCallback(async () => {
        setFailed(false);
        try {
            setEntries(await listCheckIns());
        } catch {
            setFailed(true);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            reload();
        }, [reload]),
    );

    return { entries, failed, reload };
}
