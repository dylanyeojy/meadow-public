// The Supabase client, used for sign-in only (CP-10). Every read and write
// of data goes through the backend, which receives the user's access token
// from this client's session.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, processLock } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error(
        "EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be set in app/.env",
    );
}

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
    auth: {
        // Keep the session on the phone so the user stays signed in between
        // launches. The web build falls back to the browser's localStorage.
        ...(Platform.OS !== "web" ? { storage: AsyncStorage } : {}),
        autoRefreshToken: true,
        persistSession: true,
        // Only web sign-in redirects put a session in the URL.
        detectSessionInUrl: false,
        lock: processLock,
    },
});

// Refresh the access token only while the app is in the foreground.
// Registered once, when this file is first imported.
if (Platform.OS !== "web") {
    AppState.addEventListener("change", (state) => {
        if (state === "active") {
            supabase.auth.startAutoRefresh();
        } else {
            supabase.auth.stopAutoRefresh();
        }
    });
}
