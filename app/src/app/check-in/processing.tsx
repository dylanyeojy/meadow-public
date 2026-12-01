import { useEffect, useState } from "react";
import { BackHandler, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BreathingCircles } from "@/components/breathing";
import { DriftingCaptions } from "@/components/drifting-captions";
import { OfflineMessage } from "@/components/offline-message";
import { useCheckIn } from "@/contexts/check-in";
import { retryCheckIn, submitCheckIn } from "@/lib/api";
import { router, useLocalSearchParams } from "expo-router";
import { colors, screenBottomPadding, type } from "@/theme";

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
            {/* Remounted by each new request, so it starts from the first
                caption again (decision 40) */}
            <DriftingCaptions loop={isPreview} style={styles.captions} />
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
    captions: {
        marginTop: 8,
    },
});
