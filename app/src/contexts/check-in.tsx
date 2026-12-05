import { CheckInResponse } from "@/types/api";
import { createContext, useContext } from "react";

export type CheckInDraft = {
    mood: number | null;
    sleep_quality: number | null;
    anxiety: number | null;
    social_connectedness: number | null;
    journal_text: string; // what is sent: built from the sections with a template
    template_used: string | null;
    sections: string[]; // the user's writing under each template heading (CP-70)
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

// CP-68: only the user's own words count towards the 10-word minimum
// (REQ_F204). With a template, that is the words in its boxes; the fixed
// headings are not counted (CP-70).
export function countSectionWords(sections: string[]): number {
    let total = 0;
    for (const section of sections) {
        total += countWords(section);
    }
    return total;
}

// The journal text sent for a template entry: the intro, then each heading
// with what the user wrote under it, a blank line between them (CP-70).
// The headings stay in, so the classifier reads the entry as written
// (CP-68), and day detail shows it the same way.
export function composeJournal(
    intro: string | null,
    headings: string[],
    sections: string[],
): string {
    const parts: string[] = [];
    if (intro !== null) {
        parts.push(intro);
    }
    headings.forEach((heading, index) => {
        const written = (sections[index] ?? "").trim();
        if (written === "") {
            parts.push(heading);
        } else {
            parts.push(`${heading}\n${written}`);
        }
    });
    return parts.join("\n\n");
}
