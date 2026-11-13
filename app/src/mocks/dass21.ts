// Fake GET /dass21 results, newest first, so Stats can be built before the
// backend exists (CP-40). Shaped like .claude/09-api-contracts.md. Deleted
// once the real API is connected. Doubled scores are always even.

import type { DassSummary } from "@/types/api";

export const dassHistory: DassSummary[] = [
    {
        id: "mock-dass-3",
        created_at: "2026-11-04T13:00:00Z",
        depression: { score: 8, band: "normal" },
        anxiety: { score: 12, band: "moderate" },
        stress: { score: 14, band: "normal" },
    },
    {
        id: "mock-dass-2",
        created_at: "2026-10-19T12:30:00Z",
        depression: { score: 10, band: "mild" },
        anxiety: { score: 14, band: "moderate" },
        stress: { score: 18, band: "mild" },
    },
    {
        id: "mock-dass-1",
        created_at: "2026-09-28T14:10:00Z",
        depression: { score: 12, band: "mild" },
        anxiety: { score: 8, band: "mild" },
        stress: { score: 20, band: "moderate" },
    },
    {
        id: "mock-dass-0",
        created_at: "2026-09-07T13:40:00Z",
        depression: { score: 6, band: "normal" },
        anxiety: { score: 6, band: "normal" },
        stress: { score: 12, band: "normal" },
    },
];
