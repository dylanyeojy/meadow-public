// The sign-in gate's state: who is signed in, their profile, and which part
// of the app they may see. The root layout shows one group of screens per
// stage, so a signed-out user can never reach a check-in, and a signed-in
// one never sees the login screen.
import {
    createContext,
    ReactNode,
    useContext,
    useEffect,
    useState,
} from "react";
import { ApiError, getProfile } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import type { Profile } from "@/types/api";

// loading: the stored session or the profile is still being read (the
// splash screen stays up). signedOut: login and register (REQ_F101,
// REQ_F103). onboarding: signed in, setup not finished (REQ_F105 to
// REQ_F107). app: everything else. offline: signed in, but the profile
// could not be read, so it is not yet known which of the last two applies.
export type Stage = "loading" | "signedOut" | "onboarding" | "app" | "offline";

type Session = {
    stage: Stage;
    // Set in the app stage, and from onboarding's profile step onwards
    profile: Profile | null;
    setProfile: (profile: Profile) => void;
    finishOnboarding: () => void;
    retry: () => void;
};

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
    // undefined until supabase-js has read the session stored on the phone
    const [userId, setUserId] = useState<string | null | undefined>(undefined);
    const [stage, setStage] = useState<Stage>("loading");
    const [profile, setProfile] = useState<Profile | null>(null);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        // Called once straight away with the stored session, then on every
        // sign-in, sign-out and hourly token refresh. Only the user id is
        // kept, so a refresh for the same user changes nothing. Nothing here
        // calls supabase-js itself: its docs warn that doing so inside this
        // callback can deadlock, so the profile is read in the effect below.
        const { data } = supabase.auth.onAuthStateChange((_event, session) => {
            setUserId(session?.user.id ?? null);
        });
        return () => data.subscription.unsubscribe();
    }, []);

    useEffect(() => {
        if (userId === undefined) {
            return;
        }
        if (userId === null) {
            setProfile(null);
            setStage("signedOut");
            return;
        }

        // A profile means onboarding was done (the row is created at its
        // profile step); 404 means it was not. Ignored if the user changed
        // while the request was out, such as signing out mid-request.
        let current = true;
        getProfile()
            .then((saved) => {
                if (current) {
                    setProfile(saved);
                    setStage("app");
                }
            })
            .catch((error) => {
                if (!current) {
                    return;
                }
                if (error instanceof ApiError && error.status === 404) {
                    setProfile(null);
                    setStage("onboarding");
                } else if (error instanceof ApiError && error.status === 401) {
                    // The backend refused the session (the account was
                    // deleted, or the session ended for good), so sign out
                    // on this phone and show login
                    supabase.auth.signOut({ scope: "local" });
                } else {
                    setStage("offline");
                }
            });
        return () => {
            current = false;
        };
    }, [userId, attempt]);

    return (
        <SessionContext.Provider
            value={{
                stage,
                profile,
                setProfile,
                finishOnboarding: () => setStage("app"),
                retry: () => setAttempt((n) => n + 1),
            }}
        >
            {children}
        </SessionContext.Provider>
    );
}

export function useSession(): Session {
    const session = useContext(SessionContext);
    if (session === null) {
        throw new Error("useSession must be used inside SessionProvider");
    }
    return session;
}

// The profile, for screens inside the app stage, where it is always set
export function useProfile(): Profile {
    const { profile } = useSession();
    if (profile === null) {
        throw new Error("useProfile is for screens shown after onboarding");
    }
    return profile;
}
