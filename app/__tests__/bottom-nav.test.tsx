// One check-in per Malaysian day: once today's is saved, the centre button
// opens today's entry instead of a new check-in. The backend answers whether
// today has one; it is faked here, so no request leaves the test.
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import BottomNav from "@/components/bottom-nav";
import { getTodayCheckIn } from "@/lib/api";

jest.mock("expo-router", () => ({
    router: { push: jest.fn(), navigate: jest.fn() },
    usePathname: () => "/",
}));

jest.mock("react-native-safe-area-context", () => ({
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock("@/lib/api", () => ({
    getTodayCheckIn: jest.fn(),
}));

beforeEach(() => {
    jest.clearAllMocks();
});

async function pressCheckIn() {
    await render(<BottomNav />);
    await fireEvent.press(screen.getByText("Check in"));
}

test("Daily limit: the centre button opens today's entry once today's check-in is done", async () => {
    jest.mocked(getTodayCheckIn).mockResolvedValue({ id: "entry-1" });
    await pressCheckIn();

    expect(router.push).toHaveBeenCalledWith({
        pathname: "/day/[id]",
        params: { id: "entry-1" },
    });
});

test("Daily limit: the centre button opens the check-in flow when today has none", async () => {
    jest.mocked(getTodayCheckIn).mockResolvedValue({ id: null });
    await pressCheckIn();

    expect(router.push).toHaveBeenCalledWith("/check-in");
});

test("Daily limit: the centre button opens the check-in flow if the lookup fails", async () => {
    jest.mocked(getTodayCheckIn).mockRejectedValue(new Error("offline"));
    await pressCheckIn();

    expect(router.push).toHaveBeenCalledWith("/check-in");
});

test("Daily limit: a double tap on the centre button opens one screen", async () => {
    let answer: (today: { id: string | null }) => void = () => {};
    jest.mocked(getTodayCheckIn).mockReturnValue(
        new Promise((resolve) => {
            answer = resolve;
        }),
    );
    await render(<BottomNav />);

    // Both taps land before the backend answers. Not awaited one by one: each
    // press waits for its handler, and the handler waits for the answer.
    const first = fireEvent.press(screen.getByText("Check in"));
    const second = fireEvent.press(screen.getByText("Check in"));
    await act(async () => answer({ id: null }));
    await first;
    await second;

    expect(router.push).toHaveBeenCalledTimes(1);
});
