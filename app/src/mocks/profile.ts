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
    has_api_key: true,
};

// Built-in quotes from the design, plus the user's own once they add some
export const mockQuotes = [
    "You are allowed to be both a masterpiece and a work in progress at the same time.",
    "Rest is productive too.",
    "One small step still counts.",
    "You've done hard things before.",
];
