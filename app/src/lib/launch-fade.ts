import * as SplashScreen from "expo-splash-screen";
import { isRunningInExpoGo } from "expo";

// The launch fade, the sixth permitted motion (decision 48 in 10, CP-77):
// Android's own fade from the splash into the first screen, shortened from
// 400 to 250ms. It follows the phone's animation setting, so with
// animations removed the splash cuts instead. Expo Go has no custom splash
// and expo-splash-screen warns on every launch there, so it is set only in
// a built app.
export function configureLaunchFade() {
    if (isRunningInExpoGo()) {
        return;
    }
    SplashScreen.setOptions({ duration: 250 });
}
