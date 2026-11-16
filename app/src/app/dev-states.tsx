import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackLink } from "@/components/back-link";
import { LoadingCards } from "@/components/loading-blocks";
import { OfflineMessage } from "@/components/offline-message";
import { PressableScale } from "@/components/pressable-scale";
import { colors, type } from "@/theme";

type Preview = "list" | "charts" | "offline";

const PREVIEWS: { key: Preview; label: string }[] = [
    { key: "list", label: "Loading list" },
    { key: "charts", label: "Loading charts" },
    { key: "offline", label: "Offline" },
];

// Development only: shows the loading and offline states so Dylan can
// approve them on the phone (decision 29) before week 8 wires them to real
// requests. Removed with the other development shortcuts.
export default function DevStatesScreen() {
    const [preview, setPreview] = useState<Preview>("list");

    return (
        <SafeAreaView style={styles.screen}>
            <ScrollView contentContainerStyle={styles.content}>
                <BackLink label="Home" />
                <View style={styles.switcher}>
                    {PREVIEWS.map(({ key, label }) => (
                        <PressableScale
                            key={key}
                            style={styles.option}
                            onPress={() => setPreview(key)}
                            accessibilityRole="button"
                        >
                            <Text
                                style={[
                                    styles.optionLabel,
                                    preview === key && styles.optionActive,
                                ]}
                            >
                                {label}
                            </Text>
                        </PressableScale>
                    ))}
                </View>

                {preview === "offline" ? (
                    <OfflineMessage onRetry={() => setPreview("list")} />
                ) : (
                    <>
                        {/* A real title stays while the content loads */}
                        <Text style={styles.title}>
                            {preview === "list"
                                ? "What Meadow remembers"
                                : "Your trends"}
                        </Text>
                        <View style={styles.cards}>
                            <LoadingCards
                                count={preview === "list" ? 4 : 2}
                                tall={preview === "charts"}
                            />
                        </View>
                    </>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    screen: {
        flex: 1,
        backgroundColor: colors.sand,
    },
    content: {
        flexGrow: 1,
        paddingHorizontal: 22,
        paddingTop: 4,
        paddingBottom: 24,
    },
    switcher: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 4,
        marginBottom: 8,
    },
    option: {
        minHeight: 44,
        justifyContent: "center",
        paddingHorizontal: 8,
    },
    optionLabel: {
        ...type.subhead,
        color: colors.tertiary,
    },
    optionActive: {
        color: colors.sageDeep,
        fontWeight: "700",
    },
    title: {
        ...type.title1,
        color: colors.ink,
    },
    cards: {
        marginTop: 18,
    },
});
