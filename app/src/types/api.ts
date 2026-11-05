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
