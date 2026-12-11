// The launch fade (decision 48 in 10, CP-77): Android's splash fade is
// shortened to 250ms in a built APK, and never set in Expo Go, where
// expo-splash-screen would print a warning on every launch.
import * as SplashScreen from "expo-splash-screen";
import { isRunningInExpoGo } from "expo";
import { configureLaunchFade } from "@/lib/launch-fade";

jest.mock("expo-splash-screen", () => ({ setOptions: jest.fn() }));
jest.mock("expo", () => ({ isRunningInExpoGo: jest.fn() }));

const inExpoGo = isRunningInExpoGo as jest.Mock;

beforeEach(() => {
    jest.clearAllMocks();
});

test("in a built app the splash fades out over 250ms", () => {
    inExpoGo.mockReturnValue(false);

    configureLaunchFade();

    expect(SplashScreen.setOptions).toHaveBeenCalledWith({ duration: 250 });
});

test("in Expo Go the fade is left alone, so no warning is printed", () => {
    inExpoGo.mockReturnValue(true);

    configureLaunchFade();

    expect(SplashScreen.setOptions).not.toHaveBeenCalled();
});
