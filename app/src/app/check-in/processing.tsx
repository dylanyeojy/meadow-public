import { useEffect, useState } from "react";
import { BackHandler, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BreathingCircles, PulsingDots } from "@/components/breathing";
import { OfflineMessage } from "@/components/offline-message";
import { useCheckIn } from "@/contexts/check-in";
import { retryCheckIn, submitCheckIn } from "@/lib/api";
import { router, useLocalSearchParams } from "expo-router";
import { colors, screenBottomPadding, type } from "@/theme";

// Screen 9. Sends the check-in, or with ?retry=<id> re-runs the pipeline for
// a saved entry (REQ_F312), then opens the response screen. If the request
// fails, the offline state replaces the breathing (decision 29), and "Try
// again" sends the same request again.
export default function ProcessingScreen() {
    const { draft, setResponse } = useCheckIn();
    const { retry } = useLocalSearchParams<{ retry?: string }>();
    const [failed, setFailed] = useState(false);

    async function send() {
        setFailed(false);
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
        send();
    }, []);

    // Back does nothing while the request is in flight. Once it has failed,
    // back leaves: to the journal with the draft still in it, or home if this
    // was a retry, whose entry is already saved.
    useEffect(() => {
        const subscription = BackHandler.addEventListener(
            "hardwareBackPress",
            () => {
                if (failed) {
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
            <Text style={styles.body}>
                Reading through what you wrote, gently. This won't take long.
            </Text>
            <View style={styles.dots}>
                <PulsingDots />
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
    body: {
        ...type.body,
        color: colors.muted,
        textAlign: "center",
        marginTop: 8,
        maxWidth: 240,
    },
    dots: {
        marginTop: 26,
    },
});
