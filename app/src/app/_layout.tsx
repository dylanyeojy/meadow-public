import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import { useEffect } from "react";
import { Href, Stack } from "expo-router";
import { SessionProvider, Stage, useSession } from "@/contexts/session";
import { configureLaunchFade } from "@/lib/launch-fade";

SplashScreen.preventAutoHideAsync();
configureLaunchFade();

export default function RootLayout() {
    const [loaded, error] = useFonts([
        {
            fontFamily: "PlusJakartaSans",
            fontDefinitions: [
                {
                    path: require("@/assets/fonts/PlusJakartaSans-Regular.ttf"),
                    weight: 400,
                },
                {
                    path: require("@/assets/fonts/PlusJakartaSans-Medium.ttf"),
                    weight: 500,
                },
                {
                    path: require("@/assets/fonts/PlusJakartaSans-SemiBold.ttf"),
                    weight: 600,
                },
                {
                    path: require("@/assets/fonts/PlusJakartaSans-Bold.ttf"),
                    weight: 700,
                },
            ],
        },
        {
            fontFamily: "Lora",
            fontDefinitions: [
                { path: require("@/assets/fonts/Lora.ttf"), weight: 400 },
                {
                    path: require("@/assets/fonts/Lora-Italic.ttf"),
                    weight: 400,
                    style: "italic",
                },
            ],
        },
    ]);

    return (
        <SessionProvider>
            <Gate fontsReady={loaded || error !== null} />
        </SessionProvider>
    );
}

// Where each stage starts. Every group below sends anyone who is not allowed
// in back here, so a stale link or the back button cannot cross the gate.
const ENTRY: Record<Exclude<Stage, "loading">, Href> = {
    signedOut: "/login",
    onboarding: "/onboarding/welcome",
    app: "/",
    offline: "/offline",
};

// The sign-in gate. The splash screen stays up until the fonts are loaded
// and the session and profile have been read, so no screen flashes past on
// the way to the right one. When the stage changes (signing in, finishing
// onboarding, signing out) the screens of the old stage are removed and the
// new stage's entry opens.
function Gate({ fontsReady }: { fontsReady: boolean }) {
    const { stage } = useSession();
    const ready = fontsReady && stage !== "loading";

    useEffect(() => {
        if (ready) {
            SplashScreen.hideAsync();
        }
    }, [ready]);

    if (!ready) {
        return null;
    }

    const entry = ENTRY[stage];

    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Protected guard={stage === "app"} redirectTo={entry}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="check-in" />
                <Stack.Screen name="day/[id]" />
                <Stack.Screen name="dass" />
                <Stack.Screen name="memory" />
                <Stack.Screen name="profile" />
                <Stack.Screen name="reminders" />
            </Stack.Protected>
            <Stack.Protected guard={stage === "signedOut"} redirectTo={entry}>
                <Stack.Screen name="login" />
                <Stack.Screen name="register" />
            </Stack.Protected>
            <Stack.Protected guard={stage === "onboarding"} redirectTo={entry}>
                <Stack.Screen name="onboarding/welcome" />
                <Stack.Screen name="onboarding/profile" />
                <Stack.Screen name="onboarding/reminders" />
            </Stack.Protected>
            <Stack.Protected guard={stage === "offline"} redirectTo={entry}>
                <Stack.Screen name="offline" />
            </Stack.Protected>
            {/* Open at every stage: the offline screen links here, and the
                hotlines must always be reachable */}
            <Stack.Screen name="crisis-resources" />
        </Stack>
    );
}
