import { useEffect } from "react";
import { BackHandler } from "react-native";

// While something is open on a screen (an inline editor, a confirmation),
// the Android back button closes it instead of leaving the screen. With
// the keyboard up, Android's first back press hides the keyboard, and the
// next one reaches here.
export function useBackToClose(open: boolean, close: () => void) {
    useEffect(() => {
        if (!open) {
            return;
        }
        const subscription = BackHandler.addEventListener(
            "hardwareBackPress",
            () => {
                close();
                return true; // handled, so the screen stays
            },
        );
        return () => subscription.remove();
    }, [open, close]);
}
