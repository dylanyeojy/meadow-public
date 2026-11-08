import { ReactNode, useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
    Easing,
    ReduceMotion,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withDelay,
    withRepeat,
    withSequence,
    withTiming,
} from "react-native-reanimated";
import { colors, moodScale } from "@/theme";

// ReduceMotion.Never because the holding screen keeps its fade under reduced
// motion and drops only the movement, in the styles below.
const timing = (duration: number) => ({
    duration,
    easing: Easing.bezier(0.42, 0, 0.58, 1),
    reduceMotion: ReduceMotion.Never,
});

type CircleProps = {
    size: number;
    color: string;
    delay: number;
    children?: ReactNode;
};

// One circle, breathing in for 1.5s and out for 1.5s, for as long as it is shown.
function BreathingCircle({ size, color, delay, children }: CircleProps) {
    const progress = useSharedValue(0);
    const reduceMotion = useReducedMotion();

    useEffect(() => {
        progress.value = withDelay(
            delay,
            withRepeat(
                withTiming(1, timing(1500)),
                -1,
                true,
                undefined,
                ReduceMotion.Never,
            ),
            ReduceMotion.Never,
        );
    }, [delay, progress]);

    const animatedStyle = useAnimatedStyle(() => ({
        opacity: 0.9 + 0.1 * progress.value,
        transform: [{ scale: reduceMotion ? 1 : 1 + 0.09 * progress.value }],
    }));

    return (
        <Animated.View
            style={[
                styles.circle,
                {
                    width: size,
                    height: size,
                    borderRadius: size / 2,
                    backgroundColor: color,
                },
                animatedStyle,
            ]}
        >
            {children}
        </Animated.View>
    );
}

// Screen 9's three concentric circles. The rhythm paces the wait.
export function BreathingCircles() {
    return (
        <BreathingCircle size={120} color={colors.sageFill} delay={0}>
            <BreathingCircle size={78} color={moodScale[2]} delay={400}>
                <BreathingCircle size={42} color={colors.sage} delay={800} />
            </BreathingCircle>
        </BreathingCircle>
    );
}

// One dot: up and bright for the first 80 percent of 1.4s, then a short rest.
function PulsingDot({ delay }: { delay: number }) {
    const progress = useSharedValue(0);
    const reduceMotion = useReducedMotion();

    useEffect(() => {
        progress.value = withDelay(
            delay,
            withRepeat(
                withSequence(
                    ReduceMotion.Never,
                    withTiming(1, timing(560)),
                    withTiming(0, timing(560)),
                    withTiming(0, timing(280)),
                ),
                -1,
                false,
                undefined,
                ReduceMotion.Never,
            ),
            ReduceMotion.Never,
        );
    }, [delay, progress]);

    const animatedStyle = useAnimatedStyle(() => ({
        opacity: 0.25 + 0.75 * progress.value,
        transform: [{ translateY: reduceMotion ? 0 : -4 * progress.value }],
    }));

    return <Animated.View style={[styles.dot, animatedStyle]} />;
}

export function PulsingDots() {
    return (
        <View style={styles.dots}>
            <PulsingDot delay={0} />
            <PulsingDot delay={200} />
            <PulsingDot delay={400} />
        </View>
    );
}

const styles = StyleSheet.create({
    circle: {
        alignItems: "center",
        justifyContent: "center",
    },
    dots: {
        flexDirection: "row",
        gap: 7,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: colors.sage,
    },
});
