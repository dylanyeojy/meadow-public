import { Stack } from "expo-router";

// The DASS-21 flow: introduction (22a), questions (22) and results (27).
// It stays apart from the check-in flow, as §3.3.9 requires.
export default function DassLayout() {
    return <Stack screenOptions={{ headerShown: false }} />;
}
