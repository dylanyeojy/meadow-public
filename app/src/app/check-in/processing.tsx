import { useEffect, useState } from "react";
import { BackHandler, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Animated, {
    Easing,
    FadeIn,
    FadeInDown,
    FadeOut,
    FadeOutDown,
    ReduceMotion,
    useReducedMotion,
} from "react-native-reanimated";
import { BreathingCircles } from "@/components/breathing";
import { OfflineMessage } from "@/components/offline-message";
import { useCheckIn } from "@/contexts/check-in";
import { retryCheckIn, submitCheckIn } from "@/lib/api";
import { router, useLocalSearchParams } from "expo-router";
import { colors, screenBottomPadding, type } from "@/theme";

// The line under the heading steps through these, one every 4 seconds, and
// stays on the last (decision 40). None may suggest the entry is being
// checked or assessed, since no classification is ever implied.
const CAPTIONS = [
    "Reading what you wrote…",
    "Taking in your day…",
    "Writing a response…",
    "Almost there…",
];
const CAPTION_MS = 4000;
const MOVE_MS = 600;

// The old caption drifts down and fades out as the new one drifts down into
// place from above.
// Under reduced motion only the fade stays, as on the breathing circles.
const easeOut = Easing.bezier(0.23, 1, 0.32, 1);
const driftIn = FadeInDown.duration(MOVE_MS).easing(easeOut);
const driftOut = FadeOutDown.duration(MOVE_MS).easing(easeOut);
const fadeIn = FadeIn.duration(MOVE_MS).reduceMotion(ReduceMotion.Never);
const fadeOut = FadeOut.duration(MOVE_MS).reduceMotion(ReduceMotion.Never);

// Screen 9. Sends the check-in, or with ?retry=<id> re-runs the pipeline for
// a saved entry (REQ_F312), then opens the response screen. If the request
// fails, the offline state replaces the breathing (decision 29), and "Try
// again" sends the same request again. With ?preview=1 (development only) it
// sends nothing and loops the captions, so the screen can be looked at.
export default function ProcessingScreen() {
    const { draft, setResponse } = useCheckIn();
    const { retry, preview } = useLocalSearchParams<{
        retry?: string;
        preview?: string;
    }>();
    const isPreview = __DEV__ && preview === "1";
    const reduceMotion = useReducedMotion();
    const [failed, setFailed] = useState(false);
    const [caption, setCaption] = useState(0);

    // Next caption every 4 seconds while the request runs. A preview loops
    // back to the first; a real request stays on the last.
    useEffect(() => {
        const atLast = caption === CAPTIONS.length - 1;
        if (failed || (atLast && !isPreview)) {
            return;
        }
        const timer = setTimeout(
            () => setCaption(atLast ? 0 : caption + 1),
            CAPTION_MS,
        );
        return () => clearTimeout(timer);
    }, [caption, failed, isPreview]);

    async function send() {
        setFailed(false);
        setCaption(0);
        try {
            const response = retry
                ? await retryCheckIn(retry)
                : await submitCheckIn(draft);
            setResponse(response);
            router.replace("/check-in/response");
        } catch {
            setFailed(true);
        }
    }

    useEffect(() => {
        if (!isPreview) {
            send();
        }
    }, []);

    // Back does nothing while the request is in flight. Once it has failed,
    // back leaves: to the journal with the draft still in it, or home if this
    // was a retry, whose entry is already saved. A preview just closes.
    useEffect(() => {
        const subscription = BackHandler.addEventListener(
            "hardwareBackPress",
            () => {
                if (isPreview) {
                    router.back();
                } else if (failed) {
                    if (retry) {
                        router.dismissTo("/");
                    } else {
                        router.replace("/check-in/journal");
                    }
                }
                return true;
            },
        );

        return () => subscription.remove();
    }, [failed]);

    if (failed) {
        return (
            <SafeAreaView style={styles.offline}>
                <OfflineMessage
                    onRetry={send}
                    onHome={() => router.dismissTo("/")}
                />
            </SafeAreaView>
        );
    }

    return (
        <View style={styles.screen}>
            <View style={styles.circles}>
                <BreathingCircles />
            </View>
            <Text style={styles.title}>Taking a moment</Text>
            {/* One line tall. The key change swaps the caption, and the two
                overlap here while one leaves and the other arrives. */}
            <View
                style={styles.captionBox}
                accessible
                accessibilityLiveRegion="polite"
            >
                <Animated.Text
                    key={caption}
                    entering={reduceMotion ? fadeIn : driftIn}
                    exiting={reduceMotion ? fadeOut : driftOut}
                    style={styles.caption}
                    numberOfLines={1}
                >
                    {CAPTIONS[caption]}
                </Animated.Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.sand,
        alignItems: "center",
        justifyContent: "center",
        paddingTop: 60,
        paddingBottom: 34,
        paddingHorizontal: 32,
    },
    offline: {
        flex: 1,
        backgroundColor: colors.sand,
        paddingHorizontal: 22,
        paddingBottom: screenBottomPadding,
    },
    circles: {
        marginBottom: 32,
    },
    title: {
        ...type.title3,
        letterSpacing: -0.2,
        color: colors.ink,
        textAlign: "center",
    },
    captionBox: {
        alignSelf: "stretch",
        height: type.body.lineHeight,
        marginTop: 8,
    },
    caption: {
        ...type.body,
        position: "absolute",
        left: 0,
        right: 0,
        color: colors.muted,
        textAlign: "center",
    },
});
