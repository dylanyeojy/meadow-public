// Fake quotes, so Home and Reminders can be built before the /quotes
// endpoints exist (CP-40). Deleted once they are connected.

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
