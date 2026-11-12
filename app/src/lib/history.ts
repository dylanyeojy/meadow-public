import type { CheckInSummary } from "@/types/api";

// One check-in per day for the last `days` days, today included, oldest day
// first. Where a day has more than one, the latest stands for it, as on the
// calendar.
export function dailyEntries(
    entries: CheckInSummary[],
    days: number,
): CheckInSummary[] {
    const now = new Date();
    const start = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - (days - 1),
    );
    const oldestFirst = [...entries].sort((a, b) =>
        a.created_at.localeCompare(b.created_at),
    );

    // A Map keeps each day where it was first added, so the days stay in
    // order while a later check-in replaces an earlier one
    const byDay = new Map<string, CheckInSummary>();
    for (const entry of oldestFirst) {
        const date = new Date(entry.created_at);
        if (date >= start) {
            byDay.set(date.toDateString(), entry);
        }
    }

    return [...byDay.values()];
}
