// Fake GET /dass21 results, newest first, so Stats and screen 27 can be
// built before the backend exists (CP-40). Shaped like
// .claude/09-api-contracts.md. Deleted once the real API is connected.
// Doubled scores are always even.

import { DASS_BANDS, DassSubscaleName } from "@/lib/dass21";
import type { DassBand, DassResult, DassSubscale } from "@/types/api";

export const dassHistory: DassResult[] = [
    {
        id: "mock-dass-3",
        created_at: "2026-11-04T13:00:00Z",
        depression: { score: 8, band: "normal" },
        anxiety: { score: 12, band: "moderate" },
        stress: { score: 14, band: "normal" },
        ai_response:
            "Since your check on 19 October, all three scores have come down a little, and depression and stress are back in the normal band. Anxiety is still the highest of the three this week.",
        ai_status: "complete",
        show_support: false,
    },
    {
        id: "mock-dass-2",
        created_at: "2026-10-19T12:30:00Z",
        depression: { score: 10, band: "mild" },
        anxiety: { score: 14, band: "moderate" },
        stress: { score: 18, band: "mild" },
        ai_response: null,
        ai_status: "generation_failed",
        show_support: false,
    },
    {
        id: "mock-dass-1",
        created_at: "2026-09-28T14:10:00Z",
        depression: { score: 12, band: "mild" },
        anxiety: { score: 8, band: "mild" },
        stress: { score: 20, band: "moderate" },
        ai_response:
            "Stress moved the most since your first check, from normal to moderate. Depression and anxiety rose a little, into the mild band.",
        ai_status: "complete",
        show_support: false,
    },
    {
        id: "mock-dass-0",
        created_at: "2026-09-07T13:40:00Z",
        depression: { score: 6, band: "normal" },
        anxiety: { score: 6, band: "normal" },
        stress: { score: 12, band: "normal" },
        ai_response:
            "This is your first check, so there is nothing to compare it with yet. All three scores sit in the normal band for this week.",
        ai_status: "complete",
        show_support: false,
    },
];

function wait(milliseconds: number) {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

// Fake GET /dass21/{id}
export function fakeGetDass(id: string): DassResult | null {
    return dassHistory.find((result) => result.id === id) ?? null;
}

// Which subscale each item belongs to, in item order. The server's job,
// copied here only so the mock can score.
const ITEM_SUBSCALES: DassSubscaleName[] = [
    "stress",
    "anxiety",
    "depression",
    "anxiety",
    "depression",
    "stress",
    "anxiety",
    "stress",
    "anxiety",
    "depression",
    "stress",
    "stress",
    "depression",
    "stress",
    "anxiety",
    "depression",
    "depression",
    "stress",
    "anxiety",
    "anxiety",
    "depression",
];

function score(answers: number[], subscale: DassSubscaleName): DassSubscale {
    let sum = 0;
    answers.forEach((answer, index) => {
        if (ITEM_SUBSCALES[index] === subscale) sum += answer;
    });
    const doubled = sum * 2;
    const band: DassBand =
        DASS_BANDS.find((entry) => doubled <= entry.top[subscale])?.band ??
        "extremely_severe";
    return { score: doubled, band };
}

// Fake POST /dass21: scores the 21 answers (0 to 3 each) and saves the
// result to the front of the list. Returns the new result's id.
export async function fakeSubmitDass(answers: number[]): Promise<string> {
    await wait(300);
    const depression = score(answers, "depression");
    const anxiety = score(answers, "anxiety");
    const stress = score(answers, "stress");
    const severe = [depression, anxiety, stress].some(
        (subscale) =>
            subscale.band === "severe" || subscale.band === "extremely_severe",
    );
    const result: DassResult = {
        id: `mock-dass-${Date.now()}`,
        created_at: new Date().toISOString(),
        depression,
        anxiety,
        stress,
        ai_response:
            "These numbers describe how this past week has felt in your answers. Your next check will show how they move from here.",
        ai_status: "complete",
        show_support: severe,
    };
    dassHistory.unshift(result);
    return result.id;
}

// Fake POST /dass21/{id}/retry. Always fails until the backend exists.
export async function fakeRetryDass(id: string): Promise<string> {
    await wait(2500);
    throw new Error(`No backend yet to retry ${id}`);
}
