import { CheckInResponse } from "@/types/api";
import { createContext, useContext } from "react";

export type CheckInDraft = {
    mood: number | null;
    sleep_quality: number | null;
    anxiety: number | null;
    social_connectedness: number | null;
    journal_text: string;
    template_used: string | null;
};

type CheckInBox = {
    draft: CheckInDraft;
    update: (changes: Partial<CheckInDraft>) => void;
    response: CheckInResponse | null;
    setResponse: (response: CheckInResponse) => void;
};

export const CheckInContext = createContext<CheckInBox | null>(null);

export function useCheckIn() {
    const box = useContext(CheckInContext);
    if (box === null) {
        throw new Error(
            "useCheckIn must be used inside CheckInContext.Provider",
        );
    }
    return box;
}

export function countWords(text: string): number {
    const trimmedText = text.trim();
    if (trimmedText === "") {
        return 0;
    }

    const wordCount = trimmedText.split(/\s+/).length;

    return wordCount;
}
