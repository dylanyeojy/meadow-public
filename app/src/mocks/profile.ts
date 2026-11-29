// Fake GET /profile and quotes, so Home and More can be built before the backend
// exists (CP-40). Deleted once the real API is connected.

export const mockProfile = {
    name: "Dylan Yeo",
    university: "Sunway University",
    course: "Software Engineering",
    year_of_study: "3",
    // Sunday first, as in .claude/08-database-schema.md
    reminder_config: {
        enabled: true,
        times: ["09:00", "21:00"],
        days: [1, 1, 1, 1, 1, 1, 1],
    },
    has_api_key: false,
};

// GET /quotes: the built-ins, which cannot be edited, then the user's own,
// which Reminders (screen 23) can add to, edit and remove
export const builtInQuotes = [
    "You are allowed to be both a masterpiece and a work in progress at the same time.",
];

export const customQuotes = [
    { id: "mock-quote-1", text: "Rest is productive too." },
    { id: "mock-quote-2", text: "One small step still counts." },
    { id: "mock-quote-3", text: "You've done hard things before." },
];

// Every quote, for the quote of the day on Home
export const mockQuotes = [
    ...builtInQuotes,
    ...customQuotes.map((quote) => quote.text),
];
