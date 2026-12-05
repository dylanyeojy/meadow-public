import { useState } from "react";
import { CheckInDraft, CheckInContext } from "@/contexts/check-in";
import { Stack } from "expo-router";
import { CheckInResponse } from "@/types/api";
import { takePendingResponse } from "@/lib/pending-response";

export default function CheckInLayout() {
    const [draft, setDraft] = useState<CheckInDraft>({
        mood: null,
        sleep_quality: null,
        anxiety: null,
        social_connectedness: null,
        journal_text: "",
        template_used: null,
        sections: [],
    });

    // A retry from day detail arrives with its result already in hand
    const [response, setResponse] = useState<CheckInResponse | null>(
        takePendingResponse,
    );

    function update(changes: Partial<CheckInDraft>) {
        setDraft({ ...draft, ...changes });
    }

    return (
        <CheckInContext.Provider
            value={{
                draft: draft,
                update: update,
                response: response,
                setResponse: setResponse,
            }}
        >
            <Stack screenOptions={{ headerShown: false }} />
        </CheckInContext.Provider>
    );
}
