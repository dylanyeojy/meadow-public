import { ReactNode, useEffect } from "react";
import { Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import Animated, {
    Easing,
    ReduceMotion,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withDelay,
    withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { HeartIcon, PhoneIcon } from "@/components/icons";
import { PressableScale } from "@/components/pressable-scale";
import {
    colors,
    crisisGhostBorder,
    crisisGhostFill,
    crisisTileFill,
    screenBottomPadding,
    type,
} from "@/theme";
import { Hotline } from "@/types/api";

// The crisis entry. ReduceMotion.Never because it keeps its fade under reduced
// motion and drops only the movement, in the style below.
function Rise({ delay, children }: { delay: number; children: ReactNode }) {
    const progress = useSharedValue(0);
    const reduceMotion = useReducedMotion();

    useEffect(() => {
        progress.value = withDelay(
            delay,
            withTiming(1, {
                duration: 260,
                easing: Easing.bezier(0.23, 1, 0.32, 1),
                reduceMotion: ReduceMotion.Never,
            }),
            ReduceMotion.Never,
        );
    }, [delay, progress]);

    const animatedStyle = useAnimatedStyle(() => ({
        opacity: progress.value,
        transform: [{ translateY: reduceMotion ? 0 : 10 * (1 - progress.value) }],
    }));

    return <Animated.View style={animatedStyle}>{children}</Animated.View>;
}

function HotlineCard({ hotline }: { hotline: Hotline }) {
    function call() {
        Linking.openURL(`tel:${hotline.number.replace(/\D/g, "")}`);
    }

    return (
        <PressableScale
            style={styles.hotline}
            onPress={call}
            accessibilityRole="button"
            accessibilityLabel={`Call ${hotline.name}, ${hotline.number}`}
        >
            <View style={styles.hotlineText}>
                <Text style={styles.hotlineName}>{hotline.name}</Text>
                <Text style={styles.hotlineNumber}>{hotline.number}</Text>
                <Text style={styles.hotlineHours}>{hotline.hours}</Text>
            </View>
            <View style={styles.callButton}>
                <PhoneIcon color={colors.surface} size={20} />
            </View>
        </PressableScale>
    );
}

type Props = {
    heading: string;
    message: string;
    hotlines: Hotline[];
    onHome: () => void;
};

// Screens 15 and 16. The hotlines are fixed content from the backend, never
// generated (REQ_F403, REQ_F404), and the layout needs no AI text (REQ_F405).
export function CrisisView({ heading, message, hotlines, onHome }: Props) {
    return (
        <SafeAreaView style={styles.screen}>
            <StatusBar style="light" />
            <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                <Rise delay={0}>
                    <View style={styles.tile}>
                        <HeartIcon color={colors.crisisBody} size={26} />
                    </View>
                </Rise>
                <Rise delay={60}>
                    <Text style={styles.heading}>{heading}</Text>
                </Rise>
                <Rise delay={120}>
                    <Text style={styles.message}>{message}</Text>
                </Rise>
                <View style={styles.hotlines}>
                    {hotlines.map((hotline, index) => (
                        <Rise key={hotline.number} delay={180 + index * 60}>
                            <HotlineCard hotline={hotline} />
                        </Rise>
                    ))}
                </View>
                <Text style={styles.danger}>
                    If you're in immediate danger, call 999.
                </Text>
            </ScrollView>
            <PressableScale
                style={styles.ghost}
                onPress={onHome}
                accessibilityRole="button"
            >
                <Text style={styles.ghostLabel}>Back to home</Text>
            </PressableScale>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.crisisField,
        paddingHorizontal: 22,
        paddingTop: 8,
        paddingBottom: screenBottomPadding,
    },
    scroll: {
        flex: 1,
    },
    content: {
        flexGrow: 1,
        justifyContent: "center",
    },
    tile: {
        width: 52,
        height: 52,
        borderRadius: 16,
        backgroundColor: crisisTileFill,
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 20,
    },
    heading: {
        ...type.title1,
        lineHeight: 35,
        color: colors.surface,
    },
    message: {
        ...type.reading,
        color: colors.crisisBody,
        marginTop: 14,
    },
    hotlines: {
        gap: 12,
        marginTop: 26,
    },
    hotline: {
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        backgroundColor: colors.surface,
        borderRadius: 20,
        paddingVertical: 16,
        paddingHorizontal: 18,
    },
    hotlineText: {
        flex: 1,
    },
    hotlineName: {
        ...type.headline,
        color: colors.ink,
    },
    hotlineNumber: {
        ...type.title3,
        color: colors.sageDeep,
        marginTop: 1,
    },
    hotlineHours: {
        ...type.caption,
        fontWeight: "400",
        color: colors.muted,
        marginTop: 2,
    },
    callButton: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: colors.sage,
        alignItems: "center",
        justifyContent: "center",
    },
    danger: {
        ...type.footnote,
        lineHeight: 19.5,
        color: colors.crisisTertiary,
        textAlign: "center",
        marginTop: 18,
    },
    ghost: {
        backgroundColor: crisisGhostFill,
        borderWidth: 1.5,
        borderColor: crisisGhostBorder,
        borderRadius: 16,
        paddingVertical: 16,
        alignItems: "center",
        marginTop: 18,
    },
    ghostLabel: {
        ...type.headline,
        color: colors.surface,
    },
});
