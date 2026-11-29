// Fake POST /check-ins responses, one per response screen (10 to 16), so the
// front end can be built before the backend exists (CP-40). Shaped exactly
// like .claude/09-api-contracts.md. Deleted once the real API is connected.
//
// None of these carries a label, score or route: the app is told which
// screen to draw through display.kind and nothing else.

import { CheckInDraft } from "@/contexts/check-in";
import type { CheckInResponse, Hotline } from "@/types/api";

// Fixed content, never generated (REQ_F404). Exactly two on the crisis path
// (REQ_F403); Talian Kasih belongs to the crisis directory only.
const crisisHotlines: Hotline[] = [
    {
        name: "MIASA Crisis Helpline",
        number: "1800-180-066",
        hours: "24 hours · free and confidential",
    },
    {
        name: "Befrienders KL",
        number: "03-7627 2929",
        hours: "24 hours · emotional support",
    },
];

// Screen 10, standard path
export const standardResponse: CheckInResponse = {
    check_in_id: "mock-standard",
    created_at: "2026-11-06T09:30:00Z",
    outcome: "complete",
    display: {
        kind: "response",
        body: "It sounds like today was a steady one, even with the deadline sitting in the background. Taking that walk between study blocks was a kind thing to do for yourself, and it seems to have helped you settle. It's okay if tomorrow feels busier. A small idea: try the same 10-minute walk before your next study block.",
    },
};

// Screen 11, heightened-caution path
export const heightenedResponse: CheckInResponse = {
    check_in_id: "mock-heightened",
    created_at: "2026-11-06T09:30:00Z",
    outcome: "complete",
    display: {
        kind: "response_gentle",
        body: "Thank you for being honest about how hard the last few nights have been. Not sleeping well can make everything else feel heavier, so it makes sense that today felt like a lot. You don't have to sort it all out at once. A small idea: tonight, put your phone across the room ten minutes before bed. If it would help to talk to someone, the support resources below are there whenever you need them.",
    },
};

// Screen 15, crisis path, safety message generated
export const crisisResponse: CheckInResponse = {
    check_in_id: "mock-crisis",
    created_at: "2026-11-06T09:30:00Z",
    outcome: "complete",
    display: {
        kind: "crisis",
        body: "What you wrote matters, and reaching out is a strong thing to do. People are ready to talk with you right now, any hour.",
        hotlines: crisisHotlines,
    },
};

// Screen 16, static crisis layout: generation failed or no key saved
// (REQ_F405). Same kind as screen 15; the null body is the difference.
export const staticCrisisResponse: CheckInResponse = {
    check_in_id: "mock-static-crisis",
    created_at: "2026-11-06T09:30:00Z",
    outcome: "no_response",
    display: {
        kind: "crisis",
        body: null,
        hotlines: crisisHotlines,
        retryable: true,
    },
};

// Screen 12, classifier service down (REQ_F311)
export const classificationUnavailableResponse: CheckInResponse = {
    check_in_id: "mock-classification-unavailable",
    created_at: "2026-11-06T09:30:00Z",
    outcome: "no_response",
    display: {
        kind: "classification_unavailable",
        body: null,
        retryable: true,
    },
};

// Screen 12 as well, generation failed on the standard path (REQ_F310)
export const generationFailedResponse: CheckInResponse = {
    check_in_id: "mock-generation-failed",
    created_at: "2026-11-06T09:30:00Z",
    outcome: "no_response",
    display: {
        kind: "generation_failed",
        body: null,
        retryable: true,
    },
};

// Screen 14, generation failed on the heightened path (REQ_F310)
export const supportiveFallbackResponse: CheckInResponse = {
    check_in_id: "mock-supportive-fallback",
    created_at: "2026-11-06T09:30:00Z",
    outcome: "no_response",
    display: {
        kind: "supportive_fallback",
        body: null,
        retryable: true,
    },
};

// Screen 13, no API key saved, non-crisis path
export const noApiKeyResponse: CheckInResponse = {
    check_in_id: "mock-no-api-key",
    created_at: "2026-11-06T09:30:00Z",
    outcome: "no_response",
    display: {
        kind: "no_api_key",
        body: null,
        retryable: true,
    },
};

function wait(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fakeSubmitCheckIn(
    draft: CheckInDraft,
): Promise<CheckInResponse> {
    await wait(5500);
    return heightenedResponse;
}
