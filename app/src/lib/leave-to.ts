import { Href, router } from "expo-router";

// Goes to a screen and clears the history behind it, so the Android back
// button cannot return to where the user came from. Used when signing out
// (back must not reopen the app) and when finishing onboarding (back from
// Home must not reopen setup). A plain replace only swaps the top screen
// and leaves the rest underneath.
export function leaveTo(href: Href) {
    if (router.canDismiss()) {
        router.dismissAll();
    }
    router.replace(href);
}
