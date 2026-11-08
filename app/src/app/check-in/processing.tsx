import { useEffect } from "react";
import { BackHandler, StyleSheet, Text, View } from "react-native";
import { BreathingCircles, PulsingDots } from "@/components/breathing";
import { useCheckIn } from "@/contexts/check-in";
import { fakeSubmitCheckIn } from "@/mocks/check-ins";
import { router } from "expo-router";
import { colors, type } from "@/theme";

export default function ProcessingScreen() {
    const { draft, setResponse } = useCheckIn();

    useEffect(() => {
        async function submit() {
            const response = await fakeSubmitCheckIn(draft);
            setResponse(response);
            router.replace("/check-in/response");
        }

        submit();
    }, []);

    useEffect(() => {
        const subscription = BackHandler.addEventListener(
            "hardwareBackPress",
            () => {
                return true;
            },
        );

        return () => subscription.remove();
    }, []);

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
