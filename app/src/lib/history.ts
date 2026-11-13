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

// The four ratings for one point on the chart: a single day, or the mean of
// a week or a month. Raw values as entered.
export type TrendPoint = {
    mood: number;
    sleep: number;
    anxiety: number;
    social: number;
};

export type Range = "2W" | "1M" | "3M" | "6M" | "1Y";

// How far back each range reaches, and what one point stands for
const RANGES: Record<Range, { days: number; group: "day" | "week" | "month" }> =
    {
        "2W": { days: 14, group: "day" },
        "1M": { days: 30, group: "day" },
        "3M": { days: 91, group: "week" },
        "6M": { days: 182, group: "week" },
        "1Y": { days: 365, group: "month" },
    };

function mean(values: number[]): number {
    return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function meanPoint(entries: CheckInSummary[]): TrendPoint {
    return {
        mood: mean(entries.map((entry) => entry.mood)),
        sleep: mean(entries.map((entry) => entry.sleep_quality)),
        anxiety: mean(entries.map((entry) => entry.anxiety)),
        social: mean(entries.map((entry) => entry.social_connectedness)),
    };
}

// The days in a range, one check-in each, and the points the chart draws.
// Weeks are counted in sevens from the start of the range; a week or month
// with no check-ins has no point.
export function trendFor(entries: CheckInSummary[], range: Range) {
    const { days, group } = RANGES[range];
    const daily = dailyEntries(entries, days);

    if (group === "day") {
        return { daily, points: daily.map((entry) => meanPoint([entry])) };
    }

    const now = new Date();
    const start = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - (days - 1),
    );
    const groups = new Map<string, CheckInSummary[]>();

    for (const entry of daily) {
        const date = new Date(entry.created_at);
        const key =
            group === "week"
                ? String(
                      Math.floor(
                          (date.getTime() - start.getTime()) / (7 * 86_400_000),
                      ),
                  )
                : `${date.getFullYear()}-${date.getMonth()}`; // group by month
        groups.set(key, [...(groups.get(key) ?? []), entry]);
    }

    return { daily, points: [...groups.values()].map(meanPoint) };
}
