// The key section names where to get a free Gemini key: the words "Google AI
// Studio" are a link that opens its API key page (CP-79). Only those words
// open it, so this link is the one exception to the 44px tap target rule.
import { Linking } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import ProfileScreen from "@/app/profile";

jest.mock("expo-router", () => ({
    router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
}));

jest.mock("@/lib/supabase", () => ({
    supabase: { auth: { signOut: jest.fn() } },
}));

jest.mock("@/lib/api", () => ({
    deleteAccount: jest.fn(),
    removeApiKey: jest.fn(),
    saveApiKey: jest.fn(),
    updateProfile: jest.fn(),
}));

jest.mock("@/contexts/session", () => ({
    useSession: () => ({ setProfile: jest.fn() }),
    useProfile: () => ({
        name: "Dylan",
        university: null,
        course: null,
        year_of_study: null,
        has_api_key: false,
    }),
}));

test("LLM-13: tapping Google AI Studio opens its API key page", async () => {
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    await render(<ProfileScreen />);

    fireEvent.press(screen.getByText("Google AI Studio"));
    expect(openURL).toHaveBeenCalledWith("https://aistudio.google.com/apikey");
});

test("the key section names both things the key is for", async () => {
    await render(<ProfileScreen />);

    expect(
        screen.getByText(/to receive AI responses to your check-ins and DASS-21 results\./),
    ).toBeOnTheScreen();
});
