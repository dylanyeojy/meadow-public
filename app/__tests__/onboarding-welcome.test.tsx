// REQ_F105: onboarding shows the non-diagnostic disclaimer, including that
// journal text goes to Google Gemini, an external AI provider, and what its
// free tier may do with it (PR-12, LLM-13), and the user cannot go on
// until they accept it.
import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";
import OnboardingWelcomeScreen from "@/app/onboarding/welcome";

jest.mock("expo-router", () => ({
    router: { push: jest.fn(), back: jest.fn() },
}));

beforeEach(() => {
    jest.clearAllMocks();
});

test("REQ_F105: the disclaimer covers diagnosis and the AI provider", async () => {
    await render(<OnboardingWelcomeScreen />);

    expect(screen.getByText("not a diagnostic tool")).toBeOnTheScreen();
    expect(
        screen.getByText(/journal text is sent securely to Google Gemini, an external AI provider/),
    ).toBeOnTheScreen();
});

test("REQ_F105: the disclaimer says the free tier may be used and read by Google", async () => {
    await render(<OnboardingWelcomeScreen />);

    expect(
        screen.getByText(/On Gemini's free tier, Google may use what you send to improve its products, and people at Google may read it/),
    ).toBeOnTheScreen();
});

test("REQ_F105: continue is disabled until the disclaimer is accepted", async () => {
    await render(<OnboardingWelcomeScreen />);
    const button = screen.getByRole("button", {
        name: "I understand and accept",
    });

    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(router.push).not.toHaveBeenCalled();
});

test("REQ_F105: accepting enables continue, which opens the profile step", async () => {
    await render(<OnboardingWelcomeScreen />);

    await fireEvent.press(screen.getByRole("checkbox"));
    const button = screen.getByRole("button", {
        name: "I understand and accept",
    });

    expect(screen.getByRole("checkbox")).toBeChecked();
    expect(button).toBeEnabled();
    await fireEvent.press(button);
    expect(router.push).toHaveBeenCalledWith("/onboarding/profile");
});
