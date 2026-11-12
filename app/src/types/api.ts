export type DisplayKind =
    | "response"
    | "response_gentle"
    | "crisis"
    | "classification_unavailable"
    | "generation_failed"
    | "supportive_fallback"
    | "no_api_key";

export type Hotline = {
    name: string;
    number: string;
    hours: string;
};

export type Display = {
    kind: DisplayKind;
    body: string | null;
    hotlines?: Hotline[];
    retryable?: boolean;
};

export type CheckInResponse = {
    check_in_id: string;
    created_at: string;
    outcome: "complete" | "no_response";
    display: Display;
};

// One entry from GET /check-ins, the calendar's history listing.
// Raw ratings only, exactly as the user entered them.
export type CheckInSummary = {
    id: string;
    created_at: string;
    mood: number;
    sleep_quality: number;
    anxiety: number;
    social_connectedness: number;
    has_response: boolean;
};

// GET /check-ins/{id}, the day detail. The response comes in the same
// display shape as a live check-in; retryable is true when there is none.
export type CheckInDetail = {
    id: string;
    created_at: string;
    mood: number;
    sleep_quality: number;
    anxiety: number;
    social_connectedness: number;
    journal_text: string;
    display: Display;
};
