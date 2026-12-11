// The Meadow logo, the fern in the meadow (decision 48 in 10, CP-77): one
// logo for the app icon, the splash screen and the login screen's tile.
import { render, screen } from "@testing-library/react-native";
import LoginScreen from "@/app/login";
import { MeadowLogo } from "@/components/meadow-logo";

jest.mock("expo-router", () => ({
    router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
}));

jest.mock("@/lib/supabase", () => ({
    supabase: { auth: { signInWithPassword: jest.fn() } },
}));

test("the login screen's tile shows the Meadow logo", async () => {
    await render(<LoginScreen />);

    expect(screen.getByTestId("meadow-logo")).toBeOnTheScreen();
});

test("the logo is drawn at the size it is given", async () => {
    await render(<MeadowLogo size={60} />);

    const logo = screen.getByTestId("meadow-logo");
    expect(logo.props.width).toBe(60);
    expect(logo.props.height).toBe(60);
});
