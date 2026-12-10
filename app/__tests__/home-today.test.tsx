// One check-in per Malaysian day: once today's is saved, Home's check-in card
// gives way to one line. The backend decides what today is; these tests fake
// its answer through the hook, so no request leaves the test.
import { render, screen } from "@testing-library/react-native";
import HomeScreen from "@/app/(tabs)/index";
import { useTodayCheckIn } from "@/lib/use-today-check-in";

jest.mock("expo-router", () => ({
    router: { push: jest.fn(), navigate: jest.fn() },
}));

jest.mock("@/lib/use-today-check-in", () => ({
    useTodayCheckIn: jest.fn(),
}));

jest.mock("@/lib/use-check-in-history", () => ({
    useCheckInHistory: () => ({ entries: [], failed: false, reload: jest.fn() }),
}));

jest.mock("@/lib/use-quotes", () => ({
    useQuotes: () => [],
}));

jest.mock("@/contexts/session", () => ({
    useProfile: () => ({ name: "Aina Tan", has_api_key: true }),
}));

// The chart and the key prompt are not what these tests are about, and the
// prompt reads phone storage, which Jest does not have
jest.mock("@/components/trend-chart", () => ({
    TrendChart: () => null,
}));

jest.mock("@/components/key-prompt", () => ({
    KeyPrompt: () => null,
}));

const CARD = "Ready to check in?";
const DONE = "You've checked in today. See you tomorrow.";

beforeEach(() => {
    jest.clearAllMocks();
});

test("Daily limit: Home shows the check-in card when today has no check-in", async () => {
    jest.mocked(useTodayCheckIn).mockReturnValue(null);
    await render(<HomeScreen />);

    expect(screen.getByText(CARD)).toBeOnTheScreen();
    expect(screen.queryByText(DONE)).toBeNull();
});

test("Daily limit: after today's check-in, the card gives way to one line", async () => {
    jest.mocked(useTodayCheckIn).mockReturnValue("entry-1");
    await render(<HomeScreen />);

    expect(screen.getByText(DONE)).toBeOnTheScreen();
    expect(screen.queryByText(CARD)).toBeNull();
});

test("Daily limit: Home shows neither while today is still loading", async () => {
    jest.mocked(useTodayCheckIn).mockReturnValue(undefined);
    await render(<HomeScreen />);

    expect(screen.queryByText(CARD)).toBeNull();
    expect(screen.queryByText(DONE)).toBeNull();
});
