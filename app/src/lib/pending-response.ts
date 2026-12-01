import type { CheckInResponse } from "@/types/api";

// Hands a retry's result from day detail (screen 19b) to the response
// screens, which read it from the check-in flow's context. Day detail puts
// the result here and opens /check-in/response; the check-in layout takes it
// as its starting response. Taking it clears it, so it is shown once.
let pending: CheckInResponse | null = null;

export function setPendingResponse(response: CheckInResponse) {
    pending = response;
}

export function takePendingResponse(): CheckInResponse | null {
    const response = pending;
    pending = null;
    return response;
}
