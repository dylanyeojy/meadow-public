// Fake GET /check-ins results for October and November 2026, so the calendar
// can be built before the backend exists (CP-40). Shaped like
// .claude/09-api-contracts.md. Deleted once the real API is connected.
//
// Times are UTC; 13:30Z is 9:30 pm in Malaysia. Anxiety runs tense (1) to
// calm (5), like the other three (CP-52).

import type { CheckInSummary } from "@/types/api";

function entry(
    id: number,
    created_at: string,
    [mood, sleep_quality, anxiety, social_connectedness]: number[],
    has_response = true,
): CheckInSummary {
    return {
        id: `mock-${id}`,
        created_at,
        mood,
        sleep_quality,
        anxiety,
        social_connectedness,
        has_response,
    };
}

export const checkInHistory: CheckInSummary[] = [
    entry(1, "2026-10-01T13:30:00Z", [3, 3, 3, 4]),
    entry(2, "2026-10-02T14:05:00Z", [4, 4, 3, 4]),
    entry(3, "2026-10-04T12:40:00Z", [2, 2, 2, 3]),
    entry(4, "2026-10-06T13:10:00Z", [3, 4, 3, 3]),
    entry(5, "2026-10-07T13:55:00Z", [5, 4, 4, 5]),
    entry(6, "2026-10-09T15:20:00Z", [4, 3, 4, 4], false),
    entry(7, "2026-10-12T13:00:00Z", [1, 2, 1, 2]),
    entry(8, "2026-10-13T14:30:00Z", [2, 3, 2, 2]),
    entry(9, "2026-10-15T13:45:00Z", [3, 3, 3, 3]),
    entry(10, "2026-10-18T12:15:00Z", [4, 5, 4, 4]),
    entry(11, "2026-10-20T13:35:00Z", [3, 2, 3, 4]),
    entry(12, "2026-10-23T14:50:00Z", [4, 4, 3, 5]),
    entry(13, "2026-10-26T13:05:00Z", [5, 5, 4, 4]),
    entry(14, "2026-10-29T13:25:00Z", [3, 3, 2, 3]),
    entry(15, "2026-11-01T13:40:00Z", [3, 2, 2, 3]),
    entry(16, "2026-11-02T14:10:00Z", [4, 3, 3, 4]),
    entry(17, "2026-11-04T13:20:00Z", [2, 3, 2, 2], false),
    entry(18, "2026-11-05T12:55:00Z", [4, 4, 4, 3]),
    // Two check-ins on the 7th; the calendar colours the day by the later one
    entry(19, "2026-11-07T02:30:00Z", [2, 3, 2, 3]),
    entry(20, "2026-11-07T13:15:00Z", [5, 4, 4, 5]),
    entry(21, "2026-11-09T13:50:00Z", [3, 3, 3, 4]),
    entry(22, "2026-11-10T14:25:00Z", [1, 2, 1, 2]),
    entry(23, "2026-11-11T13:30:00Z", [3, 4, 3, 3]),
];
