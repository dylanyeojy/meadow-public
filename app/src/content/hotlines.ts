// Fixed content, never generated (REQ_F404), so it shows with or without an
// API key. The crisis screens carry exactly the first two (REQ_F403); Talian
// Kasih is in the directory only (decision 5 in 10).

export type DirectoryEntry = {
    name: string;
    number: string;
    note: string;
};

export const CRISIS_LINES: DirectoryEntry[] = [
    {
        name: "MIASA Crisis Helpline",
        number: "1800-180-066",
        note: "Open 24 hours",
    },
    { name: "Befrienders KL", number: "03-7627 2929", note: "Open 24 hours" },
];

export const EMOTIONAL_SUPPORT_LINES: DirectoryEntry[] = [
    {
        name: "Talian Kasih",
        number: "15999",
        note: "Open 24 hours · WhatsApp available",
    },
];
