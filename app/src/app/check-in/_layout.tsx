import { useState } from "react";
import { CheckInDraft, CheckInContext } from "@/contexts/check-in";
import { Stack } from "expo-router";
import { CheckInResponse } from "@/types/api";

export default function CheckInLayout() {
    const [draft, setDraft] = useState<CheckInDraft>({
        mood: null,
        sleep_quality: null,
        anxiety: null,
        social_connectedness: null,
        journal_text: "",
        template_used: null,
    });

    const [response, setResponse] = useState<CheckInResponse | null>(null);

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
