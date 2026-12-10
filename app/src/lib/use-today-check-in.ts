import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import { getTodayCheckIn } from "@/lib/api";

// Today's check-in id for Home: one check-in per Malaysian day, and the
// backend decides what today is. Asked again each time the screen comes into
// view, and again when the app comes back to the foreground, so a new
// check-in, a delete or midnight shows on return. Coming back from the
// background is not a focus change: without it, a morning open after last
// night's check-in would still say "You've checked in today".
//
// undefined until the first answer arrives. null when today has no check-in,
// or when the first ask fails, so Home falls back to its check-in card and
// the submit deals with any problem. After that, a failed refresh keeps the
// answer already shown.
export function useTodayCheckIn(): string | null | undefined {
    const [todayId, setTodayId] = useState<string | null | undefined>(
        undefined,
    );

    const reload = useCallback(async () => {
        try {
            const today = await getTodayCheckIn();
            setTodayId(today.id);
        } catch {
            setTodayId((current) => (current === undefined ? null : current));
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            reload();
        }, [reload]),
    );

    useEffect(() => {
        const subscription = AppState.addEventListener("change", (state) => {
            if (state === "active") {
                reload();
            }
        });
        return () => subscription.remove();
    }, [reload]);

    return todayId;
}
