// One check-in per Malaysian day: the hook behind Home's "You've checked in
// today" line. Home never shows a blank slot when the backend can't be
// reached, and it asks again when the app comes back to the foreground, so
// a morning open after last night's check-in shows the card again. The
// backend is faked, so no request leaves the test.
import { AppState, type AppStateStatus } from "react-native";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { getTodayCheckIn } from "@/lib/api";
import { useTodayCheckIn } from "@/lib/use-today-check-in";

// Focus runs the callback once, as when Home first comes into view
jest.mock("expo-router", () => ({
    useFocusEffect: (callback: () => void) =>
        jest.requireActual("react").useEffect(callback, [callback]),
}));

jest.mock("@/lib/api", () => ({
    getTodayCheckIn: jest.fn(),
}));

let appStateListener: (state: AppStateStatus) => void = () => {};

beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(AppState, "addEventListener").mockImplementation(
        (_event, listener) => {
            appStateListener = listener as (state: AppStateStatus) => void;
            return { remove: jest.fn() } as never;
        },
    );
});

test("Daily limit: a failed first ask gives null, so Home shows its card", async () => {
    jest.mocked(getTodayCheckIn).mockRejectedValue(new Error("offline"));
    const { result } = await renderHook(() => useTodayCheckIn());

    await waitFor(() => expect(result.current).toBeNull());
});

test("Daily limit: a failed refresh keeps the answer already shown", async () => {
    jest.mocked(getTodayCheckIn).mockResolvedValueOnce({ id: "entry-1" });
    const { result } = await renderHook(() => useTodayCheckIn());
    await waitFor(() => expect(result.current).toBe("entry-1"));

    jest.mocked(getTodayCheckIn).mockRejectedValueOnce(new Error("offline"));
    await act(async () => appStateListener("active"));

    expect(getTodayCheckIn).toHaveBeenCalledTimes(2);
    expect(result.current).toBe("entry-1");
});

test("Daily limit: coming back to the foreground asks again", async () => {
    // Checked in last night; the app reopens the next morning
    jest.mocked(getTodayCheckIn).mockResolvedValueOnce({ id: "entry-1" });
    const { result } = await renderHook(() => useTodayCheckIn());
    await waitFor(() => expect(result.current).toBe("entry-1"));

    jest.mocked(getTodayCheckIn).mockResolvedValueOnce({ id: null });
    await act(async () => appStateListener("active"));

    expect(result.current).toBeNull();
});
