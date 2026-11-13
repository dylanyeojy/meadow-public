// Fake GET /memories, so screen 26 can be built before the backend exists
// (CP-40). Shaped like .claude/09-api-contracts.md. Deleted once the real
// API is connected. Dates live in the fact text itself (MEM-3).

import type { Memory } from "@/types/api";

function fact(
    id: string,
    fact_text: string,
    category: Memory["category"],
    status: Memory["status"],
    updated_at: string,
): Memory {
    return {
        id: `mock-memory-${id}`,
        fact_text,
        category,
        status,
        created_at: updated_at,
        updated_at,
    };
}

export const mockMemories: Memory[] = [
    fact(
        "1",
        "Has a statistics exam on 21 November 2026",
        "temporary",
        "active",
        "2026-11-12T13:10:00Z",
    ),
    fact(
        "2",
        "Has a big assignment deadline this month",
        "temporary",
        "active",
        "2026-11-09T14:00:00Z",
    ),
    fact(
        "3",
        "Is helping a friend move flat this weekend",
        "temporary",
        "active",
        "2026-11-06T12:30:00Z",
    ),
    fact(
        "4",
        "Finds walking after lunch helps",
        "durable",
        "active",
        "2026-11-11T05:20:00Z",
    ),
    fact(
        "5",
        "Lives away from family in KL",
        "durable",
        "active",
        "2026-10-28T13:45:00Z",
    ),
    fact(
        "6",
        "Prefers gentle, low-pressure nudges",
        "durable",
        "active",
        "2026-10-20T11:00:00Z",
    ),
    fact(
        "7",
        "Plays badminton with coursemates on Thursday evenings, and usually feels better afterwards",
        "durable",
        "active",
        "2026-10-15T12:00:00Z",
    ),
    fact(
        "8",
        "Exam block finished in May",
        "temporary",
        "historical",
        "2026-06-02T10:00:00Z",
    ),
    fact(
        "9",
        "Was training for a fun run in March",
        "temporary",
        "historical",
        "2026-04-01T09:00:00Z",
    ),
    fact(
        "10",
        "Roommate moved out over the winter break",
        "temporary",
        "historical",
        "2026-02-10T08:30:00Z",
    ),
];
