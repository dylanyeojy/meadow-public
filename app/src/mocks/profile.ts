// Fake GET /profile and quotes, so Home can be built before the backend
// exists (CP-40). Deleted once the real API is connected.

export const mockProfile = {
    name: "Dylan",
    has_api_key: true,
};

// Built-in quotes from the design, plus the user's own once they add some
export const mockQuotes = [
    "You are allowed to be both a masterpiece and a work in progress at the same time.",
    "Rest is productive too.",
    "One small step still counts.",
    "You've done hard things before.",
];
