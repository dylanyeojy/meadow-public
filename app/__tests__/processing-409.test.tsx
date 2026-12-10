// One check-in per Malaysian day: if the backend answers 409 because today's
// check-in is already saved (a second phone, or "Try again" after a submit
// that saved but timed out), the app shows today's entry, not an error. The
// backend is faked, so no request leaves the test.
import { render, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import ProcessingScreen from "@/app/check-in/processing";
import { ApiError, getTodayCheckIn, submitCheckIn } from "@/lib/api";

jest.mock("expo-router", () => ({
    router: { push: jest.fn(), replace: jest.fn(), dismissTo: jest.fn() },
    useLocalSearchParams: () => ({}),
}));

jest.mock("@/lib/api", () => {
    class ApiError extends Error {
        status: number;
        constructor(status: number, message: string) {
            super(message);
            this.status = status;
        }
    }
    return {
        ApiError,
        submitCheckIn: jest.fn(),
        retryCheckIn: jest.fn(),
        getTodayCheckIn: jest.fn(),
    };
});

jest.mock("@/contexts/check-in", () => ({
    useCheckIn: () => ({ draft: {}, setResponse: jest.fn() }),
}));

// The holding screen's motion is not what these tests are about
jest.mock("@/components/breathing", () => ({ BreathingCircles: () => null }));
jest.mock("@/components/drifting-captions", () => ({
    DriftingCaptions: () => null,
}));

beforeEach(() => {
    jest.clearAllMocks();
});

test("Daily limit: a 409 on submit opens today's entry instead of an error", async () => {
    jest.mocked(submitCheckIn).mockRejectedValue(
        new ApiError(409, "Already checked in today."),
    );
    jest.mocked(getTodayCheckIn).mockResolvedValue({ id: "entry-1" });
    await render(<ProcessingScreen />);

    await waitFor(() =>
        expect(router.push).toHaveBeenCalledWith({
            pathname: "/day/[id]",
            params: { id: "entry-1" },
        }),
    );
    expect(router.dismissTo).toHaveBeenCalledWith("/");
    expect(screen.queryByRole("button", { name: /try again/i })).toBeNull();
});

test("Daily limit: any other failure still shows the offline state", async () => {
    jest.mocked(submitCheckIn).mockRejectedValue(new ApiError(0, "offline"));
    await render(<ProcessingScreen />);

    expect(await screen.findByRole("button", { name: /try again/i })).toBeOnTheScreen();
    expect(getTodayCheckIn).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
});
