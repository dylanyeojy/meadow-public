import { useEffect, useState } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import Animated, {
    Easing,
    FadeIn,
    FadeInDown,
    FadeOut,
    FadeOutDown,
    ReduceMotion,
    useReducedMotion,
} from "react-native-reanimated";
import { colors, type } from "@/theme";

// What a wait for the pipeline shows: on screen 9, and in place of the
// button while a retry runs on screen 19b (decision 40). None may suggest
// the entry is being checked or assessed, since no classification is ever
// implied.
export const CHECK_IN_CAPTIONS = [
    "Reading what you wrote…",
    "Taking in your day…",
    "Writing a response…",
    "Almost there…",
];

const CAPTION_MS = 4000;
const MOVE_MS = 600;

// The old caption drifts down and fades out as the new one drifts down into
// place from above. Under reduced motion only the fade stays, as on the
// breathing circles.
const easeOut = Easing.bezier(0.23, 1, 0.32, 1);
const driftIn = FadeInDown.duration(MOVE_MS).easing(easeOut);
const driftOut = FadeOutDown.duration(MOVE_MS).easing(easeOut);
const fadeIn = FadeIn.duration(MOVE_MS).reduceMotion(ReduceMotion.Never);
const fadeOut = FadeOut.duration(MOVE_MS).reduceMotion(ReduceMotion.Never);

// One line of captions, a new one every 4 seconds. It stays on the last
// unless `loop` is set (the development preview). Remounting it, as a new
// request does, starts again from the first.
export function DriftingCaptions({
    captions = CHECK_IN_CAPTIONS,
    loop = false,
    style,
}: {
    captions?: string[];
    loop?: boolean;
    style?: StyleProp<ViewStyle>;
}) {
    const reduceMotion = useReducedMotion();
    const [index, setIndex] = useState(0);

    useEffect(() => {
        const atLast = index === captions.length - 1;
        if (atLast && !loop) {
            return;
        }
        const timer = setTimeout(
            () => setIndex(atLast ? 0 : index + 1),
            CAPTION_MS,
        );
        return () => clearTimeout(timer);
    }, [index, loop, captions.length]);

    // One line tall. The key change swaps the caption, and the two overlap
    // here while one leaves and the other arrives.
    return (
        <View
            style={[styles.box, style]}
            accessible
            accessibilityLiveRegion="polite"
        >
            <Animated.Text
                key={index}
                entering={reduceMotion ? fadeIn : driftIn}
                exiting={reduceMotion ? fadeOut : driftOut}
                style={styles.caption}
                numberOfLines={1}
            >
                {captions[index]}
            </Animated.Text>
        </View>
    );
}

const styles = StyleSheet.create({
    box: {
        alignSelf: "stretch",
        height: type.body.lineHeight,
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
