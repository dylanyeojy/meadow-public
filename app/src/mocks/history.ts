// Fake GET /check-ins results from May to November 2026, so the calendar,
// Home and Stats can be built before the backend exists (CP-40). Shaped like
// .claude/09-api-contracts.md. Deleted once the real API is connected.
//
// Times are UTC; 13:30Z is 9:30 pm in Malaysia. Anxiety runs tense (1) to
// calm (5), like the other three (CP-52).

import type {
    CheckInDetail,
    CheckInResponse,
    CheckInSummary,
} from "@/types/api";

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

// A rating from 1 to 5 that drifts slowly over the weeks, with a little
// day-to-day wobble, so the long Stats ranges have something to show
function drift(day: number, phase: number, wobble: number): number {
    const wave = 3.2 + 1.1 * Math.sin(day / 9 + phase);
    const noise = (((day * 37 + phase * 101) % 7) - 3) * wobble;
    return Math.min(5, Math.max(1, Math.round(wave + noise)));
}

// About four check-ins a week from 18 May to 30 September, generated rather
// than written out. Days where (day * 5) % 7 < 3 are skipped.
function generatedHistory(): CheckInSummary[] {
    const entries: CheckInSummary[] = [];
    const first = Date.UTC(2026, 4, 18, 13, 30);
    for (let day = 0; day < 136; day++) {
        if ((day * 5) % 7 < 3) {
            continue;
        }
        const time = new Date(first + day * 86_400_000).toISOString();
        entries.push(
            entry(100 + day, time, [
                drift(day, 0, 0.3),
                drift(day, 1.5, 0.25),
                drift(day, 3, 0.3),
                drift(day, 4.5, 0.2),
            ]),
        );
    }
    return entries;
}

// Hand-written from October, with the cases worth seeing on screen
export const checkInHistory: CheckInSummary[] = [
    ...generatedHistory(),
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

// Journals and AI responses for the day detail, reused in turn
const journals = [
    "Today felt heavy in the morning. The assignment deadline kept looping in my head. But I went for a walk after lunch and the air helped a bit.",
    "Couldn't sleep again. Kept thinking about the group project and how far behind I feel compared to everyone else.",
    "Had dinner with my housemates and we laughed a lot. Lectures were long but I actually followed most of it today.",
];

const responses = [
    "It sounds like today asked a lot of you, and you still found a way to step outside and breathe. That matters.",
    "Feeling behind can be exhausting, especially when you're comparing yourself to others late at night. You're still showing up, and that counts.",
    "What a warm way to end a long day. Moments like that dinner are worth holding on to when the week gets busy.",
];

function wait(milliseconds: number) {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

// Fake GET /check-ins/{id}
export function fakeGetCheckIn(id: string): CheckInDetail | null {
    const index = checkInHistory.findIndex((summary) => summary.id === id);
    if (index === -1) {
        return null;
    }
    const summary = checkInHistory[index];

    return {
        id: summary.id,
        created_at: summary.created_at,
        mood: summary.mood,
        sleep_quality: summary.sleep_quality,
        anxiety: summary.anxiety,
        social_connectedness: summary.social_connectedness,
        journal_text: journals[index % journals.length],
        display: summary.has_response
            ? { kind: "response", body: responses[index % responses.length] }
            : { kind: "generation_failed", body: null, retryable: true },
    };
}

// Fake POST /check-ins/{id}/retry. There is no backend yet, so it always
// fails, which shows the in-flight and failed states on screen 19b. The
// success path, opening the response screens, is wired in week 8.
export async function fakeRetryCheckIn(id: string): Promise<CheckInResponse> {
    await wait(2500);
    throw new Error(`No backend yet to retry ${id}`);
}

// Fake DELETE /check-ins/{id}. The mock list is fixed, so the entry comes
// back on the calendar until the real API is connected.
export async function fakeDeleteCheckIn(id: string): Promise<void> {
    await wait(300);
}
