// GET /profile (REQ_F106). Reminder days are Sunday first, 1 to remind
// that day. has_api_key says whether a key is stored, never the key (NF002).
export type ReminderConfig = {
    enabled: boolean;
    times: string[];
    days: number[];
};

export type Profile = {
    name: string;
    university: string | null;
    course: string | null;
    year_of_study: string | null;
    reminder_config: ReminderConfig;
    has_api_key: boolean;
};

// PATCH /profile: only the fields being changed
export type ProfileUpdate = Partial<Omit<Profile, "has_api_key">>;

export type DisplayKind =
    | "response"
    | "response_gentle"
    | "crisis"
    | "classification_unavailable"
    | "generation_failed"
    | "supportive_fallback"
    | "provider_busy"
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

// GET /check-ins/today: today's entry, if any. One check-in per Malaysian day,
// and the backend decides what today is.
export type TodayCheckIn = {
    id: string | null;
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

// DASS-21, scored on the server against the published bands. These are the
// user's own answers, never classifier output.
export type DassBand =
    "normal" | "mild" | "moderate" | "severe" | "extremely_severe";

export type DassSubscale = {
    score: number; // doubled, 0 to 42
    band: DassBand;
};

// One fact from GET /memories (REQ_F501). Durable facts last; temporary ones
// are true for now, such as an exam next week.
export type MemoryCategory = "durable" | "temporary";
export type MemoryStatus = "active" | "historical";

export type Memory = {
    id: string;
    fact_text: string;
    category: MemoryCategory;
    status: MemoryStatus;
    created_at: string;
    updated_at: string;
};

// One entry from GET /dass21, the history list on Stats
export type DassSummary = {
    id: string;
    created_at: string;
    depression: DassSubscale;
    anxiety: DassSubscale;
    stress: DassSubscale;
};

// One result from GET /dass21/{id}, for screen 27. show_support is set by
// the server from the bands, so the app holds no threshold (decision 17).
export type DassAiStatus = "complete" | "no_api_key" | "generation_failed";

export type DassResult = DassSummary & {
    ai_response: string | null;
    ai_status: DassAiStatus;
    show_support: boolean;
};

// One quote from GET /quotes (PR-9). Every user starts with five starter
// quotes, which name their author after a hyphen, and can edit or delete
// them like their own (CP-71).
export type Quote = {
    id: string;
    quote_text: string;
};
