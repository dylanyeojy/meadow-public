// Every call to the Meadow backend goes through this file. The app reads and
// writes data only through the backend (CP-10), so this is the one place that
// knows the backend's address and how to sign a request.
//
// The access token is read from the Supabase session on every request, never
// kept in a variable: supabase-js refreshes it before its hourly expiry, so a
// stored copy would start failing after an hour.
import { supabase } from "@/lib/supabase";
import type { CheckInDraft } from "@/contexts/check-in";
import type {
    CheckInDetail,
    CheckInResponse,
    CheckInSummary,
    DassResult,
    DassSummary,
    Memory,
    MemoryCategory,
    Profile,
    ProfileUpdate,
    Quote,
    TodayCheckIn,
} from "@/types/api";

const apiUrl = process.env.EXPO_PUBLIC_API_URL;

if (!apiUrl) {
    throw new Error("EXPO_PUBLIC_API_URL must be set in app/.env");
}

// A check-in waits on the classifier and the AI service, so it gets longer
// than the quick reads.
const READ_TIMEOUT_MS = 20_000;
const PIPELINE_TIMEOUT_MS = 60_000;

// A failed request. `status` is the HTTP status, or 0 when the backend could
// not be reached at all (no connection, wrong address, or timed out), which is
// when a screen shows the offline state.
export class ApiError extends Error {
    status: number;

    constructor(status: number, message: string) {
        super(message);
        this.status = status;
    }
}

export function isOffline(error: unknown): boolean {
    return error instanceof ApiError && error.status === 0;
}

async function request<T>(
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
    path: string,
    body?: unknown,
    timeoutMs = READ_TIMEOUT_MS,
): Promise<T> {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) {
        throw new ApiError(401, "Not signed in");
    }

    const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
    };
    if (body !== undefined) {
        headers["Content-Type"] = "application/json";
    }

    // fetch has no timeout of its own, so abort it after timeoutMs
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    let response: Response;
    try {
        response = await fetch(`${apiUrl}${path}`, {
            method,
            headers,
            body: body === undefined ? undefined : JSON.stringify(body),
            signal: controller.signal,
        });
    } catch {
        throw new ApiError(0, `${method} ${path}: backend not reachable`);
    } finally {
        clearTimeout(timer);
    }

    if (!response.ok) {
        throw new ApiError(
            response.status,
            `${method} ${path} failed with ${response.status}`,
        );
    }
    // 204 No Content, as from a delete, has no body to read
    if (response.status === 204) {
        return undefined as T;
    }
    return (await response.json()) as T;
}

// GET /profile (REQ_F106). A 404 means the account has no profile yet, so
// the sign-in gate opens onboarding.
export function getProfile(): Promise<Profile> {
    return request<Profile>("GET", "/profile");
}

// PATCH /profile: onboarding's first save creates the row, later saves send
// only what changed (REQ_F106, REQ_F107). Returns the whole profile.
export function updateProfile(changes: ProfileUpdate): Promise<Profile> {
    return request<Profile>("PATCH", "/profile", changes);
}

// PUT /profile/api-key: store the user's own Gemini (or OpenAI) key. The backend
// encrypts it before writing, and never sends it back (NF002).
export function saveApiKey(apiKey: string): Promise<{ has_api_key: boolean }> {
    return request("PUT", "/profile/api-key", { api_key: apiKey });
}

// DELETE /profile/api-key: remove the stored key
export function removeApiKey(): Promise<{ has_api_key: boolean }> {
    return request("DELETE", "/profile/api-key");
}

// DELETE /account: the account and everything in it, for good. The screen
// asks first.
export function deleteAccount(): Promise<void> {
    return request<void>("DELETE", "/account");
}

// POST /check-ins: save the entry and run the pipeline (REQ_F202 to REQ_F206).
// The ratings are all set by the time the journal's Done is enabled.
export function submitCheckIn(draft: CheckInDraft): Promise<CheckInResponse> {
    return request<CheckInResponse>(
        "POST",
        "/check-ins",
        {
            mood: draft.mood,
            sleep_quality: draft.sleep_quality,
            anxiety: draft.anxiety,
            social_connectedness: draft.social_connectedness,
            journal_text: draft.journal_text,
            template_used: draft.template_used,
        },
        PIPELINE_TIMEOUT_MS,
    );
}

// POST /check-ins/{id}/retry: run the whole pipeline again for an entry with
// no AI response (REQ_F312). 409 if it already has one.
export function retryCheckIn(id: string): Promise<CheckInResponse> {
    return request<CheckInResponse>(
        "POST",
        `/check-ins/${id}/retry`,
        undefined,
        PIPELINE_TIMEOUT_MS,
    );
}

// GET /check-ins: the history, newest first. `from` and `to` are calendar
// days as YYYY-MM-DD, both included; leave them out for everything.
export function listCheckIns(
    from?: string,
    to?: string,
): Promise<CheckInSummary[]> {
    const params = new URLSearchParams();
    if (from) {
        params.set("from", from);
    }
    if (to) {
        params.set("to", to);
    }
    const query = params.toString();
    return request<CheckInSummary[]>(
        "GET",
        query ? `/check-ins?${query}` : "/check-ins",
    );
}

// GET /check-ins/today: today's entry id, or null. One check-in per Malaysian
// day, so Home and the centre button ask the backend rather than work it out.
export function getTodayCheckIn(): Promise<TodayCheckIn> {
    return request<TodayCheckIn>("GET", "/check-ins/today");
}

// GET /check-ins/{id}: one past entry for day detail
export function getCheckIn(id: string): Promise<CheckInDetail> {
    return request<CheckInDetail>("GET", `/check-ins/${id}`);
}

// DELETE /check-ins/{id}: remove one entry for good
export function deleteCheckIn(id: string): Promise<void> {
    return request<void>("DELETE", `/check-ins/${id}`);
}

// GET /memories: every stored fact, active and historical, newest first
// (REQ_F501). The screen splits the two tabs itself.
export function listMemories(): Promise<Memory[]> {
    return request<Memory[]>("GET", "/memories");
}

// PATCH /memories/{id}: the user's own edit of an active fact (REQ_F502).
// Returns the fact as saved.
export function editMemory(
    id: string,
    changes: { fact_text?: string; category?: MemoryCategory },
): Promise<Memory> {
    return request<Memory>("PATCH", `/memories/${id}`, changes);
}

// POST /memories/{id}/archive: active to historical (CP-53)
export function archiveMemory(id: string): Promise<Memory> {
    return request<Memory>("POST", `/memories/${id}/archive`);
}

// POST /memories/{id}/restore: historical back to active (REQ_F505)
export function restoreMemory(id: string): Promise<Memory> {
    return request<Memory>("POST", `/memories/${id}/restore`);
}

// DELETE /memories/{id}: a historical fact, for good. The screen asks first
// (REQ_F503).
export function deleteMemory(id: string): Promise<void> {
    return request<void>("DELETE", `/memories/${id}`);
}

// POST /dass21: the 21 answers, 0 to 3 each, in question order. The server
// scores them, saves the result and writes its AI response, which takes as
// long as a check-in's (DASS-3, DASS-5).
export function submitDass(answers: number[]): Promise<DassResult> {
    return request<DassResult>(
        "POST",
        "/dass21",
        { answers },
        PIPELINE_TIMEOUT_MS,
    );
}

// GET /dass21: every result, newest first, for Stats and More (DASS-10)
export function listDass(): Promise<DassSummary[]> {
    return request<DassSummary[]>("GET", "/dass21");
}

// GET /dass21/{id}: one result for screen 27
export function getDass(id: string): Promise<DassResult> {
    return request<DassResult>("GET", `/dass21/${id}`);
}

// POST /dass21/{id}/retry: write a missing AI response (DASS-6). 409 if one
// exists.
export function retryDass(id: string): Promise<DassResult> {
    return request<DassResult>(
        "POST",
        `/dass21/${id}/retry`,
        undefined,
        PIPELINE_TIMEOUT_MS,
    );
}

// GET /quotes: the user's quotes, in the order added (PR-9)
export function listQuotes(): Promise<Quote[]> {
    return request<Quote[]>("GET", "/quotes");
}

// POST /quotes: add a quote (PR-10)
export function addQuote(quoteText: string): Promise<Quote> {
    return request<Quote>("POST", "/quotes", { quote_text: quoteText });
}

// PATCH /quotes/{id}: edit a quote in place, a starter quote included
export function editQuote(id: string, quoteText: string): Promise<Quote> {
    return request<Quote>("PATCH", `/quotes/${id}`, { quote_text: quoteText });
}

// DELETE /quotes/{id}: remove a quote, a starter quote included
export function removeQuote(id: string): Promise<void> {
    return request<void>("DELETE", `/quotes/${id}`);
}
