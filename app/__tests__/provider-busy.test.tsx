// CP-79: when the AI provider is overloaded (HTTP 503), a standard check-in
// shows the busy screen. It offers no immediate retry, since trying again
// straight away would fail the same way and use up a free key's requests.
// The entry is saved, and its day detail still offers "Generate AI response".
import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import ResponseScreen from "@/app/check-in/response";
import type { DisplayKind } from "@/types/api";

jest.mock("expo-router", () => ({
    router: { push: jest.fn(), replace: jest.fn(), dismissTo: jest.fn() },
}));

let mockKind: DisplayKind = "provider_busy";

jest.mock("@/contexts/check-in", () => ({
    useCheckIn: () => ({
        response: {
            check_in_id: "entry-1",
            created_at: "2026-12-12T10:00:00+00:00",
            outcome: "no_response",
            display: { kind: mockKind, body: null, hotlines: null, retryable: true },
        },
    }),
}));

beforeEach(() => {
    jest.clearAllMocks();
});

test("REQ_F310: a busy provider says so, and the entry is saved", async () => {
    mockKind = "provider_busy";
    await render(<ResponseScreen />);

    expect(screen.getByText("The AI service is busy right now")).toBeOnTheScreen();
    expect(screen.getByText(/Your check-in is safely saved/)).toBeOnTheScreen();
});

test("REQ_F310: the busy screen has no Try again, and its button goes home", async () => {
    mockKind = "provider_busy";
    await render(<ResponseScreen />);

    expect(screen.queryByText("Try again")).toBeNull();
    fireEvent.press(screen.getByText("Back to home"));
    expect(router.dismissTo).toHaveBeenCalledWith("/");
    expect(router.replace).not.toHaveBeenCalled();
});

test("REQ_F312: any other failed generation still offers Try again", async () => {
    mockKind = "generation_failed";
    await render(<ResponseScreen />);

    fireEvent.press(screen.getByText("Try again"));
    expect(router.replace).toHaveBeenCalledWith({
        pathname: "/check-in/processing",
        params: { retry: "entry-1" },
    });
});
