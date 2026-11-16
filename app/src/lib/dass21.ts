import type { DassBand } from "@/types/api";

// The DASS-21 as published by Lovibond and Lovibond (1995). The wording and
// order are the instrument's own, so scores stay comparable with its norms:
// check any change against an official copy. Display only: scoring is done
// on the server (09-api-contracts.md).
export const DASS_ITEMS = [
    "I found it hard to wind down.",
    "I was aware of dryness of my mouth.",
    "I couldn't seem to experience any positive feeling at all.",
    "I experienced breathing difficulty (e.g. excessively rapid breathing, breathlessness in the absence of physical exertion).",
    "I found it difficult to work up the initiative to do things.",
    "I tended to over-react to situations.",
    "I experienced trembling (e.g. in the hands).",
    "I felt that I was using a lot of nervous energy.",
    "I was worried about situations in which I might panic and make a fool of myself.",
    "I felt that I had nothing to look forward to.",
    "I found myself getting agitated.",
    "I found it difficult to relax.",
    "I felt down-hearted and blue.",
    "I was intolerant of anything that kept me from getting on with what I was doing.",
    "I felt I was close to panic.",
    "I was unable to become enthusiastic about anything.",
    "I felt I wasn't worth much as a person.",
    "I felt that I was rather touchy.",
    "I was aware of the action of my heart in the absence of physical exertion (e.g. sense of heart rate increase, heart missing a beat).",
    "I felt scared without any good reason.",
    "I felt that life was meaningless.",
] as const;

// Scored 0 to 3, listed in the published order, lowest first (decision 21)
export const DASS_OPTIONS = [
    "Did not apply to me at all",
    "Applied to me to some degree, or some of the time",
    "Applied to me to a considerable degree, or a good part of time",
    "Applied to me very much, or most of the time",
] as const;

export type DassSubscaleName = "depression" | "anxiety" | "stress";

// The published severity bands on the doubled 0 to 42 scale, with the top
// score of each band. Shown on screen 27's info sheet and band bars; the
// band itself always comes from the server.
export const DASS_BANDS: {
    band: DassBand;
    label: string;
    top: Record<DassSubscaleName, number>;
}[] = [
    {
        band: "normal",
        label: "Normal",
        top: { depression: 9, anxiety: 7, stress: 14 },
    },
    {
        band: "mild",
        label: "Mild",
        top: { depression: 13, anxiety: 9, stress: 18 },
    },
    {
        band: "moderate",
        label: "Moderate",
        top: { depression: 20, anxiety: 14, stress: 25 },
    },
    {
        band: "severe",
        label: "Severe",
        top: { depression: 27, anxiety: 19, stress: 33 },
    },
    {
        band: "extremely_severe",
        label: "Extremely severe",
        top: { depression: 42, anxiety: 42, stress: 42 },
    },
];

export function bandLabel(band: DassBand): string {
    return DASS_BANDS.find((entry) => entry.band === band)?.label ?? "";
}

// Normal and Mild are sage; Moderate and above are ochre (decision 22)
export function isRaised(band: DassBand): boolean {
    return band !== "normal" && band !== "mild";
}

// How a band reads in the info sheet's table, such as "10–13" or "28+".
// The en dash is a numeric range, which the house style allows.
export function bandRange(index: number, subscale: DassSubscaleName): string {
    const bottom = index === 0 ? 0 : DASS_BANDS[index - 1].top[subscale] + 1;
    if (index === DASS_BANDS.length - 1) {
        return `${bottom}+`;
    }
    return `${bottom}–${DASS_BANDS[index].top[subscale]}`;
}
